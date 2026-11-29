import {isOriginalDakarMap} from './dakar-editor-data';
import * as THREE from 'three';
import type {EditorArea,EditorDocument,EditorSurfaceRole} from './dakar-editor-data';
import {containsEditorArea} from './dakar-editor-data';
import {villageSandTexture} from './village-ground';

export function neighborhoodArea(document:EditorDocument,x:number,z:number):EditorArea|undefined{
 const areas=document.areas??[];for(let i=areas.length-1;i>=0;i--){const a=areas[i];if(containsEditorArea(a,x,z))return a;}
}


// Split horizontal world surfaces at authored area boundaries before choosing a finish.
// This also divides opposite sidewalks on an avenue separating two districts.
function splitAreaSurfaces(root:THREE.Object3D,document:EditorDocument){
 const xs=[...new Set(document.areas?.flatMap(a=>[a.minX,a.maxX])??[])],zs=[...new Set(document.areas?.flatMap(a=>[a.minZ,a.maxZ])??[])];
 const sources:THREE.Mesh[]=[];root.traverse(o=>{if(o instanceof THREE.Mesh&&!o.userData.neighborhoodAreaId&&['paving','grass','asphalt'].includes(o.userData.materialRole))sources.push(o);});
 type P=[number,number,number];
 const clip=(poly:P[],axis:number,bound:number,positive:boolean):P[]=>{
  const out:P[]=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],insideA=positive?a[axis]>=bound:a[axis]<=bound,insideB=positive?b[axis]>=bound:b[axis]<=bound;if(insideA)out.push(a);if(insideA!==insideB){const t=(bound-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}}return out;
 };
 const v=new THREE.Vector3();
 for(const mesh of sources){
  const box=new THREE.Box3().setFromObject(mesh),edges:[number,number][]=[...xs.filter(x=>x>box.min.x+.001&&x<box.max.x-.001).map(x=>[0,x] as [number,number]),...zs.filter(z=>z>box.min.z+.001&&z<box.max.z-.001).map(z=>[2,z] as [number,number])];
  if(!edges.length)continue;
  const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry,p=geometry.getAttribute('position'),groups=new Map<string,number[]>(),inverse=mesh.matrixWorld.clone().invert();
  for(let i=0;i<p.count;i+=3){
   let polygons:P[][]=[[0,1,2].map(n=>v.fromBufferAttribute(p,i+n).applyMatrix4(mesh.matrixWorld).toArray() as P)];
   for(const [axis,bound]of edges)polygons=polygons.flatMap(poly=>{
    const low=Math.min(...poly.map(a=>a[axis])),high=Math.max(...poly.map(a=>a[axis]));if(bound<=low+.00001||bound>=high-.00001)return [poly];return [clip(poly,axis,bound,true),clip(poly,axis,bound,false)].filter(a=>a.length>=3);
   });
   for(const poly of polygons){const x=poly.reduce((sum,a)=>sum+a[0],0)/poly.length,z=poly.reduce((sum,a)=>sum+a[2],0)/poly.length,key=neighborhoodArea(document,x,z)?.id??'',values=groups.get(key)??[];for(let n=1;n<poly.length-1;n++)for(const point of [poly[0],poly[n],poly[n+1]]){v.fromArray(point).applyMatrix4(inverse);values.push(v.x,v.y,v.z);}groups.set(key,values);}
  }
  for(const values of groups.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(values,3));g.computeVertexNormals();const fallbackUv=new Float32Array(values.length/3*2);for(let i=0;i<values.length/3;i++){v.set(values[i*3],values[i*3+1],values[i*3+2]).applyMatrix4(mesh.matrixWorld);fallbackUv[i*2]=v.x/4;fallbackUv[i*2+1]=-v.z/4;}g.setAttribute('uv',new THREE.BufferAttribute(fallbackUv,2));const copy=mesh.clone(false);copy.geometry=g;mesh.parent?.add(copy);copy.updateWorldMatrix(true,false);}
  if(geometry!==mesh.geometry)geometry.dispose();mesh.geometry.dispose();mesh.removeFromParent();
 }
}

/** Scene-owned shared finishes, with world-space tiling measured in metres. */
export function createNeighborhoodSurfaces(document:EditorDocument,failures:string[]){
 const textures=new Map<string,THREE.Texture>(),materials=new Map<string,THREE.MeshStandardMaterial>(),jobs:Promise<void>[]=[];
 let disposed=false;const loader=new THREE.TextureLoader();
 const apply=(root:THREE.Object3D)=>{
  if(!isOriginalDakarMap(document.cityId))return;
  root.updateWorldMatrix(true,true);splitAreaSurfaces(root,document);const centre=new THREE.Vector3();
  root.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const role=(o.userData.neighborhoodSurface??o.userData.materialRole) as EditorSurfaceRole;
   if(!['ground','paving','grass','asphalt'].includes(role))return;
   o.geometry.computeBoundingBox();o.geometry.boundingBox!.getCenter(centre).applyMatrix4(o.matrixWorld);
   const area=document.areas?.find(a=>a.id===o.userData.neighborhoodAreaId)??neighborhoodArea(document,centre.x,centre.z),surface=area?.surfaces?.[role];if(!surface)return;
   const villageSand=(document.cityId==='partner'||document.cityId==='merged')&&area?.districtId==='village-coast'&&role==='ground'&&surface.textureUrl?.endsWith('/sand-color.jpg');
   const key=(villageSand?'village:':'')+JSON.stringify(surface);let material=materials.get(key);
   if(!material){
    let map:THREE.Texture|undefined;
    if(villageSand){
     map=textures.get('village-sand');if(!map){map=villageSandTexture();textures.set('village-sand',map);}
    }else if(surface.textureUrl){
     map=textures.get(surface.textureUrl);
     if(!map){
      const url=surface.textureUrl;let resolve!:()=>void;jobs.push(new Promise<void>(r=>{resolve=r;}));
      map=loader.load(url,texture=>{if(disposed)texture.dispose();resolve();},undefined,()=>{failures.push(url);resolve();});
      map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;textures.set(url,map);
     }
    }
    material=new THREE.MeshStandardMaterial({...(map?{map}:{}),color:surface.color??'#ffffff',roughness:.94});material.name=`${area?.name} ${role}`;material.userData.materialRole=role;materials.set(key,material);
   }
   o.material=material;
   const old=o.geometry,geometry=old.index?old.toNonIndexed():old.clone(),positions=geometry.getAttribute('position'),uv=new Float32Array(positions.count*2),metres=surface.metres??4;
   for(let i=0;i<positions.count;i++){centre.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);uv[i*2]=centre.x/metres;uv[i*2+1]=-centre.z/metres;}
   geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));o.geometry=geometry;old.dispose();
  });
 };
 return {apply,get ready(){return Promise.all(jobs);},dispose(){disposed=true;textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}};
}
