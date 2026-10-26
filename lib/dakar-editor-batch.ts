import * as THREE from 'three';
import { bakeStudyGroup } from './city-study-kit';
import {topoBuildingInfo} from './topo-city-art';
import type { EditorObject } from './dakar-editor-data';
/** Display LODs share editable source data without taking ownership of it. */
export function createEditorBatch(entries:{item:EditorObject;root:THREE.Group}[],cellSize=96,keepArchitecture=false){
 const root=new THREE.Group(),borrowedMaterials=new Set<THREE.Material>(),borrowedGeometry=new Set<THREE.BufferGeometry>(),temporary=new Set<THREE.BufferGeometry>();
 const cells=new Map<string,{x:number;z:number;near:THREE.Group;far:THREE.Group;architecture:THREE.Group;trees:Map<string,{mesh:THREE.Mesh;matrices:THREE.Matrix4[]}>;canopies:THREE.Matrix4[];trunks:THREE.Matrix4[]}>();
 const sphere=new THREE.SphereGeometry(1,10,7),trunk=new THREE.CylinderGeometry(.7,1,1,6),leafMaterial=new THREE.MeshStandardMaterial({color:'#697853',roughness:.95}),barkMaterial=new THREE.MeshStandardMaterial({color:'#776c58',roughness:1});
 const borrow=(source:THREE.Object3D)=>source.traverse(o=>{if(o instanceof THREE.Mesh){borrowedGeometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])borrowedMaterials.add(m);}});
 const matrix=(position:THREE.Vector3,scale:THREE.Vector3)=>new THREE.Matrix4().compose(position,new THREE.Quaternion(),scale);
 for(const {item,root:source} of entries){
  if(item.hidden)continue;source.updateMatrixWorld(true);
  const cx=Math.floor(source.position.x/cellSize),cz=Math.floor(source.position.z/cellSize),key=cx+','+cz;
  const cell=cells.get(key)??{x:(cx+.5)*cellSize,z:(cz+.5)*cellSize,near:new THREE.Group(),far:new THREE.Group(),architecture:new THREE.Group(),trees:new Map(),canopies:[] as THREE.Matrix4[],trunks:[] as THREE.Matrix4[]};cells.set(key,cell);
  if(item.sourceId.startsWith('foliage:')||item.sourceId==='prop:tree'||item.sourceId==='prop:bush'){
   let index=0;source.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const key=[item.sourceId,item.color??'',item.textureUrl??'',item.textureRepeat?.join(',')??'',item.textureRotation??'',item.textureFlipY??'',index++].join(':');const batch=cell.trees.get(key)??{mesh:o,matrices:[] as THREE.Matrix4[]};batch.matrices.push(o.matrixWorld.clone());cell.trees.set(key,batch);});
   const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),palm=/Palm/.test(item.sourceId),bush=/Bush|bush/.test(item.sourceId);
   cell.canopies.push(matrix(new THREE.Vector3(center.x,box.min.y+size.y*(palm?.88:bush?.5:.64),center.z),new THREE.Vector3(size.x*.51,size.y*(palm?.16:bush?.5:.38),size.z*.51)));
   if(!bush)cell.trunks.push(matrix(new THREE.Vector3(center.x,box.min.y+size.y*(palm?.43:.21),center.z),new THREE.Vector3(Math.min(size.x*.045,.3),size.y*(palm?.86:.42),Math.min(size.z*.045,.3))));
  }else{
   const copy=source.clone(true);borrow(copy);(keepArchitecture?cell.architecture:cell.near).add(copy);
   const data=topoBuildingInfo(item.sourceId);
   if(data&&!keepArchitecture){
    const shape=new THREE.Shape(data.ring.map(([x,z])=>new THREE.Vector2(x,-z)));for(const hole of data.holes??[])shape.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z))));
    let wall:THREE.Material|undefined,roof:THREE.Material|undefined;source.traverse(o=>{if(o instanceof THREE.Mesh&&!Array.isArray(o.material)){wall??=o.material;if(o.material.userData.materialRole==='plaster')wall=o.material;if(o.material.userData.materialRole==='roof')roof=o.material;}});
    if(wall){const geo=new THREE.ExtrudeGeometry(shape,{depth:data.height+3,bevelEnabled:false,steps:1,curveSegments:1});geo.rotateX(-Math.PI/2);geo.translate(0,-3,0);geo.applyMatrix4(source.matrixWorld);const mesh=new THREE.Mesh(geo,wall);temporary.add(geo);borrowedMaterials.add(wall);cell.far.add(mesh);
     const cap=new THREE.ShapeGeometry(shape);cap.rotateX(-Math.PI/2);cap.translate(0,data.height+.5,0);cap.applyMatrix4(source.matrixWorld);temporary.add(cap);borrowedMaterials.add(roof??wall);cell.far.add(new THREE.Mesh(cap,roof??wall));}
   }
  }
 }
 const instances=(geometry:THREE.BufferGeometry,material:THREE.Material|THREE.Material[],matrices:THREE.Matrix4[],label:string)=>{
  if(!matrices.length)return null;const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;mesh.userData.editorTreeLod=label;return mesh;
 };
 for(const cell of cells.values()){
  if(keepArchitecture){bakeStudyGroup(cell.architecture,Infinity,true);root.add(cell.architecture);}
  bakeStudyGroup(cell.near,Infinity,true);bakeStudyGroup(cell.far,Infinity,true);
  for(const {mesh,matrices} of cell.trees.values()){borrow(mesh);const instance=instances(mesh.geometry,mesh.material,matrices,'near');if(instance)cell.near.add(instance);}
  const canopy=instances(sphere,leafMaterial,cell.canopies,'far'),bark=instances(trunk,barkMaterial,cell.trunks,'far');if(canopy)cell.far.add(canopy);if(bark)cell.far.add(bark);
  const lod=new THREE.LOD();lod.position.set(cell.x,0,cell.z);cell.near.position.set(-cell.x,0,-cell.z);cell.far.position.copy(cell.near.position);lod.addLevel(cell.near,0);lod.addLevel(cell.far,180,.12);root.add(lod);
 }
 temporary.forEach(g=>g.dispose());
 return {root,dispose(){const geos=new Set<THREE.BufferGeometry>([sphere,trunk]),mats=new Set<THREE.Material>([leafMaterial,barkMaterial]);root.traverse(o=>{if(o instanceof THREE.Mesh){if(o instanceof THREE.InstancedMesh)o.dispose();if(!borrowedGeometry.has(o.geometry))geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(!borrowedMaterials.has(m))mats.add(m);}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());root.removeFromParent();}};
}
export function canBatchEditorObject(root:THREE.Object3D){let allowed=true;root.traverse(o=>{if(o.userData.preventStaticBake||o instanceof THREE.SkinnedMesh)allowed=false;});return allowed;}
