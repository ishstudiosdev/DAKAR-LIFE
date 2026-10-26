import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import templates from './generated/topo-city-templates.json';
import secondTemplates from './generated/topo-city-0e170d-templates.json';
import { applyDakarMaterials, type DakarMaterialLibrary, type MaterialRole } from './dakar-materials';
import { topoGroundHeight } from './topo-city-terrain';

type Ring = [number, number][];
type Building = {key:string;name:string;ring:Ring;holes?:Ring[];height:number;groundHeight:number;center:[number,number];businessId?:string};
const buildings = new Map<string,Building>([
 ...(templates.buildings as unknown as Building[]).map(b => [`topo:building:${b.key}`,b] as [string,Building]),
 ...(secondTemplates.buildings as unknown as Building[]).map(b => [`topo2:building:${b.key}`,b] as [string,Building]),
]);
const walls=['#d1c8b3','#c3b398','#d9d4c8','#c5bfaa','#c9ac98','#abb8b0','#beb7ab','#d4c7b4'];
const shutters=['#536e67','#686657','#7a6553','#5f7479'];
let businessAtlas:THREE.MeshStandardMaterial|undefined;
const businessSigns=[...new Map([...buildings.values()].filter(b=>b.businessId).map(b=>[b.businessId,b])).values()];
function businessSignMaterial(){
 if(businessAtlas||typeof document==='undefined')return businessAtlas;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;const ctx=canvas.getContext('2d');if(!ctx)return;
 const row=canvas.height/businessSigns.length;ctx.fillStyle='#405d56';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.textAlign='center';ctx.textBaseline='middle';
 businessSigns.forEach((b,i)=>{ctx.strokeStyle='#b7ad88';ctx.lineWidth=2;ctx.strokeRect(12,i*row+4,1000,row-8);ctx.fillStyle='#eee5cd';let font=30;do{ctx.font=`600 ${font--}px Arial, sans-serif`;}while(ctx.measureText(b.name).width>950&&font>12);ctx.fillText(b.name,512,(i+.5)*row);});
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;businessAtlas=new THREE.MeshStandardMaterial({map,roughness:.9});businessAtlas.name='Dakar business sign atlas';return businessAtlas;
}
function hash(value:string){let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function contains(ring:Ring,x:number,z:number){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function topoBuildingInfo(sourceId:string){return buildings.get(sourceId);}
/** Geographic footprint retained exactly; the authored facade kit uses metres throughout. */
export function createTopoBuilding(sourceId:string,materials:DakarMaterialLibrary):THREE.Group {
 const data=buildings.get(sourceId),root=new THREE.Group();root.name=data?.name??'Topographic building';if(!data)return root;
 const seed=hash(data.key),height=Math.max(2.8,data.height),wall=walls[seed%walls.length],trim='#ded6c4',accent=shutters[(seed>>>5)%shutters.length];
 const owned=new Map<string,THREE.MeshStandardMaterial>();
 const material=(role:MaterialRole,color:string)=>{const k=role+color;let m=owned.get(k);if(!m){m=materials.material(role,color).clone();owned.set(k,m);}return m;};
 const add=(g:THREE.BufferGeometry,role:MaterialRole,color:string,pos?:[number,number,number],yaw=0)=>{const mesh=new THREE.Mesh(g,material(role,color));if(pos)mesh.position.set(...pos);mesh.rotation.y=yaw;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.materialRole=role;root.add(mesh);return mesh;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,role:MaterialRole,color:string,yaw=0)=>add(new THREE.BoxGeometry(w,h,d),role,color,[x,y,z],yaw);
 const shape=new THREE.Shape(data.ring.map(([x,z])=>new THREE.Vector2(x,-z)));
 for(const hole of data.holes??[])shape.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z))));
 const cityId=sourceId.startsWith('topo2:')?'topoexport-0e170d':undefined;
 const foundationDepth=Math.max(.22,...data.ring.map(([x,z])=>data.groundHeight-topoGroundHeight(x+data.center[0],z+data.center[1],cityId)+.18));
 const foundation=new THREE.ExtrudeGeometry(shape,{depth:foundationDepth+.12,steps:1,bevelEnabled:false,curveSegments:1});foundation.rotateX(-Math.PI/2);foundation.translate(0,-foundationDepth,0);add(foundation,'stone','#9c9688');
 const shell=new THREE.ExtrudeGeometry(shape,{depth:height-.08,steps:1,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:1,curveSegments:1});shell.rotateX(-Math.PI/2);shell.translate(0,.04,0);add(shell,'plaster',wall);
 const slab=new THREE.ExtrudeGeometry(shape,{depth:.12,steps:1,bevelEnabled:false,curveSegments:1});slab.rotateX(-Math.PI/2);slab.translate(0,height+.025,0);add(slab,'stone','#bdb3a0');
 const edges=data.ring.map((a,i)=>{const b=data.ring[(i+1)%data.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);let nx=-dz/(length||1),nz=dx/(length||1);const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(contains(data.ring,x+nx*.12,z+nz*.12)){nx=-nx;nz=-nz;}return {a,b,length,x,z,nx,nz,yaw:Math.atan2(nx,nz)};}).filter(e=>e.length>1.4);
 const front=edges.length?edges.reduce((best,e)=>e.length>best.length?e:best):undefined;
 const floors=Math.min(5,Math.max(1,Math.floor(height/3)));
 for(const e of edges){
  // Low plaster parapets, drip ledges and a dark skirting establish scale and grounding.
  box(e.x+e.nx*.02,height+.25,e.z+e.nz*.02,e.length+.04,.38,.16,'plaster',wall,e.yaw);
  box(e.x+e.nx*.06,.24,e.z+e.nz*.06,e.length,.42,.10,'stone','#9c9688',e.yaw);
  box(e.x+e.nx*.07,height-.12,e.z+e.nz*.07,e.length+.08,.14,.20,'stone',trim,e.yaw);
  const slots=Math.min(5,Math.max(1,Math.floor(e.length/3.3))),windowWidth=Math.min(1.2,e.length/(slots+1)*.57);
  for(let floor=0;floor<floors;floor++)for(let slot=0;slot<slots;slot++){
   const t=(slot+1)/(slots+1),x=e.a[0]+(e.b[0]-e.a[0])*t,z=e.a[1]+(e.b[1]-e.a[1])*t;
   if(e===front&&floor===0&&Math.abs(t-.5)<.24)continue;
   const y=Math.min(height-1.2,1.9+floor*3);
   if(y<1)continue;
   box(x+e.nx*.075,y,z+e.nz*.075,windowWidth+.16,1.5,.14,'stone',trim,e.yaw);
   box(x+e.nx*.16,y,z+e.nz*.16,windowWidth,1.28,.025,'glass','#617d82',e.yaw);
   box(x+e.nx*.19,y,z+e.nz*.19,.045,1.3,.045,'paint',accent,e.yaw);
   box(x+e.nx*.22,y-.73,z+e.nz*.22,windowWidth+.3,.11,.32,'stone',trim,e.yaw);
  }
 }
 if(front){const e=front,x=e.x+e.nx*.17,z=e.z+e.nz*.17;
  box(x,1.18,z,1.24,2.36,.16,'stone',trim,e.yaw);box(x+e.nx*.11,1.13,z+e.nz*.11,.98,2.18,.12,'wood','#625545',e.yaw);
  // Businesses have recessed display glazing, a textile awning and a restrained painted fascia.
  if(data.businessId){
   const width=Math.min(e.length*.8,6.6);box(e.x+e.nx*.42,2.75,e.z+e.nz*.42,width,.18,1.0,'fabric',accent,e.yaw);
   box(e.x+e.nx*.9,2.57,e.z+e.nz*.9,width,.25,.08,'fabric',accent,e.yaw);
   box(e.x+e.nx*.16,3.15,e.z+e.nz*.16,width,.52,.12,'paint',accent,e.yaw);
   const signMaterial=businessSignMaterial();if(signMaterial){const geometry=new THREE.PlaneGeometry(width-.08,.48),uv=geometry.getAttribute('uv'),row=businessSigns.findIndex(b=>b.businessId===data.businessId),count=businessSigns.length;for(let i=0;i<uv.count;i++)uv.setY(i,1-(row+1-uv.getY(i))/count);const sign=new THREE.Mesh(geometry,signMaterial);sign.position.set(e.x+e.nx*.229,3.15,e.z+e.nz*.229);sign.rotation.y=e.yaw;root.add(sign);}
   for(const sign of [-1,1]){const along=Math.min(1.65,e.length*.27),tx=e.x+e.nz*along*sign+e.nx*.13,tz=e.z-e.nx*along*sign+e.nz*.13;box(tx,1.35,tz,1.3,1.9,.06,'glass','#708e92',e.yaw);}
  }
 }
 // A smaller subset of compact rectangular houses gets the terracotta roof silhouette.
 const xs=data.ring.map(p=>p[0]),zs=data.ring.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),w=maxX-minX,d=maxZ-minZ;
 let area=0;for(let i=0;i<data.ring.length;i++){const a=data.ring[i],b=data.ring[(i+1)%data.ring.length];area+=a[0]*b[1]-b[0]*a[1];}area=Math.abs(area)/2;
 if(seed%7===0&&!data.holes?.length&&w>3&&d>3&&w<20&&d<20&&area/(w*d)>.94){
  const ridge=Math.min(w,d)*.22,cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
  const points=new Float32Array([minX-.12,height+.47,minZ-.12,maxX+.12,height+.47,minZ-.12,cx,height+.47+ridge,cz,minX-.12,height+.47,maxZ+.12,cx,height+.47+ridge,cz,maxX+.12,height+.47,maxZ+.12,minX-.12,height+.47,minZ-.12,cx,height+.47+ridge,cz,minX-.12,height+.47,maxZ+.12,maxX+.12,height+.47,minZ-.12,maxX+.12,height+.47,maxZ+.12,cx,height+.47+ridge,cz]);
  for(let i=0;i<points.length;i+=9)for(let axis=0;axis<3;axis++){const swap=points[i+3+axis];points[i+3+axis]=points[i+6+axis];points[i+6+axis]=swap;}
  const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.BufferAttribute(points,3));roof.computeVertexNormals();add(roof,'roof','#aa7258');
 }
 const initialGeometry=new Set<THREE.BufferGeometry>();root.traverse(o=>{if(o instanceof THREE.Mesh)initialGeometry.add(o.geometry);});
 applyDakarMaterials(root,materials);
 // applyDakarMaterials selects library materials. Give each editable object owned clones,
 // then merge its numerous trims/windows into at most one draw per material.
 root.updateMatrixWorld(true);const buckets=new Map<THREE.Material,THREE.BufferGeometry[]>(),oldGeometries=new Set<THREE.BufferGeometry>();
 root.traverse(o=>{if(o instanceof THREE.Mesh&&!Array.isArray(o.material)){const list=buckets.get(o.material)??[];const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);list.push(g);buckets.set(o.material,list);oldGeometries.add(o.geometry);}});
 root.clear();for(const [source,list] of buckets){const g=mergeGeometries(list);list.forEach(part=>part.dispose());if(!g)continue;const mesh=new THREE.Mesh(g,source.clone());mesh.castShadow=mesh.receiveShadow=true;g.computeBoundingBox();g.computeBoundingSphere();root.add(mesh);}oldGeometries.forEach(g=>g.dispose());initialGeometry.forEach(g=>{if(!oldGeometries.has(g))g.dispose();});owned.forEach(m=>m.dispose());
 root.userData.topoBuildingKey=data.key;root.userData.businessId=data.businessId;return root;
}
