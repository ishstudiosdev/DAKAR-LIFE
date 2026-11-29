import * as THREE from 'three';
import { loadGLTF } from './gltf-browser-loader';
import { createEditorBuilding, createEditorStreetProp, createMergedNeighborhoodEnvironment } from './dakar-city-art';
import { CITY_BASE_BUILDINGS } from '../dakar-city-layout';
import type { EditorObject } from '../dakar-editor-data';
import type { DakarMaterialLibrary } from '../dakar-materials';
import { createDakarFurniture } from '../dakar-furniture-art';
import {createCoastalLandmark,COASTAL_LANDMARK_SIZES} from '../dakar-coastal-landmarks';
import {createYoffProp} from './dakar-yoff-art';
import {createParcellesHouse} from './dakar-parcelles-art';
import {createColobaneProp} from './dakar-colobane-art';
import {createVillageAsset} from '../senegal-village-art';

// One immutable source per URL; editable instances own geometry/materials, share image maps.
const BUILTIN_GLB_URLS:Record<string,string>={'prop:monument':'/models/dakar-city/monument.glb','prop:rapide':'/models/city-study/vehicles/dakar-car-rapide.glb','prop:yoff-mosque':'/models/dakar-city/yoff-mosque.glb'};
const assetSources=new Map<string,Promise<THREE.Group>>();
function sourceAsset(url:string){let ready=assetSources.get(url);if(!ready){ready=loadGLTF(url).then(g=>{g.scene.traverse(o=>{if(o instanceof THREE.Mesh){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)m.userData.editorLibrary=true;}});g.scene.updateMatrixWorld(true);return g.scene;}).catch(error=>{assetSources.delete(url);throw error;});assetSources.set(url,ready);}return ready;}
export function editorGlbUrl(item:EditorObject):string|null{return item.assetUrl||BUILTIN_GLB_URLS[item.sourceId]||null;}
/** Warms the shared GLB cache before placements are instanced (limited parallel decode). */
export async function prefetchEditorGlbs(items:EditorObject[],concurrency=6){
  const urls=[...new Set(items.map(editorGlbUrl).filter((url):url is string=>!!url))];
  if(!urls.length)return;
  let at=0;
  const workers=Array.from({length:Math.min(concurrency,urls.length)},async()=>{
    while(at<urls.length){const url=urls[at++];try{await sourceAsset(url);}catch(error){console.warn('Editor GLB prefetch failed',url,error);}}
  });
  await Promise.all(workers);
}
export async function runEditorBatch<T>(items:T[],concurrency:number,fn:(item:T)=>Promise<void>){
  const queue=[...items];
  const limit=Math.min(Math.max(1,concurrency),queue.length||1);
  await Promise.all(Array.from({length:limit},async()=>{
    while(queue.length){const item=queue.shift();if(item===undefined)return;try{await fn(item);}catch(error){console.warn('Editor placement failed',error);}}
  }));
}
/** Instances share GLTF materials; only geometry is copied per placement. */
function cloneGeometryOnly(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry=o.geometry.clone();});}
function cloneMaterials(root:THREE.Object3D){root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;o.material=Array.isArray(o.material)?o.material.map(m=>{const c=m.clone();c.userData.editorOwned=true;return c;}):(()=>{const c=o.material.clone();c.userData.editorOwned=true;return c;})();});}
function addAlmadiesBillboard(root:THREE.Group){
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.8}));mesh.position.set(x,y,z);root.add(mesh);};
 box(0,.18,0,1.5,.36,1.1,'#b9a78a');box(0,2.7,0,.28,5.1,.28,'#565951');
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=224;const ctx=canvas.getContext('2d');
 if(ctx){ctx.fillStyle='#26483d';ctx.fillRect(0,0,512,224);ctx.fillStyle='#f4d69c';ctx.textAlign='center';ctx.font='bold 52px sans-serif';ctx.fillText('DAKAR LIFE',256,104);ctx.font='25px sans-serif';ctx.fillText('Bienvenue aux Almadies',256,154);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;for(const side of [-1,1]){const panel=new THREE.Group();panel.position.set(side*1.25,5.1,0);panel.rotation.y=side*Math.PI/5;const back=new THREE.Mesh(new THREE.BoxGeometry(3.1,2.3,.18),new THREE.MeshStandardMaterial({color:'#354c41',roughness:.8}));panel.add(back);for(const direction of [-1,1]){const face=new THREE.Mesh(new THREE.PlaneGeometry(2.84,1.96),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));face.position.z=direction*.1;if(direction<0)face.rotation.y=Math.PI;panel.add(face);}root.add(panel);}root.userData.editorOwnedTextures=[texture];}
 for(const x of [-2.2,2.2]){box(x,.14,0,1.15,.28,.8,'#b6744d');for(let i=0;i<4;i++){const plant=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshStandardMaterial({color:i%2?'#efa851':'#d96983',roughness:1}));plant.position.set(x-.36+i*.24,.42,0);root.add(plant);}}
}
// The V2Fun reference has evening lighting baked into its texture. Lift its
// shadows and add a little saturation so it sits naturally in the daytime city.
function brightenAlmadiesHouse(root:THREE.Object3D,terracotta=false){
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  for(const material of Array.isArray(object.material)?object.material:[object.material]){
   if(!(material instanceof THREE.MeshStandardMaterial)||!material.map)continue;
   material.emissive.set('#ffffff');
   material.emissiveMap=material.map;
   material.emissiveIntensity=0.16;
   material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 almadiesColor = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.72));
    float almadiesLuma = dot(almadiesColor, vec3(0.2126, 0.7152, 0.0722));
    diffuseColor.rgb = clamp(mix(vec3(almadiesLuma), almadiesColor, 1.14), 0.0, 1.0);
    ${terracotta ? `float colorSpread = max(almadiesColor.r,max(almadiesColor.g,almadiesColor.b)) - min(almadiesColor.r,min(almadiesColor.g,almadiesColor.b));
    float wallMask = smoothstep(0.20,0.55,almadiesLuma) * (1.0-smoothstep(0.12,0.32,colorSpread));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.0,0.55,0.36), wallMask * 0.85);` : ''}`);};
   material.customProgramCacheKey=()=> terracotta?'almadies-terracotta-v1':'almadies-daylight-color-v1';
   material.needsUpdate=true;
  }
 });
}
const textureSources=new Map<string,Promise<THREE.Texture>>();
function sourceTexture(url:string){let ready=textureSources.get(url);if(!ready){ready=new THREE.TextureLoader().loadAsync(url).then(texture=>{texture.colorSpace=THREE.SRGBColorSpace;return texture;}).catch(error=>{textureSources.delete(url);throw error;});textureSources.set(url,ready);}return ready;}
const foliageSources=new Map<string,Promise<THREE.Group>>();
async function prepareFoliage(modelName:string){
  const source=await sourceAsset('/models/foliage/outdoor-browser.glb'),model=source.getObjectByName(modelName);
  if(!model)throw Error('Missing foliage model: '+modelName);
  const root=new THREE.Group();model.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld);geometry.userData.editorShared=true;
    const mesh=new THREE.Mesh(geometry,Array.isArray(o.material)?o.material:[o.material]);
    for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      material.side=THREE.DoubleSide;material.shadowSide=THREE.DoubleSide;
      if(material instanceof THREE.MeshStandardMaterial&&(/Leaves|Flowers|Grass/i.test(material.name)||material.alphaTest>0)){
        material.alphaTest=.4;material.transparent=false;material.alphaToCoverage=true;material.color.multiply(new THREE.Color(0xe7eadf));
        material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat leafLuma=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));\ndiffuseColor.rgb=mix(vec3(leafLuma),diffuseColor.rgb,0.65)*vec3(0.32,0.40,0.24);');};
        material.customProgramCacheKey=()=> 'dakar-natural-foliage-v1';
      }
    }
    root.add(mesh);
  });return root;
}
async function foliageAsset(modelName:string){
 let source=foliageSources.get(modelName);if(!source){source=prepareFoliage(modelName).catch(error=>{foliageSources.delete(modelName);throw error;});foliageSources.set(modelName,source);}
 const root=(await source).clone(true);cloneGeometryOnly(root);return root;
}
export async function createEditorObject(item:EditorObject,materials:DakarMaterialLibrary,options:{colobaneDetail?:boolean;parcellesDetail?:boolean}={}){
  if(item.sourceId.startsWith('partner:')){const snapshot=await import('../partner-map-snapshot/dakar-editor-objects');return snapshot.createEditorObject({...item,sourceId:item.sourceId.slice(8)},materials);}
  const root=new THREE.Group();root.userData.editorId=item.id;
  const url=item.assetUrl||BUILTIN_GLB_URLS[item.sourceId];
  const foliage=item.sourceId.startsWith('foliage:')?item.sourceId.slice(8):item.sourceId==='prop:tree'?'NormalTree_3':item.sourceId==='prop:bush'?'Bush':null;
  if(item.sourceId.startsWith('village:')){const {createVillageAsset:partnerVillage}=await import('../senegal-village-art');root.add(partnerVillage(item.sourceId));}
  else if(item.sourceId.startsWith('prop:village:')&&!url)root.add(createVillageAsset(item.sourceId.slice(5)));
  else if(COASTAL_LANDMARK_SIZES[item.sourceId])root.add(createCoastalLandmark(item.sourceId));
  else if(item.sourceId==='prop:merged-neighborhood-environment'){root.add(createMergedNeighborhoodEnvironment({version:1,cityId:'merged',objects:[{...item,id:'yoff-house-1'},{...item,id:'parcelles-house-1'},{...item,id:'grand-dakar-house-1'},{...item,id:'colobane-market'},{...item,id:'masalikul-jinaan'}],areas:[{id:'dakar-fishing-village',name:'Village',minX:-128,maxX:120,minZ:-307,maxZ:-72}]},materials));}
  else if(item.sourceId==='prop:almadies-v-billboard'){addAlmadiesBillboard(root);}
  else if(item.sourceId==='prop:almadies-parking'){
    const paint=new THREE.MeshBasicMaterial({color:'#f4ecd3'});
    for(const x of [-12,-9,-6,3,6,9,12]){const line=new THREE.Mesh(new THREE.BoxGeometry(.10,.015,3.5),paint.clone());line.position.set(x,.15,0);root.add(line);}
  }
  else if(item.sourceId==='prop:renaissance-park'){const {createRenaissancePark}=await import('./dakar-monument-park-art');root.add(await createRenaissancePark());}
  else if(item.sourceId==='prop:colobane-market'&&url){
    const asset=(await sourceAsset(url)).clone(true);cloneGeometryOnly(asset);asset.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(asset),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    // Match the existing long market plot while keeping its front clear of the stalls.
    const sx=30/size.x,sy=9/size.y,sz=12/size.z;
    asset.scale.set(sx,sy,sz);asset.position.set(-center.x*sx,-bounds.min.y*sy,-center.z*sz);
    asset.traverse(o=>{if(o instanceof THREE.Mesh)o.userData.preventStaticBake=true;});root.add(asset);
  }
  else if(item.sourceId==='prop:colobane-stall'&&url){
    const asset=(await sourceAsset(url)).clone(true);cloneGeometryOnly(asset);asset.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(asset),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    const fit=Math.min(5.1/size.x,3.35/size.z,4.2/size.y);
    asset.scale.setScalar(fit);asset.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);root.add(asset);
  }
  else if(item.sourceId==='prop:colobane-market'||item.sourceId==='prop:colobane-stall')root.add(createColobaneProp(item.sourceId.endsWith('market')?'market':'stall',Number(item.id.slice(-1))||0,options.colobaneDetail));
  else if(['prop:yoff-pirogue','prop:yoff-cart'].includes(item.sourceId)&&!url)root.add(createYoffProp(item.sourceId.slice(5),Number(item.id.slice(-1))||0));
  else if(url&&(item.sourceId==='prop:yoff-pirogue'||item.sourceId==='prop:yoff-floating-boat'||item.sourceId.startsWith('prop:village:pirogue-'))){const asset=(await sourceAsset(url)).clone(true);cloneGeometryOnly(asset);asset.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(asset),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),fit=7/Math.max(size.x,size.z);asset.scale.setScalar(fit);asset.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);root.add(asset);}
  else if(url&&(item.sourceId==='prop:masalikul-jinaan'||item.sourceId==='prop:masalikul-tree')){const asset=(await sourceAsset(url)).clone(true);cloneGeometryOnly(asset);asset.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(asset),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),fit=item.sourceId==='prop:masalikul-tree'?6/size.y:Math.min(25/size.x,22/size.z);asset.scale.setScalar(fit);asset.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);root.add(asset);}
  else if(item.sourceId==='prop:yoff-mosque'&&url){const asset=(await sourceAsset(url)).clone(true);cloneGeometryOnly(asset);asset.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(asset),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());const fit=Math.min(12/size.x,12/size.z);asset.scale.setScalar(fit);asset.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);root.add(asset);}
  else if(url){const asset=(await sourceAsset(url)).clone(true);cloneGeometryOnly(asset);const supermarket=url.includes('almadies-supermarket'),vHouse=url.includes('almadies-v-blue')||url.includes('almadies-v-terrace');const almadies=url.includes('almadies-v2fun-house')||url.includes('almadies-courtyard-house')||url.includes('almadies-villa-new')||url.includes('almadies-villa-detail')||url.includes('almadies-fourth-villa')||url.includes('almadies-split-')||url.includes('almadies-coastal-villa')||url.includes('almadies-terracotta-villa')||url.includes('almadies-boutique-hotel')||supermarket||vHouse;if(almadies){cloneMaterials(asset);brightenAlmadiesHouse(asset,url.includes('almadies-villa-detail')&&item.id==='residential-se-south-1');}if(item.id==='yoff-house-1'||almadies){asset.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(asset),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());const fit=Math.min((supermarket?14:9.3)/size.x,8.7/size.y,7.4/size.z);asset.scale.setScalar(fit);asset.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);}root.add(asset);}
  else if(foliage)root.add(await foliageAsset(foliage));
  else if(item.sourceId.startsWith('furniture:'))root.add(createDakarFurniture(item.sourceId,materials,item.color));
  else if(/^topo2?:building:/.test(item.sourceId)){const {createTopoBuilding}=await import('../topo-city-art');root.add(createTopoBuilding(item.sourceId,materials));}
  else {
    const building=CITY_BASE_BUILDINGS.find(b=>b.id===item.sourceId);
    if(building){const parcelIds=['residential-se-south-6','residential-se-north-1','parcelles-house-1','parcelles-house-2','parcelles-house-3','parcelles-house-4'];const grandIds=['residential-se-north-3','residential-se-north-5','grand-dakar-house-1','grand-dakar-house-2','grand-dakar-house-3','grand-dakar-house-4'];const variant=parcelIds.indexOf(item.id),grand=grandIds.indexOf(item.id);if((variant>=0||grand>=0)&&item.position[2]<=-29&&item.position[2]>=-55)root.add(createParcellesHouse(item.color??'#b9a78e',variant>=0?variant:(grand+1)%6,variant>=0&&options.parcellesDetail));else root.add(createEditorBuilding({...building,...(item.color?{wall:item.color}:{})},materials,item.neighborhoodStyle,item.id.startsWith('yoff-house-')||['residential-se-south-2','residential-se-south-4'].includes(item.id)&&getActiveYoff(item)));}
    else root.add(createEditorStreetProp(item.sourceId,materials));
  }
  let customTexture:THREE.Texture|undefined;
  if(item.textureUrl){customTexture=(await sourceTexture(item.textureUrl)).clone();customTexture.colorSpace=THREE.SRGBColorSpace;customTexture.wrapS=customTexture.wrapT=THREE.RepeatWrapping;customTexture.repeat.set(...(item.textureRepeat??[1,1]));customTexture.rotation=item.textureRotation??0;customTexture.center.set(.5,.5);customTexture.flipY=item.textureFlipY??false;customTexture.needsUpdate=true;root.userData.editorOwnedTextures=[customTexture];}
  if(item.color&&url)cloneMaterials(root);
  const skipShadow=item.sourceId.startsWith('village:')||item.sourceId.startsWith('prop:village:');
  root.traverse(o=>{if(o instanceof THREE.Mesh){if(!skipShadow){o.castShadow=item.sourceId!=='prop:river-channel';o.receiveShadow=item.sourceId!=='prop:river-channel';}if(url)o.userData.preventStaticBake=true;
    if(customTexture){o.material=Array.isArray(o.material)?o.material.map(m=>{const c=m.clone();c.userData.editorOwned=true;return c;}):(()=>{const c=o.material.clone();c.userData.editorOwned=true;return c;})();for(const m of Array.isArray(o.material)?o.material:[o.material])if('map' in m){(m as THREE.MeshStandardMaterial).map=customTexture;(m as THREE.MeshStandardMaterial).color.set(item.color??'#ffffff');m.transparent=true;(m as THREE.MeshStandardMaterial).alphaTest=.02;m.needsUpdate=true;}}
    if(item.color&&(url||foliage||item.sourceId.startsWith('prop:')||/^topo2?:building:/.test(item.sourceId))){
      // Procedural props may use shared library materials; never tint the library itself.
      if(!url&&!foliage)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
      for(const m of Array.isArray(o.material)?o.material:[o.material])if('color' in m)(m as THREE.MeshStandardMaterial).color.set(item.color);
    }
  }});
  setEditorTransform(root,item);return root;
}
function getActiveYoff(item:EditorObject){return item.position[0] < -40 && item.position[2] === -55;}
export function setEditorTransform(root:THREE.Object3D,item:EditorObject){root.position.fromArray(item.position);root.rotation.set(...item.rotation);root.scale.fromArray(item.scale);root.visible=!item.hidden;root.updateMatrixWorld(true);}
/** Geometry/materials belong to the object; image maps are shared source/library resources. */
export function disposeEditorObject(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){if(!o.geometry.userData.editorShared)o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m.userData?.editorOwned)m.dispose();}}});for(const texture of root.userData.editorOwnedTextures??[])texture.dispose();root.removeFromParent();}
