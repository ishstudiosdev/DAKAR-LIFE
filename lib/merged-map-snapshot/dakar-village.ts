import type {EditorDocument} from '../dakar-editor-data';
import village from './dakar-village-snapshot.json';

// The village is the partner's saved layout, joined to the northern edge of Original Dakar.
export const VILLAGE_BOUNDARY=[{x:-108,z:-72},{x:108,z:-72},{x:108,z:-110.5},{x:89.5,z:-261},{x:-116,z:-295},{x:-111,z:-110.5}];
export const VILLAGE_SHORE=[{x:-120,z:-72},{x:120,z:-72},{x:120,z:-110.5},{x:100,z:-270},{x:-128,z:-307},{x:-123,z:-110.5}];
function insidePolygon(x:number,z:number,points:typeof VILLAGE_BOUNDARY){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;}return inside;}
export function inDakarVillage(x:number,z:number){return insidePolygon(x,z,VILLAGE_SHORE);}
export function villageShoreHeight(x:number,z:number){if(insidePolygon(x,z,VILLAGE_BOUNDARY)||!inDakarVillage(x,z))return 0;let distance=Infinity;for(let i=1;i<VILLAGE_BOUNDARY.length;i++){const a=VILLAGE_BOUNDARY[i],b=VILLAGE_BOUNDARY[(i+1)%VILLAGE_BOUNDARY.length],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));distance=Math.min(distance,Math.hypot(x-a.x-t*dx,z-a.z-t*dz));}return -.48*Math.min(1,distance/12);}
export function addDakarVillage(input:EditorDocument):EditorDocument{
 if(input.cityId!=='dakar')return input;
 if(input.objects.some(o=>o.id==='village-football-main'))return upgradeVillage(input);
 const objects=[...input.objects,...village.objects.map(o=>({...o,position:o.position as [number,number,number],rotation:o.rotation as [number,number,number],scale:o.scale as [number,number,number]}))];
 const roads=[...(input.roads??[]),...village.roads.map(r=>({...r,kind:r.kind as 'local'|'arterial'}))];
 const areas=[...(input.areas??[]),{id:'dakar-fishing-village',name:'Village des pêcheurs',minX:-116,maxX:108,minZ:-295,maxZ:-72,kind:'blank' as const,groundRole:'ground' as const,surfaces:{ground:{color:'#dfc59a'}}}];
 return upgradeVillage({...input,objects,roads,areas});
}
function upgradeVillage(input:EditorDocument):EditorDocument{
 let changed=false;
 const objects=input.objects.map(o=>{const match=/^village-(fishing|beached)-boat-(\d+)$/.exec(o.id);if(!match||o.assetUrl)return o;changed=true;const i=Number(match[2]),z=o.position[2],east=120+(z+110.5)*(20/159.5),x=match[1]==='fishing'?Math.max(o.position[0],east+7):o.position[0];return {...o,assetUrl:`/models/dakar-city/yoff-boat-${i%2+1}.glb`,position:[x,match[1]==='fishing'?-.28:.02,z] as [number,number,number]};});
 const areas=input.areas?.map(a=>{if(a.id!=='dakar-fishing-village'||(a.minX===-128&&a.maxX===120&&a.minZ===-307))return a;changed=true;return {...a,minX:-128,maxX:120,minZ:-307};});
 return changed?{...input,objects,areas}:input;
}
