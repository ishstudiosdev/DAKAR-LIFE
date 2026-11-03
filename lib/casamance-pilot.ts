import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {PILOT_TONES} from './casamance-skin';
import {recolorCasamancePixels} from './casamance-skin';
export type PilotSex='male'|'female';
/** Artist atlas skin pixels are warm brown; exclude black garments, hair, eyes,
 * yellow footwear and cyan fabric. The original texture is always retained. */
export function skinPixel(r:number,g:number,b:number){
  return r>24&&r>g*1.17&&g>b*1.08&&r<b*2.7&&g-b<65;
}
export async function loadCasamancePilot(sex:PilotSex){
 const gltf=await new GLTFLoader().loadAsync(`/avatars/casamance/${sex}.glb`);
 const root=new THREE.Group(),model=gltf.scene;root.add(model);model.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(model),height=box.max.y-box.min.y;
 const scale=1.8/height;model.scale.setScalar(scale);model.position.set(-(box.min.x+box.max.x)*scale/2,-box.min.y*scale,-(box.min.z+box.max.z)*scale/2);
 const maps=new Map<THREE.Texture,{original:THREE.Texture;variants:Map<string,THREE.Texture>}>();
 const surfaces:THREE.MeshStandardMaterial[]=[];
 root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!(m instanceof THREE.MeshStandardMaterial))continue;
   m.roughness=.9;m.metalness=0;
   if(!m.name.toLowerCase().includes('hair')){m.transparent=false;m.opacity=1;}
   if(m.map&&!m.name.toLowerCase().includes('hair')){surfaces.push(m);if(!maps.has(m.map))maps.set(m.map,{original:m.map,variants:new Map()});m.userData.originalMap=m.map;}
  }
 });
 const mixer=new THREE.AnimationMixer(model);
 const clips=await Promise.all(['idle','walk'].map(async id=>{const r=await fetch(`/avatars/casamance/${sex}-${id}.json`);if(!r.ok)throw Error('Animation unavailable');return THREE.AnimationClip.parse(await r.json());}));
 const actions=clips.map(c=>mixer.clipAction(c));actions[0].play();let current=0;
 function tone(value:string){
  for(const m of surfaces){const original=m.userData.originalMap as THREE.Texture;const data=maps.get(original)!;
   if(value==='Original'){m.map=original;continue;}
   let variant=data.variants.get(value);
   if(!variant){
    const image=original.image as HTMLImageElement;const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),p=pixels.data;
    recolorCasamancePixels(p,canvas.width,canvas.height,m.name,value);
    ctx.putImageData(pixels,0,0);variant=new THREE.CanvasTexture(canvas);variant.flipY=original.flipY;variant.colorSpace=THREE.SRGBColorSpace;variant.wrapS=original.wrapS;variant.wrapT=original.wrapT;data.variants.set(value,variant);
   }m.map=variant;
  }
 }
 function customize(jaw:boolean,bob:boolean){root.traverse(o=>{if(o.name==="HairCrop")o.visible=bob;if(!(o instanceof THREE.Mesh)||!o.morphTargetDictionary||!o.morphTargetInfluences)return;for(const [name,index] of Object.entries(o.morphTargetDictionary)){if(name==='Broader jaw')o.morphTargetInfluences[index]=jaw?1:0;if(name==='Short bob')o.morphTargetInfluences[index]=bob?1:0;}});}
 function motion(walk:boolean){const next=walk?1:0;if(next===current)return;actions[next].reset().play().crossFadeFrom(actions[current],.2,false);current=next;}
 function dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);const textures=new Set<THREE.Texture>(),materials=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);}}});for(const d of maps.values()){textures.add(d.original);for(const v of d.variants.values())textures.add(v);}textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}
 return {root,mixer,tone,customize,motion,dispose};
}
