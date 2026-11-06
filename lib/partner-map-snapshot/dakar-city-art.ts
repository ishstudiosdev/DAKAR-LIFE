import * as THREE from 'three';
import {createNeighborhoodProp,NEIGHBORHOOD_PROPS} from '../dakar-neighborhood-art';
import {createRiverAsset} from '../dakar-river-art';
import {createNeighborhoodSurfaces} from '../dakar-neighborhood-surfaces';
import {roadCurbs,ROAD_CURB} from '../road-curbs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CITY_LAYOUT, getActiveCityEditorDocument, cityEntrance, cityWalkable, distanceToRoadSegment, type CityBuilding, type Point } from '../dakar-city-layout';
import { StudyKit, bakeStudyGroup, disposeStudy, type V3 } from '../city-study-kit';
import { makeBuilding, windowFrame, hipRoof, rail, pot, bench, lamp, terraceTable, poster } from '../city-study-scene';
import type { StudyBuilding } from '../city-study-layout';
import { applyDakarMaterials, type DakarMaterialLibrary, type MaterialRole } from '../dakar-materials';
import { addWorld3DFoliage } from '../world-3d-foliage';
import { createEditorObject } from './dakar-editor-objects';
import type { FoliagePlacement, FoliageModel } from '../world-3d-foliage-layout';

const WOOD=new Set(['#936b48','#604b37','#b78a5b','#c8a778','#b17d56','#78553e','#b78a5b','#ac9a77','#bfae86']);
const METAL=new Set(['#34494a','#59665a','#414f4b','#325d64','#40544e','#5a6861']);
const GLASS=new Set(['#88aeb5','#89b4bd','#bdd4ce']);
class CityKit extends StudyKit {
  override mat(color:string,roughness=.78,metalness=0){
    const mat=super.mat(color,roughness,metalness);
    if(WOOD.has(color))mat.userData.materialRole='wood';
    else if(METAL.has(color))mat.userData.materialRole='metal';
    else if(GLASS.has(color)||roughness<.3)mat.userData.materialRole='glass';
    else if(['#62834d','#8ca45b','#725844','#658344','#81964d','#94a660','#587847','#73914d','#cf738b'].includes(color))mat.userData.materialRole='paint';
    return mat;
  }
}
function surface(k:StudyKit,g:THREE.Object3D,pos:V3,size:V3,color:string,role:MaterialRole,bevel=.02){const m=k.box(g,pos,size,color,bevel);m.userData.materialRole=role;return m;}
const BROWN='#897052',CREAM='#d9cfb9',DARK='#34413e';
function ribbon(k:StudyKit,g:THREE.Group,a:Point,b:Point,width:number,y:number,color:string,role:MaterialRole){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  const m=surface(k,g,[(a.x+b.x)/2,y,(a.z+b.z)/2],[width,.035,len+.03],color,role,0);m.rotation.y=Math.atan2(dx,dz);return m;
}
function roundSurface(k:StudyKit,g:THREE.Group,p:Point,r:number,y:number,color:string,role:MaterialRole){const m=k.cylinder(g,[p.x,y,p.z],r,r,.035,color,32);m.userData.materialRole=role;return m;}
function utilityPole(k:StudyKit,g:THREE.Group,x:number,z:number){
  surface(k,g,[x,3.8,z],[.18,7.6,.18],'#83654b','wood');
  for(const y of [6.4,7]){
    surface(k,g,[x,y,z],[2.2,.13,.14],'#83654b','wood');
    for(const side of [-1,1]){k.cylinder(g,[x+side*.84,y+.16,z],.06,.07,.22,'#87978f');}
  }
  surface(k,g,[x+.25,5.3,z],[.42,.85,.4],'#78837e','metal',.07);
}
function busStop(k:StudyKit,g:THREE.Group,x:number,z:number,yaw=0){
  const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=yaw;g.add(root);
  for(const side of [-1,1])surface(k,root,[side*2.35,1.55,0],[.07,2.7,.07],DARK,'metal');
  surface(k,root,[0,2.9,.05],[5.3,.13,1.9],'#696e65','metal',.06);
  surface(k,root,[0,1.65,-.6],[4.6,1.9,.045],'#9caaa1','glass',.01);
  for(let i=0;i<4;i++)surface(k,root,[-1.7+i*1.1,1.65,-.57],[.035,1.9,.045],DARK,'metal');
  bench(k,root,0,-.1);
  surface(k,root,[-2.9,1.6,.3],[.05,2.8,.05],DARK,'metal');
  k.label(root,'DAKAR · 221',[-2.9,2.95,.35],1.25,.65,{bg:'#4a6765',sub:'CAR RAPIDE'});
}
function streetArt(k:StudyKit,g:THREE.Group,x:number,z:number,yaw=0){
  const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=yaw;g.add(root);
  for(let i=0;i<4;i++)poster(k,root,(i-1.5)*1.12,0,0,['MBALAX','SABAR','LAMB','DAKAR ART'][i],['SOIRÉE LIVE · 221','DANSE & PERCUSSIONS','DIMANCHE · YOFF','ATELIERS OUVERTS'][i],['#865248','#496b62','#9b804e','#5f6b7b'][i]);
}
function storefrontType(b:CityBuilding):StudyBuilding['type']{
  if(b.home)return 'home';
  if(['fashion','design-studio'].includes(b.id))return 'fashion';
  if(['sandaga-market','fish-market','fishing-coop','delivery-hub'].includes(b.id))return 'market';
  if(b.id==='car'||b.id==='boat-workshop')return 'garage';
  if(b.id==='salon')return 'salon';
  if(['recording-studio','rooftop-radio','tech-campus','ocean-photo'].includes(b.id))return 'studio';
  if(['dance-school','grand-theatre','arene-yoff','coast-fitness'].includes(b.id))return 'dance';
  if(['record-shop','book-cafe','art-gallery','arcade','cinema','craft-house','furniture','tour-diallo','city-hall'].includes(b.id))return 'records';
  return 'cafe';
}
function buildShell(k:CityKit,district:THREE.Group,b:CityBuilding){
  if(b.outdoor)return;
  const root=new THREE.Group();root.name=b.name;root.position.set(b.x,0,b.z);root.rotation.y=b.facing*Math.PI/2;district.add(root);
  const fixed=new THREE.Group(),upper=new THREE.Group();root.add(fixed,upper);
  const w=b.facing%2?b.d:b.w,d=b.facing%2?b.w:b.d;
  const spec:StudyBuilding={id:b.id,name:b.name,owner:b.seller,activity:b.activity,block:b.home?'garden':'market',x:0,z:0,w,d,floors:Math.min(2,b.floors),facing:1,wall:b.wall,trim:b.trim,roof:b.floors>2?'terrace':b.roof,type:storefrontType(b)};
  makeBuilding(k,fixed,upper,spec,[],false);
  // Real facade articulation repeats in the vertical extension, not just a solid tall box.
  if(b.floors>2){
    for(let floor=2;floor<b.floors;floor++){
      const y=3.5+floor*3.2;
      surface(k,upper,[0,y-1.6,0],[w,3.2,d],b.wall,'plaster',.045);
      surface(k,upper,[0,y,0],[w+.24,.16,d+.24],CREAM,'stone');
      for(const side of [-1,1]){
        const face=new THREE.Group();face.rotation.y=side===1?0:Math.PI;face.position.z=side*d/2;upper.add(face);
        for(let i=0;i<Math.floor(w/2.7);i++)windowFrame(k,face,(i-(Math.floor(w/2.7)-1)/2)*2.7,y-1.65,.05,1.35,1.8,b.trim,false);
      }
    }
    const h=3.5+(b.floors-1)*3.2;
    surface(k,upper,[0,h+.14,0],[w+.5,.3,d+.5],CREAM,'stone');
    for(const side of [-1,1])surface(k,upper,[0,h+.6,side*d/2],[w,.8,.22],b.wall,'plaster');
  }
  // Ground-level side windows, garden gates and service detailing.
  if(b.home){
    for(const side of [-1,1]){
      const face=new THREE.Group();face.position.x=side*w/2;face.rotation.y=side*Math.PI/2;root.add(face);
      for(const x of [-d*.22,d*.22])windowFrame(k,face,x,1.85,.14,1.25,1.65,b.trim,false);
    }
    const porch=new THREE.Group();porch.position.z=d/2+.8;root.add(porch);
    for(const side of [-1,1]){surface(k,porch,[side*w*.36,1.7,0],[.18,3,.18],CREAM,'stone');}
    surface(k,porch,[0,3.2,0],[w*.82,.17,2.1],CREAM,'wood');
    rail(k,porch,-w*.28,.2,.85,w*.23,b.trim);rail(k,porch,w*.28,.2,.85,w*.23,b.trim);
    surface(k,porch,[0,.12,1],[1.7,.16,1],CREAM,'stone');
    surface(k,porch,[0,.05,1.5],[2,.08,.6],CREAM,'stone');
    // Photovoltaic panel is physical roof furniture, not a flat colored square.
    if(b.roof==='hip'){
      const panel=new THREE.Group();panel.position.set(w*.22,b.floors>1?7.9:4.6,-d*.2);panel.rotation.x=-.25;root.add(panel);
      surface(k,panel,[0,0,0],[2.6,.06,1.55],'#586569','metal');
      for(let ix=0;ix<6;ix++)for(let iz=0;iz<3;iz++)surface(k,panel,[-1.1+ix*.44,.041,-.5+iz*.5],[.41,.012,.46],'#526277','glass',0);
    }
  }
  if(['cafe','la-pointe','business-cafe','book-cafe','juice-bar','street-kitchen','dibiterie'].includes(b.id)){
    for(const side of [-1,1])terraceTable(k,root,side*w*.31,d/2+2.1,b.id==='la-pointe'||b.id==='cafe');
  }
  if(b.id==='grand-theatre'||b.id==='city-hall'){
    const facade=new THREE.Group();facade.position.z=d/2+.5;root.add(facade);
    for(let i=0;i<7;i++){
      const x=(i-3)*w*.12;
      const col=k.cylinder(facade,[x,2.25,0],.26,.29,4.1,CREAM,16);col.userData.materialRole='stone';
      surface(k,facade,[x,.3,0],[.72,.23,.72],CREAM,'stone');
      surface(k,facade,[x,4.38,0],[.72,.2,.72],CREAM,'stone');
    }
    surface(k,facade,[0,4.68,0],[w*.95,.4,1.2],b.trim,'plaster');
    k.label(facade,b.id==='grand-theatre'?'GRAND THÉÂTRE DE DAKAR':'MAISON DE LA VILLE',[0,4.68,.61],w*.83,.37,{bg:b.trim});
  }
  if(b.id==='cinema'){
    const marquee=surface(k,root,[0,3.6,d/2+1.1],[w*.8,.6,2.3],'#a38b63','metal',.1);
    for(let i=0;i<15;i++)k.ellipsoid(root,[-w*.35+i*w*.7/14,3.38,d/2+2.27],[.055,.055,.055],'#e0d2a4',8);
    k.label(root,'CINÉ DAKAR',[0,3.7,d/2+2.28],w*.64,.45,{bg:'#5d6254',sub:'LE CINÉMA DU QUARTIER'});marquee.name='cinema-marquee';
  }
  const acZ=-d/2-.19;
  surface(k,root,[w*.32,2.6,acZ],[.9,.48,.35],'#b7b4a5','metal');
  for(let i=0;i<6;i++)surface(k,root,[w*.32-.35+i*.14,2.6,acZ-.18],[.035,.34,.015],'#787d72','metal',0);
  if(b.id==='recording-studio'||b.id==='record-shop')streetArt(k,root,-w*.35,d/2+.23);
}

export type CityCar={root:THREE.Group;kind:'sedan'|'taxi'|'rapide';position:Point;yaw:number;length:number;width:number;traffic?:boolean};
// The user will supply replacement car references; the supplied car rapide remains.
export const CITY_PERSONAL_CARS_ENABLED=false;
export function createDakarCityArt(materials:DakarMaterialLibrary, options:{environmentOnly?:boolean}={}){
  const editableDocument=getActiveCityEditorDocument();
  const editableEnvironment=Boolean(editableDocument),neighborhood=createNeighborhoodSurfaces(editableDocument??{version:1,objects:[]},materials.failures);
  const kit=new CityKit(),root=new THREE.Group(),ground=new THREE.Group(),districts=new Map<string,THREE.Group>(),streetProps=new THREE.Group(),dynamic=new THREE.Group();
  root.name='Dakar Life · rebuilt original city';root.add(ground,streetProps,dynamic);
  ground.name='Textured roads, pavements and ground';streetProps.name='Street furniture, utility lines and plazas';
  for(const area of editableDocument?.areas??[{id:'base',minX:CITY_LAYOUT.land.minX,maxX:CITY_LAYOUT.land.maxX,minZ:CITY_LAYOUT.land.minZ,maxZ:CITY_LAYOUT.land.maxZ}]){if(area.id==='almadies-neighborhood')continue;const grassy='groundRole' in area&&area.groundRole==='grass',localGround=['yoff-residential-block','parcelles-residential-block','grand-dakar-residential-block','colobane-market-block'].includes(area.id),patch=surface(kit,ground,[(area.minX+area.maxX)/2,localGround?.025:grassy?.005:-.15,(area.minZ+area.maxZ)/2],[area.maxX-area.minX,localGround?.025:grassy?.02:.27,area.maxZ-area.minZ],'#c3baa6',grassy?'grass':'paving',0);patch.userData.neighborhoodSurface=grassy?'grass':'ground';patch.userData.neighborhoodAreaId=area.id;}
  // Ocean and coastline stay outside the land collider; tiled normals carry a restrained surface sheen.
  const isOriginalDakar=!editableDocument?.cityId||editableDocument.cityId==='dakar';
  let seaNormals:THREE.CanvasTexture|undefined;
  if(isOriginalDakar){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');
    if(ctx){const pixels=ctx.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;const wave=Math.sin(x*Math.PI*2/32+y*Math.PI*2/64)*5+Math.sin(x*Math.PI*2/16-y*Math.PI*2/32)*2;pixels.data[i]=128+wave;pixels.data[i+1]=128+Math.cos(y*Math.PI*2/32+x*Math.PI*2/64)*6;pixels.data[i+2]=255;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);seaNormals=new THREE.CanvasTexture(canvas);seaNormals.wrapS=seaNormals.wrapT=THREE.RepeatWrapping;seaNormals.repeat.set(90,90);}
  }
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshStandardMaterial({color:isOriginalDakar?'#477e88':'#527f83',roughness:.32,metalness:.18,normalMap:seaNormals,normalScale:new THREE.Vector2(.5,.5)}));sea.rotation.x=-Math.PI/2;sea.position.set(-230,-.28,0);sea.receiveShadow=true;root.add(sea);
  surface(kit,ground,[-98,-.04,0],[12,.06,144],'#cabf9b','stone',0);
  const yoffCoast=isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='yoff-house-1');
  let yoffFoam:THREE.Mesh|undefined;
  if(yoffCoast){
    // A walkable sandy strip lies inside the map edge; water remains beyond the land collider.
    surface(kit,ground,[-106,.025,-42],[4,.04,42],'#d7bc8d','stone',0);
    const shallows=new THREE.Mesh(new THREE.PlaneGeometry(11,48),new THREE.MeshBasicMaterial({color:'#6caeb0',transparent:true,opacity:.38,depthWrite:false}));
    shallows.rotation.x=-Math.PI/2;shallows.position.set(-151,-.255,-42);root.add(shallows);
    yoffFoam=new THREE.Mesh(new THREE.PlaneGeometry(.65,42),new THREE.MeshBasicMaterial({color:'#e2eee1',transparent:true,opacity:.42,depthWrite:false}));
    yoffFoam.rotation.x=-Math.PI/2;yoffFoam.position.set(-146.35,-.24,-42);root.add(yoffFoam);
    // The poles and overhead lines are placed outside the vehicle lane.
    for(const x of [-102,-71,-40])utilityPole(kit,streetProps,x,-37);
    const wireMaterial=new THREE.LineBasicMaterial({color:'#5b5045'});
    for(const y of [6.55,7.1]){const points=[new THREE.Vector3(-102,y,-37),new THREE.Vector3(-86,y-.32,-37),new THREE.Vector3(-71,y,-37),new THREE.Vector3(-55,y-.3,-37),new THREE.Vector3(-40,y,-37)];streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),wireMaterial));}
    for(let i=0;i<22;i++){const x=-101+(i*19%62),z=-43.3+(i*7%5)*.65;const dust=kit.ellipsoid(streetProps,[x,.135,z],[.5+(i%3)*.32,.012,.28+(i%4)*.13],i%2?'#bead8c':'#caba96',8);dust.castShadow=false;}
    for(let i=0;i<6;i++)surface(kit,streetProps,[-101+i*10,.15,-38.7+(i%2)*.3],[.18,.015,.1],i%2?'#d4c9ae':'#88765e','paint',0);
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='parcelles-house-1')){
    for(const x of [-29,3,29])utilityPole(kit,streetProps,x,-36.6);
    const wire=new THREE.LineBasicMaterial({color:'#63584b'});
    for(const y of [6.6,7.1])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-29,y,-36.6),new THREE.Vector3(-13,y-.3,-36.6),new THREE.Vector3(3,y,-36.6),new THREE.Vector3(16,y-.25,-36.6),new THREE.Vector3(29,y,-36.6)]),wire));
    // Small piles stay away from the driving lane and house entrances.
    for(const [x,z] of [[-29,-25],[9,-23],[29,-60],[-29,-60]])for(let i=0;i<5;i++){const brick=surface(kit,streetProps,[x+(i%3)*.28,.1,z+Math.floor(i/3)*.24],[.28,.2,.19],i%2?'#a79a86':'#c1ad90','stone',.01);brick.rotation.y=i*.33;}
    for(let i=0;i<8;i++)surface(kit,streetProps,[-28+i*7,.06,-24+(i%3)*.2],[.18,.02,.12],i%2?'#8f8879':'#ded3bd','stone',0);
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='grand-dakar-house-1')){
    for(const x of [42,72,102])utilityPole(kit,streetProps,x,-36);
    const material=new THREE.LineBasicMaterial({color:'#63584b'});
    for(const y of [6.55,7.05])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42,y,-36),new THREE.Vector3(57,y-.3,-36),new THREE.Vector3(72,y,-36),new THREE.Vector3(87,y-.3,-36),new THREE.Vector3(102,y,-36)]),material));
    // A small covered market table adds neighborhood activity without blocking the lane.
    for(const x of [97,101])surface(kit,streetProps,[x,1.2,-25],[.1,2.4,.1],'#7c6652','wood');
    surface(kit,streetProps,[99,2.45,-25],[4.5,.12,2.1],'#ae704d','fabric');
    surface(kit,streetProps,[99,.85,-25],[3.5,.12,1.3],'#96734e','wood');
    for(let i=0;i<5;i++)kit.ellipsoid(streetProps,[97.7+i*.6,1.02,-25],[.2,.18,.2],i%2?'#d69a4b':'#678b4e',8);
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='colobane-market')){
    for(const x of [42,103])utilityPole(kit,streetProps,x,3);
    const wire=new THREE.LineBasicMaterial({color:'#5d5146'});
    for(const y of [6.5,7])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42,y,3),new THREE.Vector3(72,y-.45,3),new THREE.Vector3(103,y,3)]),wire));
    for(let i=0;i<24;i++){const x=42+(i*17%60),z=11.8+(i*11%5)*.55;const patch=kit.ellipsoid(streetProps,[x,.055,z],[.25+(i%3)*.2,.01,.15+(i%4)*.08],i%2?'#9e8a6e':'#c6b599',8);patch.castShadow=false;}
    for(let i=0;i<8;i++)surface(kit,streetProps,[44+i*8,.06,24],[.28,.025,.18],i%2?'#c6b8a1':'#817565','stone',0);
  }
  for(const r of CITY_LAYOUT.roads){
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i];ribbon(kit,ground,a,b,r.width+2*(r.sidewalkWidth??2.2),.08,'#c9c5b5','paving');
      for(const p of [a,b])roundSurface(kit,ground,p,(r.width+2*(r.sidewalkWidth??2.2))/2,.08,'#c9c5b5','paving');
    }
  }
  // Asphalt sits above all sidewalk ribbons, so connected junctions have no seams or overlaps.
  for(const r of CITY_LAYOUT.roads)for(let i=1;i<r.points.length;i++){
    const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    ribbon(kit,ground,a,b,r.width,.114,'#d7d9d2','asphalt');
    for(const p of [a,b])roundSurface(kit,ground,p,r.width/2,.114,'#d7d9d2','asphalt');
    if(len>7&&r.id!=='independence-ring'&&r.id!=='parcelles-sand-lane'&&r.id!=='grand-dakar-lane'&&r.id!=='almadies-parking-lane')for(let distance=3;distance<len-3;distance+=5.5){
      const x=a.x+dx*distance/len,z=a.z+dz*distance/len;
      const mark=surface(kit,streetProps,[x,.14,z],[.1,.012,2.4],'#d2cdb5','paint',0);mark.rotation.y=Math.atan2(dx,dz);
    }
  }
  for(const c of roadCurbs(CITY_LAYOUT.roads.filter(r=>r.id!=='parcelles-sand-lane'))){
    const curb=surface(kit,streetProps,[c.x,ROAD_CURB.lift,c.z],[ROAD_CURB.width,ROAD_CURB.height,c.length],ROAD_CURB.color,'stone',ROAD_CURB.bevel);curb.rotation.y=c.yaw;
  }
  for(const p of CITY_LAYOUT.plazas){
    if(p.kind==='beach'){surface(kit,ground,[p.x,.04,p.z],[p.w,.05,p.d],'#c7b68f','stone',0);continue;}
    if(p.radius)roundSurface(kit,ground,{x:p.x,z:p.z},p.radius,.19,'#c7c1ae','paving');
    else surface(kit,ground,[p.x,.19,p.z],[p.w,.06,p.d],p.kind==='park'?'#acb193':'#d3c8ad',p.kind==='park'?'grass':'paving',.2);
    if(p.statue&&!editableEnvironment){
      const plinth=kit.cylinder(streetProps,[p.x,.74,p.z],2.05,2.2,1.16,'#bbb6a6',48);plinth.userData.materialRole='stone';
      kit.cylinder(streetProps,[p.x,1.36,p.z],1.9,2.05,.16,'#c9c3b1',48).userData.materialRole='stone';
      kPlaque(kit,streetProps,p.x,p.z);
    }
    if(!editableEnvironment&&(p.kind==='park'||p.kind==='courtyard')){
      for(const side of [-1,1])bench(kit,streetProps,p.x+side*p.w*.31,p.z,side>0?Math.PI/2:-Math.PI/2);
      for(const x of [-p.w*.35,p.w*.35])for(const z of [-p.d*.35,p.d*.35])pot(kit,streetProps,p.x+x,p.z+z,1.4,.2,true);
    }
  }
  for(const b of options.environmentOnly||getActiveCityEditorDocument()?[]:CITY_LAYOUT.buildings){let group=districts.get(b.district);if(!group){group=new THREE.Group();group.name=b.district;districts.set(b.district,group);root.add(group);}buildShell(kit,group,b);}
  const foliage:FoliagePlacement[]=[];
  if(!editableEnvironment){
  // The coastline promenade: an actual seawall, rail, benches and palms.
  surface(kit,streetProps,[-102,.45,0],[.55,1,144],'#a9a99a','stone');
  for(let z=-64;z<69;z+=8){
    const rg=new THREE.Group();rg.position.set(-101.6,0,z);rg.rotation.y=Math.PI/2;streetProps.add(rg);rail(kit,rg,0,.4,0,7.8,'#596e6a');
    if(z%16===0)bench(kit,streetProps,-97.5,z,Math.PI/2);
  }
  const tree=(model:FoliageModel,x:number,z:number,height:number)=>{foliage.push({model,x,y:z,height,rotation:(Math.sin(x*37+z*17)*.5+.5)*Math.PI*2,elevation:.18});};
  for(let z=-60;z<=60;z+=12)tree('PalmTree_2',-94,z,6.3+(z%3)*.2);
  for(const r of CITY_LAYOUT.roads)for(let i=1;i<r.points.length;i++){
    const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let t=7;t<len-4;t+=15)for(const side of [-1,1]){
      const x=a.x+dx*t/len+nx*(r.width/2+1.55)*side,z=a.z+dz*t/len+nz*(r.width/2+1.55)*side;
      if(!cityWalkable({x,z},1.0)||CITY_LAYOUT.buildings.some(q=>Math.hypot(cityEntrance(q).x-x,cityEntrance(q).z-z)<2))continue;
      if(t%30<15)tree(r.id.includes('corniche')?'PalmTree_1':'NormalTree_3',x,z,r.kind==='arterial'?5.8:4.7);
      else lamp(kit,streetProps,x,z);
    }
  }
  for(const b of CITY_LAYOUT.buildings){
    const forward=new THREE.Vector2(Math.sin(b.facing*Math.PI/2),Math.cos(b.facing*Math.PI/2)),right=new THREE.Vector2(forward.y,-forward.x);
    const frontage=b.facing%2?b.d:b.w,depth=b.facing%2?b.w:b.d;
    for(const side of [-1,1]){
      const x=b.x+right.x*frontage*.34*side+forward.x*(depth/2+.5),z=b.z+right.y*frontage*.34*side+forward.y*(depth/2+.5);
      if(cityWalkable({x,z},.3))tree('Bush_Flowers',x,z,.6);
    }
    if(b.home){
      for(let n=0;n<5;n++){
        const x=b.x+right.x*(n-2)*frontage*.17-forward.x*(depth/2+.8),z=b.z+right.y*(n-2)*frontage*.17-forward.y*(depth/2+.8);
        if(cityWalkable({x,z},.35))tree(n%3?'Bush':'Plant_1',x,z,n%3?1:1.3);
      }
    }
  }
  for(const p of CITY_LAYOUT.plazas.filter(p=>p.kind==='park'||p.kind==='courtyard'))for(const side of [-1,1]){
    tree('NormalTree_5',p.x+side*p.w*.3,p.z-p.d*.28,5.5);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;tree('Bush_Flowers',p.x+Math.cos(a)*p.w*.35,p.z+Math.sin(a)*p.d*.35,.7);}
  }
  // Cables, insulators and street infrastructure at a human-scaled frequency.
  for(const z of [-50,-17,54]){
    for(const x of [-32,0,32,64,96])if(cityWalkable({x:x+4,z:z+6},.3))utilityPole(kit,streetProps,x+4,z+6);
    for(const x of [-32,0,32,64])for(const offset of [-.7,.7])kit.tube(streetProps,[[x+4+offset,7,z+6],[x+20+offset,6.4,z+6],[x+36+offset,7,z+6]],.014,'#41483f',12);
  }
  busStop(kit,streetProps,-38,-51,0);busStop(kit,streetProps,69,58,Math.PI);
  for(const [x,z]of[[-67,12.75],[17.5,-53.5],[70,13.2]]){
    streetArt(kit,streetProps,x,z);const drum=kit.cylinder(streetProps,[x+3,.63,z],.29,.29,.9,'#65706a',16);drum.userData.materialRole='metal';
    surface(kit,streetProps,[x+3,1.13,z],[.68,.06,.68],'#3e4e47','metal');
  }
  // Zebra crossings and manholes, authored independently from asphalt granularity.
  for(const [x,z,yaw]of[[-33,-17,0],[33,-17,0],[-33,21,0],[33,21,0],[-61,54,Math.PI/2],[65,-50,Math.PI/2]]){
    const crossing=new THREE.Group();crossing.position.set(x,0,z);crossing.rotation.y=yaw;streetProps.add(crossing);
    for(let i=-3;i<=3;i++)surface(kit,crossing,[i*.85,.146,0],[.46,.014,2.4],'#d0ccbc','paint',0);
  }
  for(const [x,z]of[[-20,-17],[20,21],[-61,54],[65,-50]]){kit.cylinder(streetProps,[x,.145,z],.37,.37,.018,'#555c53',24).userData.materialRole='metal';for(let n=-2;n<=2;n++)surface(kit,streetProps,[x+n*.1,.159,z],[.035,.008,.45],'#343e39','metal',0);}
  }
  applyDakarMaterials(ground,materials,'paving');neighborhood.apply(ground);applyDakarMaterials(streetProps,materials,'paint');bakeStudyGroup(ground,32,true);bakeStudyGroup(streetProps,24,true);
  for(const group of districts.values()){applyDakarMaterials(group,materials,'plaster');bakeStudyGroup(group,24,true);}
  const plants=addWorld3DFoliage(root as unknown as THREE.Scene,foliage,0,0,{cellSize:24,url:'/models/foliage/outdoor-browser.glb',castShadows:true,naturalColors:true});
  let disposed=false;const carTemplates=new Map<string,THREE.Group>(),cars:CityCar[]=[];
  const carUrls:Partial<Record<CityCar['kind'],string>>={rapide:'/models/city-study/vehicles/dakar-car-rapide.glb',...(CITY_PERSONAL_CARS_ENABLED?{sedan:'/models/city-study/vehicles/teranga-sedan.glb',taxi:'/models/city-study/vehicles/dakar-taxi.glb'}:{})};
  const carsReady=Promise.all(Object.entries(carUrls).map(async([kind,url])=>{
    const asset=await new GLTFLoader().loadAsync(url);if(disposed){disposeStudy(asset.scene);return;}carTemplates.set(kind,asset.scene);
    asset.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  }));
  const monumentReady=options.environmentOnly||getActiveCityEditorDocument()?Promise.resolve():new GLTFLoader().loadAsync('/models/dakar-city/monument.glb').then(asset=>{
    if(disposed){disposeStudy(asset.scene);return;}
    const model=asset.scene;model.position.set(0,1.45,21);model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});dynamic.add(model);
  });
  const addCar=(kind:CityCar['kind'],p:Point,yaw:number,traffic=false)=>{
    const template=carTemplates.get(kind);if(!template)throw new Error('Vehicle not ready: '+kind);
    const group=template.clone(true);group.position.set(p.x,.15,p.z);group.rotation.y=yaw;dynamic.add(group);
    const car:CityCar={root:group,kind,position:{...p},yaw,length:kind==='rapide'?5.7:4.5,width:kind==='rapide'?2.5:2.22,traffic};cars.push(car);return car;
  };
  const editedGroup=new THREE.Group();dynamic.add(editedGroup);
  const hillsReady=options.environmentOnly||!editableDocument?.objects.some(o=>o.sourceId==='prop:renaissance-park'&&!o.hidden)?Promise.resolve():new GLTFLoader().loadAsync('/models/dakar-city/mamelles-hill.glb').then(asset=>{
    if(disposed){disposeStudy(asset.scene);return;}
    const original=asset.scene,copy=original.clone(true);
    for(const [model,x,rotation] of [[original,-98,.3],[copy,98,2.5]] as const){
      const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      const scale=Math.min(14/size.x,5/size.y,12/size.z);model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
      const group=new THREE.Group();group.position.set(x,0,-103);group.rotation.y=rotation;group.add(model);dynamic.add(group);
      model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.userData.preventStaticBake=true;}});
    }
  });
  const editedReady=options.environmentOnly?Promise.resolve():Promise.all((getActiveCityEditorDocument()?.objects??[]).filter(o=>!o.hidden).map(async item=>{const object=await createEditorObject(item,materials);if(disposed){disposeStudy(object);return;}editedGroup.add(object);})).then(()=>{if(!disposed)bakeStudyGroup(editedGroup,24,true);});
  const ready=Promise.all([materials.ready,neighborhood.ready,plants.ready,carsReady,monumentReady,editedReady,hillsReady]).then(()=>undefined);void ready.catch(()=>{});
  let coastTime=0;
  return {root,cars,ready,addCar,foliageCount:foliage.length,districts,
    updateWater(dt:number){if(seaNormals){seaNormals.offset.x=(seaNormals.offset.x+dt*.004)%1;seaNormals.offset.y=(seaNormals.offset.y+dt*.002)%1;}if(yoffFoam){coastTime+=dt;yoffFoam.position.x=-146.35+Math.sin(coastTime*.7)*.22;(yoffFoam.material as THREE.MeshBasicMaterial).opacity=.3+.13*(.5+.5*Math.sin(coastTime*.7));}},
    setOverview(on:boolean){for(const g of districts.values())g.visible=true;root.userData.overview=on;},
    dispose(){disposed=true;neighborhood.dispose();plants.dispose();disposeStudy(root);seaNormals?.dispose();carTemplates.forEach(c=>disposeStudy(c));kit.dispose();root.removeFromParent();}};
}
function kPlaque(k:StudyKit,g:THREE.Group,x:number,z:number){k.label(g,'TERANGA',[x,.8,z+2.12],1.1,.42,{bg:'#514a39',sub:'DAKAR · SÉNÉGAL'});}

/** Individually batched shells for developer authoring, with the same runtime materials. */
export function createEditorBuilding(b:CityBuilding,materials:DakarMaterialLibrary,style?:"suburban"|"downtown",yoff=false){
  const kit=new CityKit(),root=new THREE.Group();
  if(yoff){
    const w=b.w,d=b.d,wall=b.wall,trim='#d5c6ae',iron='#665f53',floors=['#dcc9a8','#e3d2b7'].includes(wall)?2:3,height=floors*3;
    // A simple residential facade: flat roof, shaded openings and a recessed balcony.
    surface(kit,root,[0,height/2,0],[w,height,d],wall,'plaster',.02);
    for(let i=1;i<=floors;i++)surface(kit,root,[0,i*3+.05,0],[w+.15,.14,d+.15],trim,'stone',0);
    for(const side of [-1,1])surface(kit,root,[side*(w/2-.15),height+.45,0],[.22,.75,d],wall,'plaster',0);
    surface(kit,root,[0,height+.45,-d/2+.12],[w,.75,.22],wall,'plaster',0);
    surface(kit,root,[-w*.27,1.3,d/2+.04],[1.45,2.6,.08],'#66584a','wood',0);
    for(let floor=0;floor<floors;floor++)for(const x of [-w*.3,0,w*.3]){
      if(floor===0&&x<0)continue;
      windowFrame(kit,root,x,1.75+floor*3,d/2+.06,1.25,1.55,'#827c70',false);
    }
    surface(kit,root,[w*.14,3.1,d/2+.65],[w*.64,.18,1.35],trim,'stone',0);
    for(const x of [-w*.17,w*.45])surface(kit,root,[x,3.65,d/2+1.27],[.08,1.05,.08],iron,'metal',0);
    surface(kit,root,[w*.14,4.15,d/2+1.27],[w*.64,.08,.08],iron,'metal',0);
    for(let i=0;i<8;i++)surface(kit,root,[-w*.14+i*w*.08,3.65,d/2+1.27],[.035,.95,.035],iron,'metal',0);
  }else buildShell(kit,root,{...b,x:0,z:0,facing:0,w:b.facing%2?b.d:b.w,d:b.facing%2?b.w:b.d});
  if(!root.children.length){const marker=kit.box(root,[0,.15,0],[b.w,.2,b.d],b.wall);marker.name=b.name;}
  applyDakarMaterials(root,materials,'plaster');
  if(style)root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const convert=(m:THREE.Material)=>{const role=m.userData.materialRole;if(role==='plaster')return materials.neighborhoodMaterial(role,b.wall);if(role==='fabric'){const hex=m.name.match(/#([0-9a-f]{6})$/i)?.[1],c=new THREE.Color(hex?'#'+hex:'#ffffff'),hsl={h:0,s:0,l:0};c.getHSL(hsl);return materials.neighborhoodMaterial(role,hsl.l>.65?'#fff0d6':style==='suburban'?'#418d86':b.wall);}return m;};o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);});
  bakeStudyGroup(root,Infinity,false);
  return root;
}

/** Local-origin street furniture, identical to the original city prop kit. */
export function createEditorStreetProp(sourceId:string,materials:DakarMaterialLibrary){
  if(NEIGHBORHOOD_PROPS.includes(sourceId.slice(5)))return createNeighborhoodProp(sourceId.slice(5),materials);
  if(sourceId==='prop:river-channel'||sourceId==='prop:river-bridge')return createRiverAsset(sourceId);
  const kit=new CityKit(),root=new THREE.Group();
  switch(sourceId){
    case 'prop:bench':bench(kit,root,0,0);break;
    case 'prop:lamp':lamp(kit,root,0,0);break;
    case 'prop:planter':pot(kit,root,0,0,1,.2,true);break;
    case 'prop:pole':utilityPole(kit,root,0,0);break;
    case 'prop:bus-stop':busStop(kit,root,0,0);break;
    case 'prop:street-art':streetArt(kit,root,0,0);break;
    case 'prop:rail':rail(kit,root,0,.4,0,7.8,'#596e6a');break;
    case 'prop:bin':kit.cylinder(root,[0,.63,0],.29,.29,.9,'#65706a',16).userData.materialRole='metal';surface(kit,root,[0,1.13,0],[.68,.06,.68],'#3e4e47','metal');break;
    case 'prop:crossing':for(let i=-3;i<=3;i++)surface(kit,root,[i*.85,.146,0],[.46,.014,2.4],'#d0ccbc','paint',0);break;
    case 'prop:manhole':kit.cylinder(root,[0,.145,0],.37,.37,.018,'#555c53',24).userData.materialRole='metal';for(let n=-2;n<=2;n++)surface(kit,root,[n*.1,.159,0],[.035,.008,.45],'#343e39','metal',0);break;
    case 'prop:seawall':surface(kit,root,[0,.45,0],[.55,1,144],'#a9a99a','stone');break;
    case 'prop:cable':kit.tube(root,[[0,7,0],[16,6.4,0],[32,7,0]],.014,'#41483f',12);break;
    case 'prop:plinth':kit.cylinder(root,[0,.74,0],2.05,2.2,1.16,'#bbb6a6',48).userData.materialRole='stone';kit.cylinder(root,[0,1.36,0],1.9,2.05,.16,'#c9c3b1',48).userData.materialRole='stone';kPlaque(kit,root,0,0);break;
    default:throw Error('Unknown street asset: '+sourceId);
  }
  applyDakarMaterials(root,materials,'paint');bakeStudyGroup(root,Infinity,false);return root;
}

/** Materialized partner scene details, isolated from the other maps. */
export function createPartnerNeighborhoodEnvironment(document:import("../dakar-editor-data").EditorDocument,materials:DakarMaterialLibrary){
const kit=new CityKit(),root=new THREE.Group(),ground=root,streetProps=root,editableDocument=document,isOriginalDakar=true;
  const yoffCoast=isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='yoff-house-1');
  let yoffFoam:THREE.Mesh|undefined;
  if(yoffCoast){
    // A walkable sandy strip lies inside the map edge; water remains beyond the land collider.
    surface(kit,ground,[-106,.025,-42],[4,.04,42],'#d7bc8d','stone',0);
    const shallows=new THREE.Mesh(new THREE.PlaneGeometry(11,48),new THREE.MeshBasicMaterial({color:'#6caeb0',transparent:true,opacity:.38,depthWrite:false}));
    shallows.rotation.x=-Math.PI/2;shallows.position.set(-151,-.255,-42);root.add(shallows);
    yoffFoam=new THREE.Mesh(new THREE.PlaneGeometry(.65,42),new THREE.MeshBasicMaterial({color:'#e2eee1',transparent:true,opacity:.42,depthWrite:false}));
    yoffFoam.rotation.x=-Math.PI/2;yoffFoam.position.set(-146.35,-.24,-42);root.add(yoffFoam);
    // The poles and overhead lines are placed outside the vehicle lane.
    for(const x of [-102,-71,-40])utilityPole(kit,streetProps,x,-37);
    const wireMaterial=new THREE.LineBasicMaterial({color:'#5b5045'});
    for(const y of [6.55,7.1]){const points=[new THREE.Vector3(-102,y,-37),new THREE.Vector3(-86,y-.32,-37),new THREE.Vector3(-71,y,-37),new THREE.Vector3(-55,y-.3,-37),new THREE.Vector3(-40,y,-37)];streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),wireMaterial));}
    for(let i=0;i<22;i++){const x=-101+(i*19%62),z=-43.3+(i*7%5)*.65;const dust=kit.ellipsoid(streetProps,[x,.135,z],[.5+(i%3)*.32,.012,.28+(i%4)*.13],i%2?'#bead8c':'#caba96',8);dust.castShadow=false;}
    for(let i=0;i<6;i++)surface(kit,streetProps,[-101+i*10,.15,-38.7+(i%2)*.3],[.18,.015,.1],i%2?'#d4c9ae':'#88765e','paint',0);
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='parcelles-house-1')){
    for(const x of [-29,3,29])utilityPole(kit,streetProps,x,-36.6);
    const wire=new THREE.LineBasicMaterial({color:'#63584b'});
    for(const y of [6.6,7.1])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-29,y,-36.6),new THREE.Vector3(-13,y-.3,-36.6),new THREE.Vector3(3,y,-36.6),new THREE.Vector3(16,y-.25,-36.6),new THREE.Vector3(29,y,-36.6)]),wire));
    // Small piles stay away from the driving lane and house entrances.
    for(const [x,z] of [[-29,-25],[9,-23],[29,-60],[-29,-60]])for(let i=0;i<5;i++){const brick=surface(kit,streetProps,[x+(i%3)*.28,.1,z+Math.floor(i/3)*.24],[.28,.2,.19],i%2?'#a79a86':'#c1ad90','stone',.01);brick.rotation.y=i*.33;}
    for(let i=0;i<8;i++)surface(kit,streetProps,[-28+i*7,.06,-24+(i%3)*.2],[.18,.02,.12],i%2?'#8f8879':'#ded3bd','stone',0);
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='grand-dakar-house-1')){
    for(const x of [42,72,102])utilityPole(kit,streetProps,x,-36);
    const material=new THREE.LineBasicMaterial({color:'#63584b'});
    for(const y of [6.55,7.05])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42,y,-36),new THREE.Vector3(57,y-.3,-36),new THREE.Vector3(72,y,-36),new THREE.Vector3(87,y-.3,-36),new THREE.Vector3(102,y,-36)]),material));
    // A small covered market table adds neighborhood activity without blocking the lane.
    for(const x of [97,101])surface(kit,streetProps,[x,1.2,-25],[.1,2.4,.1],'#7c6652','wood');
    surface(kit,streetProps,[99,2.45,-25],[4.5,.12,2.1],'#ae704d','fabric');
    surface(kit,streetProps,[99,.85,-25],[3.5,.12,1.3],'#96734e','wood');
    for(let i=0;i<5;i++)kit.ellipsoid(streetProps,[97.7+i*.6,1.02,-25],[.2,.18,.2],i%2?'#d69a4b':'#678b4e',8);
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='colobane-market')){
    for(const x of [42,103])utilityPole(kit,streetProps,x,3);
    const wire=new THREE.LineBasicMaterial({color:'#5d5146'});
    for(const y of [6.5,7])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42,y,3),new THREE.Vector3(72,y-.45,3),new THREE.Vector3(103,y,3)]),wire));
    for(let i=0;i<24;i++){const x=42+(i*17%60),z=11.8+(i*11%5)*.55;const patch=kit.ellipsoid(streetProps,[x,.055,z],[.25+(i%3)*.2,.01,.15+(i%4)*.08],i%2?'#9e8a6e':'#c6b599',8);patch.castShadow=false;}
    for(let i=0;i<8;i++)surface(kit,streetProps,[44+i*8,.06,24],[.28,.025,.18],i%2?'#c6b8a1':'#817565','stone',0);
  }

applyDakarMaterials(root,materials,"paving");return root;
}
