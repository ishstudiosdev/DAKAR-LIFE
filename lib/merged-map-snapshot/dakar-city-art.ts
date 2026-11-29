import * as THREE from 'three';
import {createNeighborhoodProp,NEIGHBORHOOD_PROPS} from '../dakar-neighborhood-art';
import {createRiverAsset} from '../dakar-river-art';
import {createNeighborhoodSurfaces} from '../dakar-neighborhood-surfaces';
import {roadCurbs,ROAD_CURB} from '../road-curbs';
import { loadGLTF } from './gltf-browser-loader';
import { CITY_LAYOUT, getActiveCityEditorDocument, cityEntrance, cityWalkable, distanceToRoadSegment, type CityBuilding, type Point } from '../dakar-city-layout';
import { StudyKit, bakeStudyGroup, disposeStudy, type V3 } from '../city-study-kit';
import { makeBuilding, windowFrame, hipRoof, rail, pot, bench, lamp, terraceTable, poster } from '../city-study-scene';
import type { StudyBuilding } from '../city-study-layout';
import { applyDakarMaterials, type DakarMaterialLibrary, type MaterialRole } from '../dakar-materials';
import { addWorld3DFoliage } from '../world-3d-foliage';
import { createEditorObject, prefetchEditorGlbs, runEditorBatch } from './dakar-editor-objects';
import type {EditorArea} from '../dakar-editor-data';
import { createStylizedDakarWater } from './dakar-stylized-water';
import { YOFF_SHORE, yoffShoreHeight, dakarCoastEdge, dakarCoastHeight } from './dakar-yoff-shore';
import { createYoffSurf } from './dakar-yoff-surf';
import {VILLAGE_BOUNDARY,VILLAGE_SHORE} from './dakar-village';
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
  const isOriginalDakar=!editableDocument?.cityId||editableDocument.cityId==='dakar';
  const landAreas:EditorArea[]=editableDocument?.areas??[{id:'base',name:'Original Dakar',kind:'city',...CITY_LAYOUT.land}];
  const skipGroundArea=(area:EditorArea)=>area.id==='almadies-neighborhood'||area.id==='dakar-fishing-village'||(area.id.startsWith('dakar-west-coast-')&&editableDocument?.cityId==='dakar')||(area.id==='yoff-fishing-beach'&&isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='yoff-house-1'));
  for(const area of landAreas){
    if(skipGroundArea(area))continue;
    const grassy=area.groundRole==='grass',localGround=['yoff-residential-block','parcelles-residential-block','grand-dakar-residential-block','colobane-market-block'].includes(area.id);
    let patch:THREE.Mesh;
    if(area.points){const geometry=new THREE.ShapeGeometry(new THREE.Shape(area.points.map(p=>new THREE.Vector2(p.x,-p.z))));geometry.rotateX(-Math.PI/2);patch=kit.mesh(ground,geometry,[0,localGround?.025:grassy?.015:-.015,0],'#c3baa6');patch.castShadow=false;patch.userData.materialRole=grassy?'grass':'paving';}
    else patch=surface(kit,ground,[(area.minX+area.maxX)/2,localGround?.025:grassy?.005:-.15,(area.minZ+area.maxZ)/2],[area.maxX-area.minX,localGround?.025:grassy?.02:.27,area.maxZ-area.minZ],'#c3baa6',grassy?'grass':'paving',0);
    patch.userData.neighborhoodSurface=grassy?'grass':'ground';patch.userData.neighborhoodAreaId=area.id;
  }
  if(editableDocument?.cityId==='dakar'&&editableDocument.areas?.some(a=>a.id==='dakar-fishing-village')){const shape=new THREE.Shape();VILLAGE_BOUNDARY.forEach((p,i)=>i===0?shape.moveTo(p.x,-p.z):shape.lineTo(p.x,-p.z));shape.closePath();const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color:'#dfc59a',roughness:1,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.y=.01;mesh.receiveShadow=true;ground.add(mesh);}
  const stylizedWater=isOriginalDakar?createStylizedDakarWater():undefined;
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000,isOriginalDakar?160:1,isOriginalDakar?160:1),stylizedWater?.material??new THREE.MeshStandardMaterial({color:'#527f83',roughness:.32,metalness:.18}));sea.name='DakarOcean';sea.rotation.x=-Math.PI/2;sea.position.set(-230,isOriginalDakar?-.23:-.28,0);sea.receiveShadow=true;root.add(sea);
  if(!landAreas.some(area=>area.points))surface(kit,ground,[-98,-.04,0],[12,.06,144],'#cabf9b','stone',0);
  const yoffCoast=isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='yoff-house-1');
  const coastSurfs:ReturnType<typeof createYoffSurf>[]= [];
  let beachTexture:THREE.Texture|undefined;
  let beachTextureReady:Promise<void>=Promise.resolve();
  if(yoffCoast){
    // Rebuild the authored shoreline as a connected surface with the same height
    // function used by the player controller. Props remain on level ground.
    const {minX,maxX,minZ,maxZ}=YOFF_SHORE, beachGeo=new THREE.PlaneGeometry(maxX-minX,maxZ-minZ,96,72);
    beachGeo.rotateX(-Math.PI/2);const points=beachGeo.getAttribute('position'),sandColors=new Float32Array(points.count*3);
    for(let i=0;i<points.count;i++){const x=points.getX(i)+(minX+maxX)/2,z=points.getZ(i)+(minZ+maxZ)/2,h=yoffShoreHeight(x,z),wet=THREE.MathUtils.smoothstep(-h,.12,.5);points.setY(i,.02+h);sandColors.set([1-.13*wet,1-.17*wet,1-.21*wet],i*3);}beachGeo.setAttribute('color',new THREE.BufferAttribute(sandColors,3));beachGeo.computeVertexNormals();
    const sandCanvas=document.createElement('canvas');sandCanvas.width=sandCanvas.height=256;const sandCtx=sandCanvas.getContext('2d');
    if(sandCtx){sandCtx.fillStyle='#e5c99d';sandCtx.fillRect(0,0,256,256);for(let i=0;i<5000;i++){const x=(i*73)%256,y=(i*149+Math.floor(i/256)*31)%256;sandCtx.fillStyle=i%3?'rgba(123,83,45,.055)':'rgba(255,247,214,.18)';sandCtx.fillRect(x,y,1+(i%2),1); }beachTexture=new THREE.CanvasTexture(sandCanvas);beachTexture.colorSpace=THREE.SRGBColorSpace;beachTexture.wrapS=beachTexture.wrapT=THREE.RepeatWrapping;beachTexture.repeat.set(12,12);}
    const beachMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:beachTexture,vertexColors:true,roughness:1});
    if(editableDocument?.areas?.some(a=>a.id==='dakar-fishing-village')){
      // Continue the same sand around the three exposed sides of the village.
      for(let edge=1;edge<VILLAGE_BOUNDARY.length;edge++){
        const next=(edge+1)%VILLAGE_BOUNDARY.length,a=VILLAGE_BOUNDARY[edge],b=VILLAGE_BOUNDARY[next],c=VILLAGE_SHORE[edge],d=VILLAGE_SHORE[next],segments=Math.max(4,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3)),rows=8;
        const vertices:number[]=[],uvs:number[]=[],colors:number[]=[],indices:number[]=[];
        for(let i=0;i<=segments;i++){const t=i/segments,ix=THREE.MathUtils.lerp(a.x,b.x,t),iz=THREE.MathUtils.lerp(a.z,b.z,t),ox=THREE.MathUtils.lerp(c.x,d.x,t),oz=THREE.MathUtils.lerp(c.z,d.z,t);for(let j=0;j<=rows;j++){const f=j/rows,x=THREE.MathUtils.lerp(ix,ox,f),z=THREE.MathUtils.lerp(iz,oz,f),h=-.48*f;vertices.push(x,.02+h,z);uvs.push((x+156)/48,(z+66)/48);colors.push(1-.13*f,1-.17*f,1-.21*f);if(i<segments&&j<rows){const k=i*(rows+1)+j;indices.push(k,k+rows+1,k+1,k+1,k+rows+1,k+rows+2);}}}
        const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,beachMaterial);mesh.receiveShadow=true;mesh.material.side=THREE.DoubleSide;root.add(mesh);
      }
    }
    const beach=new THREE.Mesh(beachGeo,beachMaterial);beach.position.set((minX+maxX)/2,0,(minZ+maxZ)/2);beach.receiveShadow=true;root.add(beach);
    beachTextureReady=new Promise(resolve=>{new THREE.TextureLoader().load('/materials/dakar-neighborhoods/yoff-beach-sand-color.jpg',texture=>{
      if(disposed){texture.dispose();resolve();return;}
      texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(6,6);texture.anisotropy=4;
      beachTexture?.dispose();beachTexture=texture;beachMaterial.map=texture;beachMaterial.needsUpdate=true;resolve();
    },undefined,()=>{materials.failures.push('/materials/dakar-neighborhoods/yoff-beach-sand-color.jpg');resolve();});});
    surface(kit,ground,[-106,.025,-42],[4,.04,42],'#d7bc8d','stone',0);
    // Adjacent shore sections taper into Yoff rather than forming another rectangular slab.
    for(const [z0,z1,rows] of [[-72,-66,18],[-18,72,135]] as const){
      const geometry=new THREE.PlaneGeometry(1,z1-z0,64,rows);geometry.rotateX(-Math.PI/2);
      const vertex=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),colors=new Float32Array(vertex.count*3);
      for(let i=0;i<vertex.count;i++){
        const z=vertex.getZ(i)+(z0+z1)/2,edge=dakarCoastEdge(z),fraction=vertex.getX(i)+.5,x=edge+fraction*(-108-edge),height=dakarCoastHeight(x,z),wet=THREE.MathUtils.smoothstep(-height,.12,.5);
        vertex.setXYZ(i,x,.02+height,z);uv.setXY(i,(x+156)/48,(z+66)/48);colors.set([1-.13*wet,1-.17*wet,1-.21*wet],i*3);
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeVertexNormals();const extension=new THREE.Mesh(geometry,beachMaterial);extension.receiveShadow=true;root.add(extension);
    }
    for(const [z0,z1] of [[-72,-66],[-66,-18],[-18,72]] as const){const surf=createYoffSurf(z0,z1);coastSurfs.push(surf);root.add(surf.mesh);}
    // Two loungers between each pair of palms, with alternating shade umbrellas.
    for(const [i,z] of [12,36,56].entries()){
      for(const offset of [-1.15,1.15]){
        const x=-118, zz=z+offset;
        surface(kit,streetProps,[x,.27,zz],[2.4,.16,.85],'#b69c78','wood',0);
        surface(kit,streetProps,[x,.39,zz],[2.12,.14,.76],i%2?'#f4e6c6':'#f4f0dd','fabric',0);
        const back=surface(kit,streetProps,[x+.72,.65,zz],[.9,.13,.76],i%2?'#f4e6c6':'#f4f0dd','fabric',0);back.rotation.z=.48;
        for(const dx of [-.85,.85])for(const dz of [-.28,.28])surface(kit,streetProps,[x+dx,.13,zz+dz],[.1,.26,.1],'#826949','wood',0);
      }
      if(i!==1){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.5,8),new THREE.MeshStandardMaterial({color:'#e2d2b4'}));pole.position.set(-118,1.25,z);streetProps.add(pole);const canopy=new THREE.Mesh(new THREE.ConeGeometry(1.45,.55,16),new THREE.MeshStandardMaterial({color:i===0?'#e47f50':'#e8c76d',roughness:.9,side:THREE.DoubleSide}));canopy.position.set(-118,2.5,z);streetProps.add(canopy);}
    }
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
    // Small shared yard details sit between the houses, away from doors and the driving lane.
    for(const [i,x] of [-11,11].entries()){
      const z=-60;for(const side of [-1,1])surface(kit,streetProps,[x+side*1.7,1.45,z],[.07,2.9,.07],'#7c6b58','wood',0);
      surface(kit,streetProps,[x,2.86,z],[3.4,.035,.035],'#8b7b66','metal',0);
      for(let j=0;j<3;j++)surface(kit,streetProps,[x-1+j,2.34,z],[.7,.8,.035],['#d6c6aa','#8eaaa1','#c98774'][(i+j)%3],'fabric',0);
      for(let j=0;j<2;j++){const can=kit.cylinder(streetProps,[x-1+j*.7,.3,z+1.3],.25,.27,.58,j?'#c2a557':'#678e85',10);can.castShadow=false;}
      surface(kit,streetProps,[x+.55,.27,z+1.4],[1.25,.1,.38],'#927554','wood',0);
      for(const side of [-1,1])surface(kit,streetProps,[x+.55+side*.45,.14,z+1.4],[.08,.28,.32],'#81684d','wood',0);
    }
    for(let i=0;i<18;i++){const x=-31+(i*19%62),z=-46.1+(i%3)*.24;const drift=kit.ellipsoid(streetProps,[x,.137,z],[.3+(i%3)*.16,.008,.2+(i%2)*.1],i%2?'#c3aa87':'#d6bf99',8);drift.castShadow=false;}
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
    // Small neighborhood kiosks occupy the gaps between homes, clear of the lane and doors.
    for(const [index,x] of [58,78].entries()){
      const stall=new THREE.Group();stall.position.set(x,0,-34);streetProps.add(stall);
      surface(kit,stall,[0,.78,0],[2.9,1.45,1.65],index?'#8a745c':'#9c8669','wood',.02);
      surface(kit,stall,[0,1.53,.04],[3.1,.1,1.8],'#c4ac82','wood',0);
      for(const side of [-1,1])surface(kit,stall,[side*1.38,1.9,.75],[.075,2.5,.075],'#6b5b49','wood',0);
      surface(kit,stall,[0,3.15,.05],[3.5,.1,2.2],index?'#55847b':'#b66e51','fabric',0);
      for(let stripe=0;stripe<5;stripe++)surface(kit,stall,[-1.38+stripe*.69,3.21,.05],[.3,.025,2.2],index?'#e7d9ae':'#e2c591','fabric',0);
      for(let i=0;i<5;i++)kit.ellipsoid(stall,[-1.05+i*.52,1.7,.2],[.18,.15,.19],['#d9994f','#8caa61','#cd7351','#e1b34e','#72966d'][i],8);
      kit.label(stall,index?'BOUTIQUE':'FRUITS',[0,2.65,-.78],2.3,.42,{bg:index?'#476e64':'#985b45'});
    }
    // Everyday details along the façades give the block a lived-in character.
    for(const [i,x] of [58,78,98].entries()){
      for(const dx of [-2,2])surface(kit,streetProps,[x+dx,2.7,-49.5],[.07,2.6,.07],'#82745e','wood',0);
      surface(kit,streetProps,[x,3.83,-49.5],[4,.035,.035],'#756b5c','metal',0);
      for(let j=0;j<4;j++)surface(kit,streetProps,[x-1.35+j*.9,3.32,-49.5],[.65,.85,.035],['#e7d5bb','#608d91','#ca8c72','#d7bd74'][(i+j)%4],'fabric',0);
    }
    for(let i=0;i<13;i++){const x=42+(i*17%59),z=-46.1+(i%3)*.33;const sand=kit.ellipsoid(streetProps,[x,.132,z],[.36+(i%3)*.18,.008,.22+(i%2)*.12],i%2?'#c5ae89':'#d6c39f',8);sand.castShadow=false;}
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='colobane-market')){
    for(const x of [42,103])utilityPole(kit,streetProps,x,3);
    const wire=new THREE.LineBasicMaterial({color:'#5d5146'});
    for(const y of [6.5,7])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42,y,3),new THREE.Vector3(72,y-.45,3),new THREE.Vector3(103,y,3)]),wire));
    for(let i=0;i<24;i++){const x=42+(i*17%60),z=11.8+(i*11%5)*.55;const patch=kit.ellipsoid(streetProps,[x,.055,z],[.25+(i%3)*.2,.01,.15+(i%4)*.08],i%2?'#9e8a6e':'#c6b599',8);patch.castShadow=false;}
    for(let i=0;i<8;i++)surface(kit,streetProps,[44+i*8,.06,24],[.28,.025,.18],i%2?'#c6b8a1':'#817565','stone',0);
    // Overhead cloth adds color while leaving the market aisle clear.
    const rope=new THREE.LineBasicMaterial({color:'#66594b'});
    for(const z of [11.5,17]){streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(45,3.9,z),new THREE.Vector3(72,3.65,z),new THREE.Vector3(100,3.9,z)]),rope));for(let i=0;i<12;i++){const x=47+i*4.6,y=3.7+Math.abs(x-72)*.008;const flag=surface(kit,streetProps,[x,y-.23,z],[.55,.42,.025],['#bd7059','#e0b45d','#688d7a','#98708b'][i%4],'fabric',0);flag.rotation.z=i%2?.1:-.1;flag.castShadow=false;}}
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='masalikul-jinaan')){
    // Light stone tiles distinguish the mosque forecourt from the sandy ground.
    surface(kit,ground,[74,.045,48],[51,.06,25],'#e2d7c1','stone',0);
    const tileLines: THREE.Vector3[]=[];
    for(let x=48.5;x<=99.5;x+=1)tileLines.push(new THREE.Vector3(x,.077,35.5),new THREE.Vector3(x,.077,60.5));
    for(let z=35.5;z<=60.5;z+=1)tileLines.push(new THREE.Vector3(48.5,.077,z),new THREE.Vector3(99.5,.077,z));
    const tileGrout=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tileLines),new THREE.LineBasicMaterial({color:'#b9aa94'}));
    ground.add(tileGrout);
    for(const [cx,width,lines] of [[54.3,11.2,4],[94,8.4,3]] as const){
      surface(kit,ground,[cx,.084,48],[width,.04,17],'#8d8c82','asphalt',0);
      for(const z of [43.5,52.5]){
        for(let i=0;i<=lines;i++)surface(kit,streetProps,[cx-width/2+i*width/lines,.115,z],[.065,.015,6.6],'#eee5cc','paint',0);
        surface(kit,streetProps,[cx,.116,z+3.3],[width,.015,.065],'#eee5cc','paint',0);
      }
    }
    for(const [x,z] of [[57,37],[91,37],[57,59],[91,59]]){const ring=kit.cylinder(streetProps,[x,.12,z],1.45,1.45,.24,'#b8aa91',20);ring.userData.materialRole='stone';const earth=kit.cylinder(streetProps,[x,.25,z],1.17,1.17,.035,'#91866f',20);earth.userData.materialRole='stone';}
    surface(kit,ground,[74,.09,35.7],[4.2,.04,3.4],'#eee2c9','stone',0);
    for(const x of [66,82]){surface(kit,streetProps,[x,.58,36.5],[.22,1.16,.22],'#c9b99e','stone',0);const light=kit.ellipsoid(streetProps,[x,1.22,36.5],[.18,.18,.18],'#f2df9f',8);light.castShadow=false;}
  }
  for(const r of CITY_LAYOUT.roads){
    if(r.id.startsWith('village-'))continue;
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i];ribbon(kit,ground,a,b,r.width+2*(r.sidewalkWidth??2.2),.08,'#c9c5b5','paving');
      for(const p of [a,b])roundSurface(kit,ground,p,(r.width+2*(r.sidewalkWidth??2.2))/2,.08,'#c9c5b5','paving');
    }
  }
  // Asphalt sits above all sidewalk ribbons, so connected junctions have no seams or overlaps.
  for(const r of CITY_LAYOUT.roads)for(let i=1;i<r.points.length;i++){
    const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    if(r.id.startsWith('village-')){ribbon(kit,ground,a,b,r.width,.035,'#c5a67e','stone');for(const p of [a,b])roundSurface(kit,ground,p,r.width/2,.035,'#c5a67e','stone');continue;}
    ribbon(kit,ground,a,b,r.width,.114,'#d7d9d2','asphalt');
    for(const p of [a,b])roundSurface(kit,ground,p,r.width/2,.114,'#d7d9d2','asphalt');
    if(len>7&&r.id!=='independence-ring'&&r.id!=='parcelles-sand-lane'&&r.id!=='grand-dakar-lane'&&r.id!=='almadies-parking-lane')for(let distance=3;distance<len-3;distance+=5.5){
      const x=a.x+dx*distance/len,z=a.z+dz*distance/len;
      const mark=surface(kit,streetProps,[x,.14,z],[.1,.012,2.4],'#d2cdb5','paint',0);mark.rotation.y=Math.atan2(dx,dz);
    }
  }
  for(const c of roadCurbs(CITY_LAYOUT.roads.filter(r=>r.id!=='parcelles-sand-lane'&&!r.id.startsWith('village-')))){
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
    try{
      const asset=await loadGLTF(url);if(disposed){disposeStudy(asset.scene);return;}
      carTemplates.set(kind,asset.scene);
      asset.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
    }catch(error){console.warn(`City vehicle template failed: ${kind}`,error);}
  }));
  const monumentReady=options.environmentOnly||getActiveCityEditorDocument()?Promise.resolve():loadGLTF('/models/dakar-city/monument.glb').then(asset=>{
    if(disposed){disposeStudy(asset.scene);return;}
    const model=asset.scene;model.position.set(0,1.45,21);model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});dynamic.add(model);
  });
  const addCar=(kind:CityCar['kind'],p:Point,yaw:number,traffic=false)=>{
    const template=carTemplates.get(kind);if(!template)throw new Error('Vehicle not ready: '+kind);
    const group=template.clone(true);group.position.set(p.x,.15,p.z);group.rotation.y=yaw;dynamic.add(group);
    const car:CityCar={root:group,kind,position:{...p},yaw,length:kind==='rapide'?5.7:4.5,width:kind==='rapide'?2.5:2.22,traffic};cars.push(car);return car;
  };
  const editedGroup=new THREE.Group(),editedNear=new THREE.Group(),editedFar=new THREE.Group();
  editedGroup.add(editedNear,editedFar);
  const floatingBoats:{object:THREE.Group;baseY:number;phase:number}[]=[];dynamic.add(editedGroup);
  const EDITOR_SPAWN_RADIUS=88,FAR_STREAM_CELL=96,FAR_INITIAL_RADIUS=120,FAR_STREAM_RADIUS=140,FAR_INITIAL_CELL_CONCURRENCY=4,spawn=CITY_LAYOUT.spawn;
  const editorItems=options.environmentOnly?[]:(editableDocument?.objects??[]).filter(o=>!o.hidden);
  const nearEditor=editorItems.filter(o=>Math.hypot(o.position[0]-spawn.x,o.position[2]-spawn.z)<=EDITOR_SPAWN_RADIUS);
  const farEditor=editorItems.filter(o=>Math.hypot(o.position[0]-spawn.x,o.position[2]-spawn.z)>EDITOR_SPAWN_RADIUS);
  const farCellKey=(x:number,z:number)=>`${Math.floor(x/FAR_STREAM_CELL)},${Math.floor(z/FAR_STREAM_CELL)}`;
  const farCellCenter=(key:string)=>{const [cx,cz]=key.split(',').map(Number);return {x:(cx+.5)*FAR_STREAM_CELL,z:(cz+.5)*FAR_STREAM_CELL};};
  const attachEditorObject=async(item:typeof editorItems[number],parent:THREE.Group)=>{
    const object=await createEditorObject(item,materials,{colobaneDetail:isOriginalDakar,parcellesDetail:isOriginalDakar});
    if(disposed){disposeStudy(object);return;}
    if(isOriginalDakar&&(item.sourceId==='prop:yoff-floating-boat'||item.id.startsWith('village-fishing-boat-'))){object.traverse(child=>{if(child instanceof THREE.Mesh)child.userData.preventStaticBake=true;});floatingBoats.push({object,baseY:object.position.y,phase:Number(item.id.slice(-1))*1.7});}
    if(isOriginalDakar&&stylizedWater&&item.sourceId==='prop:river-channel'){
      const ripples:THREE.Mesh[]=[];
      object.traverse(child=>{if(!(child instanceof THREE.Mesh))return;if(child.name==='river-ripple')ripples.push(child);if(child.name==='river-water'){
        child.geometry.dispose();const geometry=new THREE.PlaneGeometry(230,12,46,6),pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
        for(let i=0;i<pos.count;i++){const x=pos.getX(i)-7+item.position[0],z=item.position[2]-pos.getY(i),t=THREE.MathUtils.smoothstep(x,-122,-108);pos.setZ(i,-.264*(1-t)-.06*(1-THREE.MathUtils.smoothstep(z,70,72)));uv.setXY(i,(x+230)/2000+.5,.5-z/2000);}
        geometry.computeVertexNormals();child.geometry=geometry;child.rotation.x=-Math.PI/2;child.position.set(-7,.034,0);child.material=stylizedWater.material;child.userData.preventStaticBake=true;
      }});for(const ripple of ripples){ripple.removeFromParent();ripple.geometry.dispose();}
    }
    parent.add(object);
  };
  const loadEditorBatch=async(items:typeof editorItems,parent:THREE.Group,concurrency=8)=>{
    if(!items.length)return;
    await runEditorBatch(items,concurrency,item=>attachEditorObject(item,parent));
    if(!disposed)bakeStudyGroup(parent,24,true);
  };
  const deferredMs:Record<string,number>={};
  const coreLoadMs:Record<string,number>={};
  const trackCore=<T,>(name:string,p:Promise<T>)=>{const t0=performance.now();return p.finally(()=>{coreLoadMs[name]=Math.round(performance.now()-t0);});};
  const bakeFarCell=async(cellRoot:THREE.Group)=>{
    if(disposed||!cellRoot.children.length)return;
    const bakeStart=performance.now();
    bakeStudyGroup(cellRoot,24,true);
    deferredMs.editorFarBake=(deferredMs.editorFarBake??0)+Math.round(performance.now()-bakeStart);
  };
  const farByCell=new Map<string,typeof editorItems>();
  for(const item of farEditor){const key=farCellKey(item.position[0],item.position[2]);const list=farByCell.get(key)??[];list.push(item);farByCell.set(key,list);}
  const farCellsTotalAtStart=farByCell.size;
  const loadedFarCells=new Set<string>();
  let farCellsCompleteAt=0;
  let farStreamInflight=false,farInitialBootstrapped=false;
  const farCellsInRadius=(center:Point,radius:number)=>[...farByCell.keys()].filter(key=>{
    if(loadedFarCells.has(key))return false;
    const c=farCellCenter(key);
    return Math.hypot(c.x-center.x,c.z-center.z)<=radius+FAR_STREAM_CELL*.72;
  });
  const attachFarCell=async(key:string,stream=false)=>{
    if(disposed||loadedFarCells.has(key))return;
    const items=farByCell.get(key);
    if(!items?.length)return;
    loadedFarCells.add(key);
    const cellRoot=new THREE.Group();cellRoot.name=`editor-far-cell-${key}`;editedFar.add(cellRoot);
    const attachStart=performance.now();
    await runEditorBatch(items,6,item=>attachEditorObject(item,cellRoot));
    const attachMs=Math.round(performance.now()-attachStart);
    if(stream)deferredMs.editorFarAttachStream=(deferredMs.editorFarAttachStream??0)+attachMs;
    await bakeFarCell(cellRoot);
    farByCell.delete(key);
    if(!farByCell.size&&!farCellsCompleteAt)farCellsCompleteAt=performance.now();
  };
  const loadFarEditorInitial=async()=>{
    if(!farEditor.length){farInitialBootstrapped=true;return;}
    const attachStart=performance.now();
    const initial=farCellsInRadius(spawn,FAR_INITIAL_RADIUS);
    await runEditorBatch(initial,FAR_INITIAL_CELL_CONCURRENCY,key=>attachFarCell(key,false));
    deferredMs.editorFarAttachInitial=Math.round(performance.now()-attachStart);
    farInitialBootstrapped=true;
  };
  const prefetchTargets=[...nearEditor];
  if(farEditor.length)for(const key of farCellsInRadius(spawn,FAR_INITIAL_RADIUS)){const items=farByCell.get(key);if(items)prefetchTargets.push(...items);}
  if(!options.environmentOnly&&prefetchTargets.length)void trackCore('editorFarPrefetch',prefetchEditorGlbs(prefetchTargets,6));
  const editedNearReady=options.environmentOnly?Promise.resolve():loadEditorBatch(nearEditor,editedNear,10);
  const editedFarReady=options.environmentOnly?Promise.resolve():loadFarEditorInitial();
  const hillsReady=options.environmentOnly||!editableDocument?.objects.some(o=>o.sourceId==='prop:renaissance-park'&&!o.hidden)?Promise.resolve():loadGLTF('/models/dakar-city/mamelles-hill.glb').then(asset=>{
    if(disposed){disposeStudy(asset.scene);return;}
    const original=asset.scene,copy=original.clone(true);
    for(const [model,x,rotation] of [[original,-98,.3],[copy,98,2.5]] as const){
      const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      const scale=Math.min(14/size.x,5/size.y,12/size.z);model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
      const group=new THREE.Group();group.position.set(x,0,-103);group.rotation.y=rotation;group.add(model);dynamic.add(group);
      model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.userData.preventStaticBake=true;}});
    }
  });
  const trackDeferred=<T,>(name:string,p:Promise<T>)=>{const t0=performance.now();return p.finally(()=>{deferredMs[name]=Math.round(performance.now()-t0);});};
  const readyCore=Promise.all([materials.ready,neighborhood.ready,editedNearReady]).then(()=>undefined);
  let deferredDoneAt=0;
  const readyDeferred=Promise.all([
    trackDeferred('foliage',plants.ready),
    trackDeferred('vehicles',carsReady),
    trackDeferred('monument',monumentReady),
    trackDeferred('editorFar',editedFarReady),
    trackDeferred('hills',hillsReady),
    trackDeferred('beachTexture',beachTextureReady),
  ].map(p=>p.catch(()=>undefined))).then(()=>undefined).finally(()=>{deferredDoneAt=performance.now();});
  const ready=Promise.all([readyCore,readyDeferred]).then(()=>undefined);void ready.catch(()=>{});
  const cameraOccluders:THREE.Object3D[]=[...districts.values(),editedNear,editedFar,dynamic];
  let coastTime=0,surfAccum=0;
  type WaterQuality='performance'|'balanced'|'high';
  return {root,cars,ready,readyCore,readyDeferred,deferredMs,coreLoadMs,get deferredDoneAt(){return deferredDoneAt;},get farCellsCompleteAt(){return farCellsCompleteAt;},get farCellsLoaded(){return loadedFarCells.size;},get farCellsTotal(){return farCellsTotalAtStart;},addCar,foliageCount:foliage.length,districts,cameraOccluders,
    updateEditorStream(player:Point){
      if(disposed||options.environmentOnly||!farInitialBootstrapped||farStreamInflight||!farByCell.size)return;
      const todo=farCellsInRadius(player,FAR_STREAM_RADIUS);
      if(!todo.length)return;
      farStreamInflight=true;
      void (async()=>{
        for(const key of todo){if(disposed)break;await attachFarCell(key,true);}
        farStreamInflight=false;
      })();
    },
    updateWater(dt:number,quality:WaterQuality='balanced',player?:Point){
      stylizedWater?.update(dt);
      if(coastSurfs.length){
        coastTime+=Math.min(dt,.1);
        const nearCoast=!player||player.x<-82;
        const minInterval=quality==='high'?0:quality==='performance'?1/10:1/24;
        surfAccum+=dt;
        if(nearCoast&&(minInterval===0||surfAccum>=minInterval)){
          if(minInterval>0)surfAccum%=minInterval;
          for(const surf of coastSurfs)surf.update(coastTime);
        }
        for(const {object,baseY,phase} of floatingBoats){object.position.y=baseY+.065*Math.sin(coastTime*.8+phase);object.rotation.x=.018*Math.sin(coastTime*.6+phase);object.rotation.z=.025*Math.sin(coastTime*.75+phase);}
      }
    },
    setOverview(on:boolean){for(const g of districts.values())g.visible=true;root.userData.overview=on;},
    dispose(){disposed=true;neighborhood.dispose();plants.dispose();disposeStudy(root);stylizedWater?.dispose();beachTexture?.dispose();carTemplates.forEach(c=>disposeStudy(c));kit.dispose();root.removeFromParent();}};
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

/** GitHub neighborhood details materialized for the merged editor map. */
export function createMergedNeighborhoodEnvironment(editableDocument:import("../dakar-editor-data").EditorDocument,materials:DakarMaterialLibrary){
const kit=new CityKit(),root=new THREE.Group(),ground=root,streetProps=root,isOriginalDakar=true,disposed=false;
  const yoffCoast=isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='yoff-house-1');
  const coastSurfs:ReturnType<typeof createYoffSurf>[]= [];
  let beachTexture:THREE.Texture|undefined;
  let beachTextureReady:Promise<void>=Promise.resolve();
  if(yoffCoast){
    // Rebuild the authored shoreline as a connected surface with the same height
    // function used by the player controller. Props remain on level ground.
    const {minX,maxX,minZ,maxZ}=YOFF_SHORE, beachGeo=new THREE.PlaneGeometry(maxX-minX,maxZ-minZ,96,72);
    beachGeo.rotateX(-Math.PI/2);const points=beachGeo.getAttribute('position'),sandColors=new Float32Array(points.count*3);
    for(let i=0;i<points.count;i++){const x=points.getX(i)+(minX+maxX)/2,z=points.getZ(i)+(minZ+maxZ)/2,h=yoffShoreHeight(x,z),wet=THREE.MathUtils.smoothstep(-h,.12,.5);points.setY(i,.02+h);sandColors.set([1-.13*wet,1-.17*wet,1-.21*wet],i*3);}beachGeo.setAttribute('color',new THREE.BufferAttribute(sandColors,3));beachGeo.computeVertexNormals();
    const sandCanvas=globalThis.document.createElement('canvas');sandCanvas.width=sandCanvas.height=256;const sandCtx=sandCanvas.getContext('2d');
    if(sandCtx){sandCtx.fillStyle='#e5c99d';sandCtx.fillRect(0,0,256,256);for(let i=0;i<5000;i++){const x=(i*73)%256,y=(i*149+Math.floor(i/256)*31)%256;sandCtx.fillStyle=i%3?'rgba(123,83,45,.055)':'rgba(255,247,214,.18)';sandCtx.fillRect(x,y,1+(i%2),1); }beachTexture=new THREE.CanvasTexture(sandCanvas);beachTexture.colorSpace=THREE.SRGBColorSpace;beachTexture.wrapS=beachTexture.wrapT=THREE.RepeatWrapping;beachTexture.repeat.set(12,12);}
    const beachMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:beachTexture,vertexColors:true,roughness:1});
    if(editableDocument?.areas?.some(a=>a.id==='dakar-fishing-village')){
      // Continue the same sand around the three exposed sides of the village.
      for(let edge=1;edge<VILLAGE_BOUNDARY.length;edge++){
        const next=(edge+1)%VILLAGE_BOUNDARY.length,a=VILLAGE_BOUNDARY[edge],b=VILLAGE_BOUNDARY[next],c=VILLAGE_SHORE[edge],d=VILLAGE_SHORE[next],segments=Math.max(4,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3)),rows=8;
        const vertices:number[]=[],uvs:number[]=[],colors:number[]=[],indices:number[]=[];
        for(let i=0;i<=segments;i++){const t=i/segments,ix=THREE.MathUtils.lerp(a.x,b.x,t),iz=THREE.MathUtils.lerp(a.z,b.z,t),ox=THREE.MathUtils.lerp(c.x,d.x,t),oz=THREE.MathUtils.lerp(c.z,d.z,t);for(let j=0;j<=rows;j++){const f=j/rows,x=THREE.MathUtils.lerp(ix,ox,f),z=THREE.MathUtils.lerp(iz,oz,f),h=-.48*f;vertices.push(x,.02+h,z);uvs.push((x+156)/48,(z+66)/48);colors.push(1-.13*f,1-.17*f,1-.21*f);if(i<segments&&j<rows){const k=i*(rows+1)+j;indices.push(k,k+rows+1,k+1,k+1,k+rows+1,k+rows+2);}}}
        const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,beachMaterial);mesh.receiveShadow=true;mesh.material.side=THREE.DoubleSide;root.add(mesh);
      }
    }
    const beach=new THREE.Mesh(beachGeo,beachMaterial);beach.position.set((minX+maxX)/2,0,(minZ+maxZ)/2);beach.receiveShadow=true;root.add(beach);
    beachTextureReady=new Promise(resolve=>{new THREE.TextureLoader().load('/materials/dakar-neighborhoods/yoff-beach-sand-color.jpg',texture=>{
      if(disposed){texture.dispose();resolve();return;}
      texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(6,6);texture.anisotropy=4;
      beachTexture?.dispose();beachTexture=texture;beachMaterial.map=texture;beachMaterial.needsUpdate=true;resolve();
    },undefined,()=>{materials.failures.push('/materials/dakar-neighborhoods/yoff-beach-sand-color.jpg');resolve();});});
    surface(kit,ground,[-106,.025,-42],[4,.04,42],'#d7bc8d','stone',0);
    // Adjacent shore sections taper into Yoff rather than forming another rectangular slab.
    for(const [z0,z1,rows] of [[-72,-66,18],[-18,72,135]] as const){
      const geometry=new THREE.PlaneGeometry(1,z1-z0,64,rows);geometry.rotateX(-Math.PI/2);
      const vertex=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),colors=new Float32Array(vertex.count*3);
      for(let i=0;i<vertex.count;i++){
        const z=vertex.getZ(i)+(z0+z1)/2,edge=dakarCoastEdge(z),fraction=vertex.getX(i)+.5,x=edge+fraction*(-108-edge),height=dakarCoastHeight(x,z),wet=THREE.MathUtils.smoothstep(-height,.12,.5);
        vertex.setXYZ(i,x,.02+height,z);uv.setXY(i,(x+156)/48,(z+66)/48);colors.set([1-.13*wet,1-.17*wet,1-.21*wet],i*3);
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeVertexNormals();const extension=new THREE.Mesh(geometry,beachMaterial);extension.receiveShadow=true;root.add(extension);
    }
    for(const [z0,z1] of [[-72,-66],[-66,-18],[-18,72]] as const){const surf=createYoffSurf(z0,z1);coastSurfs.push(surf);root.add(surf.mesh);}
    // Two loungers between each pair of palms, with alternating shade umbrellas.
    for(const [i,z] of [12,36,56].entries()){
      for(const offset of [-1.15,1.15]){
        const x=-118, zz=z+offset;
        surface(kit,streetProps,[x,.27,zz],[2.4,.16,.85],'#b69c78','wood',0);
        surface(kit,streetProps,[x,.39,zz],[2.12,.14,.76],i%2?'#f4e6c6':'#f4f0dd','fabric',0);
        const back=surface(kit,streetProps,[x+.72,.65,zz],[.9,.13,.76],i%2?'#f4e6c6':'#f4f0dd','fabric',0);back.rotation.z=.48;
        for(const dx of [-.85,.85])for(const dz of [-.28,.28])surface(kit,streetProps,[x+dx,.13,zz+dz],[.1,.26,.1],'#826949','wood',0);
      }
      if(i!==1){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.5,8),new THREE.MeshStandardMaterial({color:'#e2d2b4'}));pole.position.set(-118,1.25,z);streetProps.add(pole);const canopy=new THREE.Mesh(new THREE.ConeGeometry(1.45,.55,16),new THREE.MeshStandardMaterial({color:i===0?'#e47f50':'#e8c76d',roughness:.9,side:THREE.DoubleSide}));canopy.position.set(-118,2.5,z);streetProps.add(canopy);}
    }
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
    // Small shared yard details sit between the houses, away from doors and the driving lane.
    for(const [i,x] of [-11,11].entries()){
      const z=-60;for(const side of [-1,1])surface(kit,streetProps,[x+side*1.7,1.45,z],[.07,2.9,.07],'#7c6b58','wood',0);
      surface(kit,streetProps,[x,2.86,z],[3.4,.035,.035],'#8b7b66','metal',0);
      for(let j=0;j<3;j++)surface(kit,streetProps,[x-1+j,2.34,z],[.7,.8,.035],['#d6c6aa','#8eaaa1','#c98774'][(i+j)%3],'fabric',0);
      for(let j=0;j<2;j++){const can=kit.cylinder(streetProps,[x-1+j*.7,.3,z+1.3],.25,.27,.58,j?'#c2a557':'#678e85',10);can.castShadow=false;}
      surface(kit,streetProps,[x+.55,.27,z+1.4],[1.25,.1,.38],'#927554','wood',0);
      for(const side of [-1,1])surface(kit,streetProps,[x+.55+side*.45,.14,z+1.4],[.08,.28,.32],'#81684d','wood',0);
    }
    for(let i=0;i<18;i++){const x=-31+(i*19%62),z=-46.1+(i%3)*.24;const drift=kit.ellipsoid(streetProps,[x,.137,z],[.3+(i%3)*.16,.008,.2+(i%2)*.1],i%2?'#c3aa87':'#d6bf99',8);drift.castShadow=false;}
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
    // Small neighborhood kiosks occupy the gaps between homes, clear of the lane and doors.
    for(const [index,x] of [58,78].entries()){
      const stall=new THREE.Group();stall.position.set(x,0,-34);streetProps.add(stall);
      surface(kit,stall,[0,.78,0],[2.9,1.45,1.65],index?'#8a745c':'#9c8669','wood',.02);
      surface(kit,stall,[0,1.53,.04],[3.1,.1,1.8],'#c4ac82','wood',0);
      for(const side of [-1,1])surface(kit,stall,[side*1.38,1.9,.75],[.075,2.5,.075],'#6b5b49','wood',0);
      surface(kit,stall,[0,3.15,.05],[3.5,.1,2.2],index?'#55847b':'#b66e51','fabric',0);
      for(let stripe=0;stripe<5;stripe++)surface(kit,stall,[-1.38+stripe*.69,3.21,.05],[.3,.025,2.2],index?'#e7d9ae':'#e2c591','fabric',0);
      for(let i=0;i<5;i++)kit.ellipsoid(stall,[-1.05+i*.52,1.7,.2],[.18,.15,.19],['#d9994f','#8caa61','#cd7351','#e1b34e','#72966d'][i],8);
      kit.label(stall,index?'BOUTIQUE':'FRUITS',[0,2.65,-.78],2.3,.42,{bg:index?'#476e64':'#985b45'});
    }
    // Everyday details along the façades give the block a lived-in character.
    for(const [i,x] of [58,78,98].entries()){
      for(const dx of [-2,2])surface(kit,streetProps,[x+dx,2.7,-49.5],[.07,2.6,.07],'#82745e','wood',0);
      surface(kit,streetProps,[x,3.83,-49.5],[4,.035,.035],'#756b5c','metal',0);
      for(let j=0;j<4;j++)surface(kit,streetProps,[x-1.35+j*.9,3.32,-49.5],[.65,.85,.035],['#e7d5bb','#608d91','#ca8c72','#d7bd74'][(i+j)%4],'fabric',0);
    }
    for(let i=0;i<13;i++){const x=42+(i*17%59),z=-46.1+(i%3)*.33;const sand=kit.ellipsoid(streetProps,[x,.132,z],[.36+(i%3)*.18,.008,.22+(i%2)*.12],i%2?'#c5ae89':'#d6c39f',8);sand.castShadow=false;}
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='colobane-market')){
    for(const x of [42,103])utilityPole(kit,streetProps,x,3);
    const wire=new THREE.LineBasicMaterial({color:'#5d5146'});
    for(const y of [6.5,7])streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42,y,3),new THREE.Vector3(72,y-.45,3),new THREE.Vector3(103,y,3)]),wire));
    for(let i=0;i<24;i++){const x=42+(i*17%60),z=11.8+(i*11%5)*.55;const patch=kit.ellipsoid(streetProps,[x,.055,z],[.25+(i%3)*.2,.01,.15+(i%4)*.08],i%2?'#9e8a6e':'#c6b599',8);patch.castShadow=false;}
    for(let i=0;i<8;i++)surface(kit,streetProps,[44+i*8,.06,24],[.28,.025,.18],i%2?'#c6b8a1':'#817565','stone',0);
    // Overhead cloth adds color while leaving the market aisle clear.
    const rope=new THREE.LineBasicMaterial({color:'#66594b'});
    for(const z of [11.5,17]){streetProps.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(45,3.9,z),new THREE.Vector3(72,3.65,z),new THREE.Vector3(100,3.9,z)]),rope));for(let i=0;i<12;i++){const x=47+i*4.6,y=3.7+Math.abs(x-72)*.008;const flag=surface(kit,streetProps,[x,y-.23,z],[.55,.42,.025],['#bd7059','#e0b45d','#688d7a','#98708b'][i%4],'fabric',0);flag.rotation.z=i%2?.1:-.1;flag.castShadow=false;}}
  }
  if(isOriginalDakar&&editableDocument?.objects.some(o=>o.id==='masalikul-jinaan')){
    // Light stone tiles distinguish the mosque forecourt from the sandy ground.
    surface(kit,ground,[74,.045,48],[51,.06,25],'#e2d7c1','stone',0);
    const tileLines: THREE.Vector3[]=[];
    for(let x=48.5;x<=99.5;x+=1)tileLines.push(new THREE.Vector3(x,.077,35.5),new THREE.Vector3(x,.077,60.5));
    for(let z=35.5;z<=60.5;z+=1)tileLines.push(new THREE.Vector3(48.5,.077,z),new THREE.Vector3(99.5,.077,z));
    const tileGrout=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tileLines),new THREE.LineBasicMaterial({color:'#b9aa94'}));
    ground.add(tileGrout);
    for(const [cx,width,lines] of [[54.3,11.2,4],[94,8.4,3]] as const){
      surface(kit,ground,[cx,.084,48],[width,.04,17],'#8d8c82','asphalt',0);
      for(const z of [43.5,52.5]){
        for(let i=0;i<=lines;i++)surface(kit,streetProps,[cx-width/2+i*width/lines,.115,z],[.065,.015,6.6],'#eee5cc','paint',0);
        surface(kit,streetProps,[cx,.116,z+3.3],[width,.015,.065],'#eee5cc','paint',0);
      }
    }
    for(const [x,z] of [[57,37],[91,37],[57,59],[91,59]]){const ring=kit.cylinder(streetProps,[x,.12,z],1.45,1.45,.24,'#b8aa91',20);ring.userData.materialRole='stone';const earth=kit.cylinder(streetProps,[x,.25,z],1.17,1.17,.035,'#91866f',20);earth.userData.materialRole='stone';}
    surface(kit,ground,[74,.09,35.7],[4.2,.04,3.4],'#eee2c9','stone',0);
    for(const x of [66,82]){surface(kit,streetProps,[x,.58,36.5],[.22,1.16,.22],'#c9b99e','stone',0);const light=kit.ellipsoid(streetProps,[x,1.22,36.5],[.18,.18,.18],'#f2df9f',8);light.castShadow=false;}
  }

const water=createStylizedDakarWater();const sea=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),water.material);sea.rotation.x=-Math.PI/2;sea.position.y=-.23;sea.name="Merged Dakar ocean";root.add(sea);
applyDakarMaterials(root,materials,"paving");root.traverse(o=>{if(o instanceof THREE.Mesh)o.userData.preventStaticBake=true;});return root;
}
