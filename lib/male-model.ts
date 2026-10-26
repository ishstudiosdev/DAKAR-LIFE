import * as THREE from 'three';

export const MALE_REVIEW_MODEL_URL='/avatars/male/meshy-male-rigged-v1.glb';
export type MaleReviewMotion='rest'|'Walking'|'Running';

/** Smooth exported seam-split normals without welding UVs or skin attributes.
 * Preserve creases over 60 degrees (shoe soles, cuffs, nostril rims). */
export function smoothMalePreviewNormals(geometry:THREE.BufferGeometry):void {
  geometry.computeVertexNormals();
  const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  const baseline=normal.array.slice(),groups=new Map<string,number[]>();
  for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i)].map(v=>Math.round(v*100000)).join(',');
    const group=groups.get(key);if(group)group.push(i);else groups.set(key,[i]);
  }
  const reference=new THREE.Vector3(),candidate=new THREE.Vector3(),sum=new THREE.Vector3();
  for(const vertices of groups.values())for(const i of vertices){
    reference.fromArray(baseline,i*3);sum.set(0,0,0);
    for(const j of vertices){candidate.fromArray(baseline,j*3);if(reference.dot(candidate)>.5)sum.add(candidate);}
    if(sum.lengthSq()>0){sum.normalize();normal.setXYZ(i,sum.x,sum.y,sum.z);}
  }
  normal.needsUpdate=true;
}

/** Keep native rig rotations and vertical motion; navigation owns horizontal travel. */
export function maleClipInPlace(source:THREE.AnimationClip,hips:THREE.Vector3):THREE.AnimationClip {
  const clip=source.clone();
  for(const track of clip.tracks){
    if(!/mixamorig:?Hips\.position$/.test(track.name))continue;
    for(let i=0;i<track.values.length;i+=3){track.values[i]=hips.x;track.values[i+2]=hips.z;}
  }
  return clip;
}

/** The supplied rigged export makes the albedo emissive and defaults to metal.
 * Correct only the private preview material, never the source GLB or female rig. */
export function prepareMalePreviewMaterials(model:THREE.Object3D):void {
  model.traverse(part=>{
    if(!(part instanceof THREE.Mesh))return;
    smoothMalePreviewNormals(part.geometry);
    for(const material of Array.isArray(part.material)?part.material:[part.material]){
      if(!(material instanceof THREE.MeshStandardMaterial))continue;
      material.metalness=0;material.roughness=.85;
      material.flatShading=false;
      material.emissive.set(0);material.emissiveIntensity=0;
      material.needsUpdate=true;
    }
  });
}
