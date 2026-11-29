import * as THREE from 'three';
import {villageSandTexture,villageDirtRoad} from './village-ground';
import {dakarRiverBlocked} from './dakar-river';
import {createNeighborhoodSurfaces} from './dakar-neighborhood-surfaces';
import {roadCurbs,ROAD_CURB} from './road-curbs';
import {conformTopoRoad} from './topo-road-surface';
import type { EditorDocument,EditorArea,EditorRoad } from './dakar-editor-data';
import {isOriginalDakarMap,containsEditorArea} from './dakar-editor-data';
import { CITY_BASE_PLAZAS,CITY_BASE_ROADS } from './dakar-city-layout';
import { StudyKit,bakeStudyGroup } from './city-study-kit';
import { applyDakarMaterials,type DakarMaterialLibrary } from './dakar-materials';
import { createTopoTerrain,topoGroundHeight,topoContainsWater } from './topo-city-terrain';
import { dakarCoastHeight } from './merged-map-snapshot/dakar-yoff-shore';

function mappedGrassTexture(){
 const size=128,pixels=new Uint8Array(size*size*4);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){const hash=(Math.imul(x+1,73856093)^Math.imul(z+1,19349663))>>>0,grain=((hash&255)/255-.5)*18+Math.sin(x*Math.PI*6/size)*Math.sin(z*Math.PI*10/size)*5,blade=hash%29===0?-10:0,i=(z*size+x)*4;pixels.set([150+grain+blade,162+grain+blade,114+grain*.7+blade,255],i);}
 const map=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;return map;
}
export function editorGroundHeight(doc:EditorDocument,x:number,z:number){
 if(doc.cityId==='merged'&&x<=-108&&z>=-72&&z<=72)return dakarCoastHeight(x,z);
 const area=doc.areas?.find(a=>containsEditorArea(a,x,z));
 return area?.kind==='topo'?topoGroundHeight(x-(area.minX+area.maxX)/2,z-(area.minZ+area.maxZ)/2,doc.cityId):0;
}
export function editorContainsWater(doc:EditorDocument,x:number,z:number){if(dakarRiverBlocked(doc,x,z,.3))return true;const area=doc.areas?.find(a=>containsEditorArea(a,x,z));if(!area && doc.areas?.some(a=>a.points))return true;return area?.kind==='topo'?topoContainsWater(x-(area.minX+area.maxX)/2,z-(area.minZ+area.maxZ)/2,doc.cityId):false;}
export function createEditorTerrain(document:EditorDocument,materials:DakarMaterialLibrary){
 const root=new THREE.Group(),kit=new StudyKit(),roadGroups=new Map<string,THREE.Group>(),owned=new Set<THREE.Material>(),ownedTextures=new Set<THREE.Texture>();
 const elevation=(x:number,z:number)=>editorGroundHeight(document,x,z);
 const neighborhood=createNeighborhoodSurfaces(document,materials.failures??[]);
 const areas:EditorArea[]=document.areas??[{id:'original',name:'Original',minX:-108,maxX:108,minZ:-72,maxZ:72,kind:'city'}];
 for(const area of areas){
  // The GitHub shoreline mesh supplies the sloping sand here; a flat slab would bury it.
  if(document.cityId==='merged'&&['yoff-fishing-beach','dakar-west-coast-north','dakar-west-coast-south'].includes(area.id))continue;
  const x=(area.minX+area.maxX)/2,z=(area.minZ+area.maxZ)/2;
  if(area.kind==='topo'){const terrain=createTopoTerrain(materials,x,z,document.cityId);let turf:THREE.Texture|undefined;terrain.traverse(o=>{if(o instanceof THREE.Mesh&&o.userData.materialRole==='grass'){if(!turf){turf=mappedGrassTexture();ownedTextures.add(turf);}for(const material of Array.isArray(o.material)?o.material:[o.material])if(material instanceof THREE.MeshStandardMaterial){material.map=turf;material.color.set('#cdd2ba');material.needsUpdate=true;}const old=o.geometry,flat=old.index?old.toNonIndexed():old,positions=flat.getAttribute('position'),vertices:number[]=[];for(let i=0;i<positions.count;i++)vertices.push(positions.getX(i)+x,positions.getY(i),positions.getZ(i)+z);const conformed=conformTopoRoad(vertices,document,.07),uv:number[]=[];for(let i=0;i<conformed.length;i+=3){conformed[i]-=x;conformed[i+2]-=z;uv.push(conformed[i]/3,conformed[i+2]/3);}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(conformed,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();o.geometry=geometry;old.dispose();if(flat!==old)flat.dispose();}if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])owned.add(m);});root.add(terrain);continue;}
  let patch:THREE.Mesh;
  if(area.points){
   const shape=new THREE.Shape(area.points.map(p=>new THREE.Vector2(p.x,-p.z)));
   const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);
   patch=kit.mesh(root,geometry,[0,area.groundRole==='grass'?.015:-.015,0],area.kind==='blank'?'#c7bd9f':'#c3baa6');patch.castShadow=false;
  }else patch=kit.box(root,[x,area.groundRole==='grass'?.005:-.15,z],[area.maxX-area.minX,area.groundRole==='grass'?.02:.27,area.maxZ-area.minZ],area.kind==='blank'?'#c7bd9f':'#c3baa6',0);
  patch.userData.materialRole=area.groundRole==='grass'?'grass':'paving';patch.userData.neighborhoodSurface=area.groundRole??'ground';patch.userData.neighborhoodAreaId=area.id;
  if(area.kind==='blank')continue;
  for(const p of CITY_BASE_PLAZAS){if(area.points&&![-1,1].every(sx=>[-1,1].every(sz=>containsEditorArea(area,p.x+x+sx*(p.radius??p.w/2),p.z+z+sz*(p.radius??p.d/2)))))continue;let mesh:THREE.Mesh;if(p.radius)mesh=kit.cylinder(root,[p.x+x,.19,p.z+z],p.radius,p.radius,.035,'#c7c1ae',48);else mesh=kit.box(root,[p.x+x,p.kind==='beach'?.04:.19,p.z+z],[p.w,.05,p.d],p.kind==='park'?'#acb193':p.kind==='beach'?'#c7b68f':'#d3c8ad',0);mesh.userData.materialRole=p.kind==='park'?'grass':'paving';}
 }
 const surface=(group:THREE.Group,vertices:number[],color:string,role:string,lift:number)=>{vertices=conformTopoRoad(vertices,document,lift);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,kit.mat(color));mesh.receiveShadow=true;mesh.userData.materialRole=role;group.add(mesh);};
 const ribbon=(group:THREE.Group,a:{x:number;z:number},b:{x:number;z:number},width:number,y:number,color:string,role:string)=>{
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.01)return;const nx=-dz/len*width/2,nz=dx/len*width/2,steps=Math.max(1,Math.ceil(len/6)),v:number[]=[];
  const point=(t:number,sign:number)=>{const x=a.x+dx*t+nx*sign,z=a.z+dz*t+nz*sign;return [x,elevation(x,z)+y,z];};
  for(let i=0;i<steps;i++){const al=point(i/steps,1),ar=point(i/steps,-1),bl=point((i+1)/steps,1),br=point((i+1)/steps,-1);v.push(...al,...bl,...ar,...ar,...bl,...br);}surface(group,v,color,role,y);
 };
 const disc=(group:THREE.Group,x:number,z:number,r:number,y:number,color:string,role:string)=>{const v:number[]=[];for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10,ax=x+Math.cos(a)*r,az=z+Math.sin(a)*r,bx=x+Math.cos(b)*r,bz=z+Math.sin(b)*r;v.push(x,elevation(x,z)+y,z,bx,elevation(bx,bz)+y,bz,ax,elevation(ax,az)+y,az);}surface(group,v,color,role,y);};
 const softVillageRoad=(r:EditorRoad)=>(document.cityId==='partner'||document.cityId==='merged')&&r.surface==='dirt'&&r.districtId==='village-coast';
 let villageMap:THREE.Texture|undefined;
 const roads:readonly EditorRoad[]=document.roads??CITY_BASE_ROADS;
 for(const road of roads){const group=new THREE.Group();group.userData.editorRoadId=road.id;roadGroups.set(road.id,group);root.add(group);if(softVillageRoad(road)){if(!villageMap){villageMap=villageSandTexture();ownedTextures.add(villageMap);}group.add(villageDirtRoad(road,villageMap));group.userData.villageSoftRoad=true;continue;}const dirt=road.surface==='dirt',width=road.width+2*(dirt?.55:road.sidewalkWidth??2.2);for(let i=1;i<road.points.length;i++)ribbon(group,road.points[i-1],road.points[i],width,.075,dirt?'#c2a274':'#c9c5b5',dirt?'earth':'paving');for(const p of road.points)disc(group,p.x,p.z,width/2,.075,dirt?'#c2a274':'#c9c5b5',dirt?'earth':'paving');}
 for(const road of roads){if(softVillageRoad(road))continue;const group=roadGroups.get(road.id)!,dirt=road.surface==='dirt';for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);ribbon(group,a,b,road.width,.115,dirt?'#ac885c':'#d7d9d2',dirt?'earth':'asphalt');if(!dirt&&road.width>=6&&len>7)for(let t=3;t<len-2;t+=5.5)ribbon(group,{x:a.x+dx*t/len,z:a.z+dz*t/len},{x:a.x+dx*Math.min(len,t+2.4)/len,z:a.z+dz*Math.min(len,t+2.4)/len},.1,.14,'#d2cdb5','paint');}for(const p of road.points)disc(group,p.x,p.z,road.width/2,.115,dirt?'#ac885c':'#d7d9d2',dirt?'earth':'asphalt');}
 // Earth lanes retain their authored matte finish instead of acquiring asphalt textures.
 root.traverse(o=>{if(o instanceof THREE.Mesh&&o.userData.materialRole==='earth')o.userData.dakarTextured=true;});
 for(const curb of roadCurbs(isOriginalDakarMap(document.cityId)?roads.filter(r=>r.surface!=='dirt'):[])){
  const mesh=kit.box(roadGroups.get(curb.roadId)!,[curb.x,elevation(curb.x,curb.z)+ROAD_CURB.lift,curb.z],[ROAD_CURB.width,ROAD_CURB.height,curb.length],ROAD_CURB.color,ROAD_CURB.bevel);
  mesh.rotation.y=curb.yaw;mesh.userData.materialRole='stone';
 }
 applyDakarMaterials(root,materials,'paving');neighborhood.apply(root);
 // Flat ocean makes the authored shoreline visible without adding terrain physics.
 if(areas.some(area=>area.points)){
  const ocean=kit.box(root,[0,-.36,0],[8000,.1,8000],'#69b7c9',0);ocean.name='Coastal ocean';ocean.castShadow=false;
 }
 const collectRoadMaterials=(group:THREE.Group)=>group.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;for(const m of Array.isArray(o.material)?o.material:[o.material])owned.add(m);}});
 if(roadGroups.size>50&&!document.districts?.length){
  const sources=new THREE.Group(),display=new THREE.Group();sources.visible=false;sources.name='Editable road sources';
  for(const group of roadGroups.values()){display.add(group.clone(true));sources.add(group);}
  bakeStudyGroup(display,Infinity,true);collectRoadMaterials(display);root.add(sources,display);
 }else for(const group of roadGroups.values()){if(group.userData.villageSoftRoad){collectRoadMaterials(group);continue;}const old=new Set<THREE.BufferGeometry>();group.traverse(o=>{if(o instanceof THREE.Mesh)old.add(o.geometry);});bakeStudyGroup(group,128,true);old.forEach(g=>g.dispose());collectRoadMaterials(group);}

 return {root,roadGroups,ready:neighborhood.ready,dispose(){neighborhood.dispose();root.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});owned.forEach(m=>m.dispose());ownedTextures.forEach(t=>t.dispose());root.removeFromParent();kit.dispose();}};
}
