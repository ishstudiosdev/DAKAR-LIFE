import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

export type ImportedMapAsset={url:string;name:string;size:number;createdAt:string};
export type PreparedMapAsset={file:File;name:string;dimensions:[number,number,number];triangles:number;dispose:()=>void};
export const MODEL_FILE=/\.(glb|gltf|fbx|obj)$/i;
export const MAX_ASSET_BYTES=32*1024*1024;
const normalPath=(name:string)=>{try{name=decodeURIComponent(name);}catch{}const parts:string[]=[];for(const part of name.replace(/\\/g,'/').toLowerCase().split('/')){if(part==='..')parts.pop();else if(part&&part!=='.')parts.push(part);}return parts.join('/');};
/** Selected companion files are resolved locally; the resulting GLB embeds all resources. */
export async function prepareMapAsset(files:File[],primary:File,height?:number):Promise<PreparedMapAsset>{
 if(!MODEL_FILE.test(primary.name))throw Error('Choose a GLB, glTF, FBX or OBJ model.');
 if(files.reduce((n,f)=>n+f.size,0)>96*1024*1024)throw Error('Choose source files totalling less than 96 MB.');
 const urls=new Map<File,string>(),textures=new Set<THREE.Texture>();let source:THREE.Object3D|undefined;
 const cleanup=()=>{for(const url of urls.values())URL.revokeObjectURL(url);source?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);m.dispose();}}});textures.forEach(t=>t.dispose());};
 const urlFor=(f:File)=>{if(!urls.has(f))urls.set(f,URL.createObjectURL(f));return urls.get(f)!;};
 const manager=new THREE.LoadingManager();let resourceError='';
 manager.setURLModifier(url=>{
  if(/^(data:|blob:)/i.test(url))return url;
  const requested=normalPath(url),base=requested.split('/').pop();
  const parent=normalPath(primary.webkitRelativePath||primary.name).split('/').slice(0,-1).join('/');
  const relative=parent?normalPath(parent+'/'+requested):requested;
  const local=files.filter(f=>normalPath(f.webkitRelativePath||f.name)===relative);
  const exact=local.length?local:files.filter(f=>(normalPath(f.webkitRelativePath||f.name)===requested||normalPath(f.webkitRelativePath||f.name).endsWith('/'+requested)));
  const matches=exact.length?exact:files.filter(f=>normalPath(f.name)===base);
  if(matches.length!==1){resourceError=matches.length?'Several files share the name '+base+'. Choose one model and its companion files.':'Missing companion file: '+base+'. Select its textures, BIN or MTL file together with the model.';throw Error(resourceError);}
  return urlFor(matches[0]);
 });
 manager.onError=url=>{resourceError ||= 'Could not load a companion file: '+url.split('/').pop();};
 try{
  const bytes=await primary.arrayBuffer(),extension=primary.name.split('.').pop()!.toLowerCase();
  if(extension==='glb'||extension==='gltf')source=(await new GLTFLoader(manager).parseAsync(extension==='glb'?bytes:new TextDecoder().decode(bytes),'' )).scene;
  else if(extension==='fbx')source=new FBXLoader(manager).parse(bytes,'');
  else {const loader=new OBJLoader(manager),text=new TextDecoder().decode(bytes),declared=text.match(/^\s*mtllib\s+(.+?)\s*$/m)?.[1],fallback=files.find(f=>/\.mtl$/i.test(f.name));if(declared||fallback){const materialText=declared?await(await fetch(manager.resolveURL(declared))).text():await fallback!.text(),base=declared?.replace(/\\/g,'/').split('/').slice(0,-1).join('/')??'';const materials=new MTLLoader(manager).parse(materialText,base?base+'/':'');materials.preload();loader.setMaterials(materials);}source=loader.parse(text);}
  // OBJ/FBX can return before their texture images are ready. Export only after all selected images have settled.
  const images:Promise<void>[]=[];source.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const t of Object.values(m))if(t instanceof THREE.Texture){textures.add(t);images.push(new Promise((resolve,reject)=>{const started=performance.now();const check=()=>{if(resourceError){reject(Error(resourceError));return;}if(t.image&&(t.image.complete===undefined||t.image.complete)&&t.image.width>0){resolve();return;}if(performance.now()-started>20000){reject(Error('A texture did not finish loading. Include its image file and try again.'));return;}setTimeout(check,40);};check();}));}});
  await Promise.all(images);if(resourceError)throw Error(resourceError);
  // Legacy FBX/OBJ lighting materials become PBR materials while keeping their supplied maps and colors.
  source.traverse(o=>{if(o instanceof THREE.Mesh){const original=o.material;const converted=(Array.isArray(original)?original:[original]).map(m=>{if(!(m instanceof THREE.MeshPhongMaterial||m instanceof THREE.MeshLambertMaterial))return m;const result=new THREE.MeshStandardMaterial({name:m.name,color:m.color,map:m.map,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,alphaMap:m.alphaMap,aoMap:m.aoMap,aoMapIntensity:m.aoMapIntensity,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,side:m.side,vertexColors:m.vertexColors,roughness:m instanceof THREE.MeshPhongMaterial?THREE.MathUtils.clamp(Math.sqrt(2/(m.shininess+2)),.4,1):.85,metalness:0});if(m instanceof THREE.MeshPhongMaterial){result.normalMap=m.normalMap;result.normalScale.copy(m.normalScale);result.bumpMap=m.bumpMap;result.bumpScale=m.bumpScale;}result.userData={...m.userData};m.dispose();return result;});o.material=Array.isArray(original)?converted:converted[0];}});
  source.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(source,true),size=bounds.getSize(new THREE.Vector3());
  if(bounds.isEmpty()||![size.x,size.y,size.z].every(Number.isFinite)||size.length()===0)throw Error('This file does not contain a visible 3D mesh.');
  const fbxUnits=Number(source.userData.unitScaleFactor??1),nativeScale=extension==='fbx'&&Number.isFinite(fbxUnits)&&fbxUnits>0?fbxUnits*.01:1;
  const scale=height&&height>0&&size.y>0?height/size.y:nativeScale,center=bounds.getCenter(new THREE.Vector3());
  const group=new THREE.Group(),offset=new THREE.Group();group.name=primary.name.replace(/\.[^.]+$/,'');offset.position.set(-center.x,-bounds.min.y,-center.z);offset.add(source);group.add(offset);group.scale.setScalar(scale);group.updateMatrixWorld(true);
  let triangles=0;source.traverse(o=>{if(o instanceof THREE.Mesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position')?.count??0)/3;o.castShadow=true;o.receiveShadow=true;}});
  if(!triangles)throw Error('This file does not contain a 3D mesh.');
  const binary=await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:true,maxTextureSize:2048});
  if(!(binary instanceof ArrayBuffer))throw Error('Could not convert this asset to GLB.');
  if(binary.byteLength>MAX_ASSET_BYTES)throw Error('The converted model exceeds 32 MB. Reduce geometry or texture sizes before importing.');
  const name=group.name;const file=new File([binary],name+'.glb',{type:'model/gltf-binary'});
  return {file,name,dimensions:[size.x*scale,size.y*scale,size.z*scale],triangles:Math.round(triangles),dispose:cleanup};
 }catch(error){cleanup();if(error instanceof Error&&/DRACOLoader|MeshoptDecoder|KTX2Loader/.test(error.message))throw Error('This model uses compressed geometry or textures. Export an uncompressed GLB before importing.');throw error;}
}

