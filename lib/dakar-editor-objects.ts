import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createEditorBuilding, createEditorStreetProp } from './dakar-city-art';
import { CITY_BASE_BUILDINGS } from './dakar-city-layout';
import type { EditorObject } from './dakar-editor-data';
import type { DakarMaterialLibrary } from './dakar-materials';
import { createDakarFurniture } from './dakar-furniture-art';
import {createCoastalLandmark,COASTAL_LANDMARK_SIZES} from './dakar-coastal-landmarks';

// One immutable source per URL; editable instances own geometry/materials, share image maps.
const assetSources=new Map<string,Promise<THREE.Group>>();
function sourceAsset(url:string){let ready=assetSources.get(url);if(!ready){ready=new GLTFLoader().loadAsync(url).then(g=>{g.scene.updateMatrixWorld(true);return g.scene;}).catch(error=>{assetSources.delete(url);throw error;});assetSources.set(url,ready);}return ready;}
function ownMeshes(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});}
const textureSources=new Map<string,Promise<THREE.Texture>>();
function sourceTexture(url:string){let ready=textureSources.get(url);if(!ready){ready=new THREE.TextureLoader().loadAsync(url).then(texture=>{texture.colorSpace=THREE.SRGBColorSpace;return texture;}).catch(error=>{textureSources.delete(url);throw error;});textureSources.set(url,ready);}return ready;}
const foliageSources=new Map<string,Promise<THREE.Group>>();
async function prepareFoliage(modelName:string){
  const source=await sourceAsset('/models/foliage/outdoor-browser.glb'),model=source.getObjectByName(modelName);
  if(!model)throw Error('Missing foliage model: '+modelName);
  const root=new THREE.Group();model.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld);geometry.userData.editorShared=true;
    const mesh=new THREE.Mesh(geometry,Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone());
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
 const root=(await source).clone(true);root.traverse(o=>{if(o instanceof THREE.Mesh){const original=o.material,list=Array.isArray(original)?original:[original];const copies=list.map(m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c;});o.material=Array.isArray(original)?copies:copies[0];}});return root;
}
export async function createEditorObject(item:EditorObject,materials:DakarMaterialLibrary){
  if(item.sourceId.startsWith('merged:')){
    const snapshot=await import('./merged-map-snapshot/dakar-editor-objects');
    return snapshot.createEditorObject({...item,sourceId:item.sourceId.slice(7)},materials);
  }
  if(item.sourceId.startsWith('partner:')){
    const snapshot=await import('./partner-map-snapshot/dakar-editor-objects');
    return snapshot.createEditorObject({...item,sourceId:item.sourceId.slice(8)},materials);
  }
  const root=new THREE.Group();root.userData.editorId=item.id;
  const urls:Record<string,string>={'prop:monument':'/models/dakar-city/monument.glb','prop:rapide':'/models/city-study/vehicles/dakar-car-rapide.glb'};
  const url=item.assetUrl||urls[item.sourceId];
  const foliage=item.sourceId.startsWith('foliage:')?item.sourceId.slice(8):item.sourceId==='prop:tree'?'NormalTree_3':item.sourceId==='prop:bush'?'Bush':null;
  if(item.sourceId.startsWith('village:')){const {createVillageAsset}=await import('./senegal-village-art');root.add(createVillageAsset(item.sourceId));}
  else if(item.sourceId==='prop:renaissance-park'){const {createRenaissancePark}=await import('./dakar-monument-park-art');root.add(await createRenaissancePark());}
  else if(url){const asset=(await sourceAsset(url)).clone(true);ownMeshes(asset);root.add(asset);}
  else if(foliage)root.add(await foliageAsset(foliage));
  else if(COASTAL_LANDMARK_SIZES[item.sourceId])root.add(createCoastalLandmark(item.sourceId));
  else if(item.sourceId.startsWith('furniture:'))root.add(createDakarFurniture(item.sourceId,materials,item.color));
  else if(/^topo2?:building:/.test(item.sourceId)){const {createTopoBuilding}=await import('./topo-city-art');root.add(createTopoBuilding(item.sourceId,materials));}
  else {
    const building=CITY_BASE_BUILDINGS.find(b=>b.id===item.sourceId);
    if(building)root.add(createEditorBuilding({...building,...(item.color?{wall:item.color}:{})},materials,item.neighborhoodStyle));
    else root.add(createEditorStreetProp(item.sourceId,materials));
  }
  let customTexture:THREE.Texture|undefined;
  if(item.textureUrl){customTexture=(await sourceTexture(item.textureUrl)).clone();customTexture.colorSpace=THREE.SRGBColorSpace;customTexture.wrapS=customTexture.wrapT=THREE.RepeatWrapping;customTexture.repeat.set(...(item.textureRepeat??[1,1]));customTexture.rotation=item.textureRotation??0;customTexture.center.set(.5,.5);customTexture.flipY=item.textureFlipY??false;customTexture.needsUpdate=true;root.userData.editorOwnedTextures=[customTexture];}
  root.traverse(o=>{if(o instanceof THREE.Mesh){if(!item.sourceId.startsWith('village:')){o.castShadow=item.sourceId!=='prop:river-channel';o.receiveShadow=item.sourceId!=='prop:river-channel';}if(url)o.userData.preventStaticBake=true;
    if(customTexture){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of Array.isArray(o.material)?o.material:[o.material])if('map' in m){(m as THREE.MeshStandardMaterial).map=customTexture;(m as THREE.MeshStandardMaterial).color.set(item.color??'#ffffff');m.transparent=true;(m as THREE.MeshStandardMaterial).alphaTest=.02;m.needsUpdate=true;}}
    if(item.color&&(url||foliage||item.sourceId.startsWith('prop:')||/^topo2?:building:/.test(item.sourceId))){
      // Procedural props may use shared library materials; never tint the library itself.
      if(!url&&!foliage)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
      for(const m of Array.isArray(o.material)?o.material:[o.material])if('color' in m)(m as THREE.MeshStandardMaterial).color.set(item.color);
    }
  }});
  setEditorTransform(root,item);return root;
}
export function setEditorTransform(root:THREE.Object3D,item:EditorObject){root.position.fromArray(item.position);root.rotation.set(...item.rotation);root.scale.fromArray(item.scale);root.visible=!item.hidden;root.updateMatrixWorld(true);}
/** Geometry/materials belong to the object; image maps are shared source/library resources. */
export function disposeEditorObject(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){if(!o.geometry.userData.editorShared)o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});for(const texture of root.userData.editorOwnedTextures??[])texture.dispose();root.removeFromParent();}
