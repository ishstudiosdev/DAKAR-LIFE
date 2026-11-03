import * as THREE from 'three';

/** Isolate garment materials, then tint their authored base color without changing the texture. */
export function createOutfitTint(mesh:THREE.Mesh){
 const originals=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 const materials=originals.map(material=>material.clone());
 mesh.material=Array.isArray(mesh.material)?materials:materials[0];
 const bases=materials.map(material=>material instanceof THREE.MeshStandardMaterial?material.color.clone():null);
 return (tint:string)=>{
  const multiplier=new THREE.Color(tint);
  materials.forEach((material,index)=>{const base=bases[index];if(base&&material instanceof THREE.MeshStandardMaterial)material.color.copy(base).multiply(multiplier);});
 };
}
