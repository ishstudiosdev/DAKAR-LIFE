import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Bake static home surfaces by finish and interaction identity. Moving walls stay independent. */
export function batchHomeSurfaces(root:THREE.Object3D):THREE.Mesh[] {
 root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert(),matrix=new THREE.Matrix4();
 const buckets=new Map<string,{material:THREE.MeshStandardMaterial;parts:THREE.BufferGeometry[];id?:string;cast:boolean;receive:boolean}>();
 const sources:THREE.Mesh[]=[],oldGeometry=new Set<THREE.BufferGeometry>(),oldMaterials=new Set<THREE.Material>();
 root.traverse(o=>{
  if(!(o instanceof THREE.Mesh)||o instanceof THREE.SkinnedMesh||o instanceof THREE.InstancedMesh||o.userData.homeWall||o.userData.preventStaticBake||Array.isArray(o.material)||!(o.material instanceof THREE.MeshStandardMaterial)||o.material.transparent)return;
  const m=o.material,id=o.userData.homeObjectId as string|undefined;
  // These authored home materials use standard PBR channels. Keep every channel that changes shading separate.
  const key=JSON.stringify([id??'',m.type,m.map?.uuid,m.normalMap?.uuid,m.roughnessMap?.uuid,m.metalnessMap?.uuid,m.aoMap?.uuid,m.emissiveMap?.uuid,m.alphaMap?.uuid,m.roughness,m.metalness,m.normalScale.toArray(),m.emissive.getHex(),m.emissiveIntensity,m.side,m.alphaTest,m.opacity,m.flatShading,m.depthWrite,m.depthTest,m.vertexColors,o.castShadow,o.receiveShadow]);
  let bucket=buckets.get(key);
  if(!bucket){const material=m.clone();material.color.setHex(0xffffff);material.vertexColors=true;bucket={material,parts:[],id,cast:o.castShadow,receive:o.receiveShadow};buckets.set(key,bucket);}
  const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  geometry.applyMatrix4(matrix.multiplyMatrices(inverse,o.matrixWorld));
  const position=geometry.getAttribute('position'),existing=geometry.getAttribute('color'),colors=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){colors[i*3]=m.color.r*(m.vertexColors&&existing?existing.getX(i):1);colors[i*3+1]=m.color.g*(m.vertexColors&&existing?existing.getY(i):1);colors[i*3+2]=m.color.b*(m.vertexColors&&existing?existing.getZ(i):1);}
  for(const name of Object.keys(geometry.attributes))if(!['position','normal','uv'].includes(name))geometry.deleteAttribute(name);
  if(!geometry.getAttribute('uv'))geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(position.count*2),2));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));bucket.parts.push(geometry);
  sources.push(o);oldGeometry.add(o.geometry);oldMaterials.add(m);
 });
 sources.forEach(o=>o.removeFromParent());
 for(const bucket of buckets.values()){
  const geometry=mergeGeometries(bucket.parts,false);bucket.parts.forEach(g=>g.dispose());
  if(!geometry){bucket.material.dispose();throw new Error('Home surface batch has incompatible attributes');}
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,bucket.material);mesh.name=bucket.id?`Home interaction ${bucket.id}`:'Home static finish';
  mesh.castShadow=bucket.cast;mesh.receiveShadow=bucket.receive;if(bucket.id)mesh.userData.homeObjectId=bucket.id;root.add(mesh);
 }
 // Wall materials and other retained meshes can share the old sources; dispose only unreferenced resources.
 const retainedGeometry=new Set<THREE.BufferGeometry>(),retainedMaterials=new Set<THREE.Material>(),pickMeshes:THREE.Mesh[]=[];
 root.traverse(o=>{if(o instanceof THREE.Mesh){retainedGeometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])retainedMaterials.add(m);if(o.userData.homeObjectId)pickMeshes.push(o);}});
 oldGeometry.forEach(g=>{if(!retainedGeometry.has(g))g.dispose();});oldMaterials.forEach(m=>{if(!retainedMaterials.has(m))m.dispose();});
 return pickMeshes;
}

/** Furniture borrows texture maps from its library; the avatar owns cloned texture objects. */
export function disposeHomeSurfaces(root:THREE.Object3D,avatar:THREE.Object3D){
 const geometry=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 avatar.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);});
 root.traverse(o=>{if(o instanceof THREE.Mesh){geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
 geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
}
