import * as THREE from 'three';
import type { EditorDocument } from './dakar-editor-data';
import { CITY_BASE_PLAZAS,CITY_BASE_ROADS } from './dakar-city-layout';
import { StudyKit,bakeStudyGroup } from './city-study-kit';
import { applyDakarMaterials,type DakarMaterialLibrary } from './dakar-materials';

export function editorGroundHeight(_doc:EditorDocument,_x:number,_z:number){return 0;}
export function editorContainsWater(_doc:EditorDocument,_x:number,_z:number){return false;}
export function createEditorTerrain(document:EditorDocument,materials:DakarMaterialLibrary){
 const root=new THREE.Group(),kit=new StudyKit(),roadGroups=new Map<string,THREE.Group>(),owned=new Set<THREE.Material>(),ownedTextures=new Set<THREE.Texture>();
 const elevation=(x:number,z:number)=>editorGroundHeight(document,x,z);
 for(const area of document.areas??[{id:'original',name:'Original',minX:-108,maxX:108,minZ:-72,maxZ:72,kind:'city'}]){
  const x=(area.minX+area.maxX)/2,z=(area.minZ+area.maxZ)/2;
  kit.box(root,[x,-.15,z],[area.maxX-area.minX,.27,area.maxZ-area.minZ],area.kind==='blank'?'#c7bd9f':'#c3baa6',0).userData.materialRole='paving';
  if(area.kind==='blank')continue;
  for(const p of CITY_BASE_PLAZAS){let mesh:THREE.Mesh;if(p.radius)mesh=kit.cylinder(root,[p.x+x,.19,p.z+z],p.radius,p.radius,.035,'#c7c1ae',48);else mesh=kit.box(root,[p.x+x,p.kind==='beach'?.04:.19,p.z+z],[p.w,.05,p.d],p.kind==='park'?'#acb193':p.kind==='beach'?'#c7b68f':'#d3c8ad',0);mesh.userData.materialRole=p.kind==='park'?'grass':'paving';}
 }
 const surface=(group:THREE.Group,vertices:number[],color:string,role:string,lift:number)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,kit.mat(color));mesh.receiveShadow=true;mesh.userData.materialRole=role;group.add(mesh);};
 const ribbon=(group:THREE.Group,a:{x:number;z:number},b:{x:number;z:number},width:number,y:number,color:string,role:string)=>{
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.01)return;const nx=-dz/len*width/2,nz=dx/len*width/2,steps=Math.max(1,Math.ceil(len/6)),v:number[]=[];
  const point=(t:number,sign:number)=>{const x=a.x+dx*t+nx*sign,z=a.z+dz*t+nz*sign;return [x,elevation(x,z)+y,z];};
  for(let i=0;i<steps;i++){const al=point(i/steps,1),ar=point(i/steps,-1),bl=point((i+1)/steps,1),br=point((i+1)/steps,-1);v.push(...al,...bl,...ar,...ar,...bl,...br);}surface(group,v,color,role,y);
 };
 const disc=(group:THREE.Group,x:number,z:number,r:number,y:number,color:string,role:string)=>{const v:number[]=[];for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10,ax=x+Math.cos(a)*r,az=z+Math.sin(a)*r,bx=x+Math.cos(b)*r,bz=z+Math.sin(b)*r;v.push(x,elevation(x,z)+y,z,bx,elevation(bx,bz)+y,bz,ax,elevation(ax,az)+y,az);}surface(group,v,color,role,y);};
 const roads=document.roads??CITY_BASE_ROADS;
 for(const road of roads){const group=new THREE.Group();group.userData.editorRoadId=road.id;roadGroups.set(road.id,group);root.add(group);for(let i=1;i<road.points.length;i++)ribbon(group,road.points[i-1],road.points[i],road.width+4.4,.075,'#c9c5b5','paving');for(const p of road.points)disc(group,p.x,p.z,(road.width+4.4)/2,.075,'#c9c5b5','paving');}
 for(const road of roads){const group=roadGroups.get(road.id)!;for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);ribbon(group,a,b,road.width,.115,'#d7d9d2','asphalt');if(road.width>=6&&len>7)for(let t=3;t<len-2;t+=5.5)ribbon(group,{x:a.x+dx*t/len,z:a.z+dz*t/len},{x:a.x+dx*Math.min(len,t+2.4)/len,z:a.z+dz*Math.min(len,t+2.4)/len},.1,.14,'#d2cdb5','paint');}for(const p of road.points)disc(group,p.x,p.z,road.width/2,.115,'#d7d9d2','asphalt');}
 applyDakarMaterials(root,materials,'paving');
 const collectRoadMaterials=(group:THREE.Group)=>group.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;for(const m of Array.isArray(o.material)?o.material:[o.material])owned.add(m);}});
 if(roadGroups.size>50){
  const sources=new THREE.Group(),display=new THREE.Group();sources.visible=false;sources.name='Editable road sources';
  for(const group of roadGroups.values()){display.add(group.clone(true));sources.add(group);}
  bakeStudyGroup(display,Infinity,true);collectRoadMaterials(display);root.add(sources,display);
 }else for(const group of roadGroups.values()){const old=new Set<THREE.BufferGeometry>();group.traverse(o=>{if(o instanceof THREE.Mesh)old.add(o.geometry);});bakeStudyGroup(group,128,true);old.forEach(g=>g.dispose());collectRoadMaterials(group);}

 return {root,roadGroups,dispose(){root.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});owned.forEach(m=>m.dispose());ownedTextures.forEach(t=>t.dispose());root.removeFromParent();kit.dispose();}};
}
