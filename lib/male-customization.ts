import * as THREE from 'three';
import {normalizeFace,type FacialFeatures} from './facial-features';
import {SKIN_TONES,closestSkinTone} from './skin-tones';
import type {AvatarAnimationId} from './world-3d-animation-catalog';

export const MALE_ASSET_ROOT='/avatars/male/v3';
export const MALE_PLAYER_URL=`${MALE_ASSET_ROOT}/male-player-v3.glb`;
export const isMalePlayer=(gender?:string)=>gender?.toLowerCase()==='homme'||gender?.toLowerCase()==='male';
export type MaleAppearance={skinTone:string;hairStyle?:string;outfit?:string;accessory?:string;facialFeatures?:Partial<FacialFeatures>};
let images:Promise<HTMLImageElement[]>|undefined;
let headImages:Promise<HTMLImageElement[]>|undefined;
const clips=new Map<AvatarAnimationId,Promise<THREE.AnimationClip>>();
export function loadMaleAnimation(id:AvatarAnimationId):Promise<THREE.AnimationClip> {
  let pending=clips.get(id);
  if(!pending){
    pending=fetch(`/avatars/male/animations/${id}.json`).then(r=>{if(!r.ok)throw new Error(`Male ${id}: ${r.status}`);return r.json();})
      .then(json=>THREE.AnimationClip.parse(json)).catch(error=>{clips.delete(id);throw error;});
    clips.set(id,pending);
  }
  return pending;
}
/** Cache decoded images, not GPU textures. Every avatar owns its texture and
 * materials, so disposing a preview cannot break a player or another preview. */
export function loadMaleSkinImages():Promise<HTMLImageElement[]> {
  return images??=Promise.all(SKIN_TONES.map(t=>new THREE.ImageLoader().loadAsync(`${MALE_ASSET_ROOT}/skin-${t.color.slice(1)}.webp`)))
    .catch(error=>{images=undefined;throw error;});
}
export function loadMaleHeadImages():Promise<HTMLImageElement[]> {
  return headImages??=Promise.all(SKIN_TONES.map(t=>new THREE.ImageLoader().loadAsync(`${MALE_ASSET_ROOT}/head-skin-${t.color.slice(1)}.webp`)))
    .catch(error=>{headImages=undefined;throw error;});
}
export function maleOutfitSlot(outfit:string|undefined,slot:number):string {
  return outfit?.startsWith('male-')?outfit.split('|')[slot]??'original':'original';
}
export function setMaleOutfitSlot(outfit:string|undefined,slot:number,value:string):string {
  const parts=[maleOutfitSlot(outfit,0),maleOutfitSlot(outfit,1),maleOutfitSlot(outfit,2)];
  if(!parts[0].startsWith('male-'))parts[0]='male-original';
  parts[slot]=value;return parts.join('|');
}
export function prepareMaleCustomization(model:THREE.Group,skinImages?:HTMLImageElement[],headSkinImages?:HTMLImageElement[]):void {
  model.userData.maleSkinImages=skinImages;
  model.userData.maleHeadImages=headSkinImages;
  model.updateMatrixWorld(true);
  model.traverse(part=>{
    if(!(part instanceof THREE.Mesh))return;
    // Keep Blender's paired base/morph normals. Recomputing only base normals
    // makes facial presets shade against a different surface.
    part.castShadow=true;part.receiveShadow=true;
    if(part instanceof THREE.SkinnedMesh&&/^male-(body|top|pants)/.test(part.name)){
      const position=part.geometry.getAttribute('position'),support=new Float32Array(position.count);
      for(let i=0;i<position.count;i++){
        const p=part.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(part.matrixWorld);
        // Back of torso/hips only: hands, hair and loose cuffs must not decide
        // mattress contact. The mask is computed in the untouched bind pose.
        support[i]=p.y>.72&&p.y<1.43&&Math.abs(p.x)<.20&&p.z<-.025?1:0;
      }
      part.geometry.setAttribute('maleSleepSupport',new THREE.Float32BufferAttribute(support,1));
    }
    for(const material of Array.isArray(part.material)?part.material:[part.material]){
      if(material instanceof THREE.MeshStandardMaterial){
        material.metalness=0;material.emissive.set(0);material.emissiveIntensity=0;
        material.roughness=.82;
        material.transparent=false;material.opacity=1;material.alphaTest=0;
        if(material.map){
          // This generated atlas has many tightly packed UV islands. Mipmaps
          // mix their pale gutters into dark skin/clothes at city distance.
          material.map.minFilter=THREE.LinearFilter;material.map.generateMipmaps=false;material.map.needsUpdate=true;
        }
      }
    }
  });
}
/** A UV-space cloth mask keeps the alternate shirt's neckline and cuffs clean,
 * including mixed skin/cloth triangles. This changes cloth only, not skin. */
export function prepareMaleClothShader(model:THREE.Group,mask:THREE.Texture):void {
  const uniform={value:0};model.userData.maleIndigo=uniform;
  model.traverse(part=>{
    if(!(part instanceof THREE.Mesh))return;
    for(const material of Array.isArray(part.material)?part.material:[part.material]){
      if(!(material instanceof THREE.MeshStandardMaterial)||!material.name.startsWith('male-atlas'))continue;
      material.onBeforeCompile=shader=>{
        shader.uniforms.maleClothMask={value:mask};shader.uniforms.maleIndigo=uniform;
        shader.fragmentShader='uniform sampler2D maleClothMask;\nuniform float maleIndigo;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          float maleCloth=texture2D(maleClothMask,vMapUv).r*maleIndigo;
          float maleFold=clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))/.13,.55,1.4);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.046,.107)*maleFold,maleCloth);`);
      };
      material.customProgramCacheKey=()=> 'male-cloth-v1';material.needsUpdate=true;
    }
  });
}
/** Presets drive exported Blender shape keys on each fitted part. They reset
 * to a neutral basis each time, so repeated selections never accumulate drift. */
export function applyMaleCustomization(model:THREE.Group,appearance:MaleAppearance):void {
  const face=normalizeFace(appearance.facialFeatures);
  const tone=closestSkinTone(appearance.skinTone),index=SKIN_TONES.findIndex(t=>t.color===tone);
  const selectedImage=(model.userData.maleSkinImages as HTMLImageElement[]|undefined)?.[index];
  const selectedHeadImage=(model.userData.maleHeadImages as HTMLImageElement[]|undefined)?.[index];
  const short=appearance.hairStyle==='short',bald=appearance.hairStyle==='bald';
  const alternate={top:maleOutfitSlot(appearance.outfit,0)==='male-indigo',pants:maleOutfitSlot(appearance.outfit,1)==='tapered',shoes:maleOutfitSlot(appearance.outfit,2)==='cream'};
  if(model.userData.maleIndigo)model.userData.maleIndigo.value=alternate.top?1:0;
  model.traverse(part=>{
    if(!(part instanceof THREE.Mesh))return;
    if(part.name==='male-hair')part.visible=!short&&!bald;
    if(part.name==='male-scalp')part.visible=true;
    if(part.name==='male-crop')part.visible=short;
    for(const slot of ['top','pants','shoes'] as const){
      if(part.name===`male-${slot}`)part.visible=!alternate[slot];
      if(part.name===`male-${slot}-alternate`)part.visible=alternate[slot];
    }
    if(part.morphTargetDictionary&&part.morphTargetInfluences){
      part.morphTargetInfluences.fill(0);
      for(const group of ['face','eyes','nose','mouth'] as const){
        const id=part.morphTargetDictionary[`${group}_${face[group]}`];
        if(id!==undefined)part.morphTargetInfluences[id]=1;
      }
    }
    for(const material of Array.isArray(part.material)?part.material:[part.material]){
      if(!(material instanceof THREE.MeshStandardMaterial))continue;
      if(material.name==='male-head-atlas'){
        material.color.set(0xffffff);
        if(selectedHeadImage&&material.map&&material.map.image!==selectedHeadImage){
          material.map.image=selectedHeadImage;material.map.needsUpdate=true;
        }
      }
      if(selectedImage&&material.map&&material.name.startsWith('male-atlas')&&material.map.image!==selectedImage){
        material.map.image=selectedImage;material.map.needsUpdate=true;
      }
    }
  });
}
