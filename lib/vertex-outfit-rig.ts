import * as THREE from 'three';

/** Bind a garment study to an unscaled character in its original bind space. */
export function attachOutfitToCharacter(character:THREE.Object3D, garment:THREE.SkinnedMesh):void {
 const bones=new Map<string,THREE.Bone>();
 character.traverse(node=>{if(node instanceof THREE.Bone){if(bones.has(node.name))throw new Error(`Duplicate character bone: ${node.name}`);bones.set(node.name,node);}});
 const mapped=garment.skeleton.bones.map(bone=>{const target=bones.get(bone.name);if(!target)throw new Error(`Missing character bone: ${bone.name}`);return target;});
 const inverses=garment.skeleton.boneInverses.map(matrix=>matrix.clone());
 const bindMatrix=garment.bindMatrix.clone();
 character.updateWorldMatrix(true,true);garment.updateWorldMatrix(true,true);
 character.attach(garment);
 garment.bind(new THREE.Skeleton(mapped,inverses),bindMatrix);
 garment.frustumCulled=false;
}

/** Copy shared body shape controls to a garment after the character changes.
 * Unmatched garment controls are left untouched; garments may have their own
 * corrective shapes in addition to the body controls.
 */
export function syncOutfitMorphs(body:THREE.Mesh, garment:THREE.Mesh):number {
 const source=body.morphTargetDictionary, target=garment.morphTargetDictionary;
 const bodyValues=body.morphTargetInfluences, garmentValues=garment.morphTargetInfluences;
 if(!source||!target||!bodyValues||!garmentValues)return 0;
 let copied=0;
 for(const [name,targetIndex] of Object.entries(target)){
  const sourceIndex=source[name];
  if(sourceIndex===undefined)continue;
  const value=bodyValues[sourceIndex];
  if(!Number.isFinite(value))continue;
  garmentValues[targetIndex]=value;copied++;
 }
 return copied;
}
