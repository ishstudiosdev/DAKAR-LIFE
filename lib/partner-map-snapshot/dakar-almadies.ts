import type {EditorDocument,EditorObject} from '../dakar-editor-data';

/** The two western middle blocks form one Almadies neighborhood. */
export function applyDakarAlmadies(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.roads?.some(r=>r.id==='almadies-v-west'))return input;
 const house='residential-se-north-6', moved=['residential-se-felix-faure-1','residential-se-felix-faure-2'];
 if(![house,...moved].every(id=>input.objects.some(o=>o.id===id)))return input;
 const objects:EditorObject[]=input.objects.filter(o=>!moved.some(id=>o.id===`garden-city-${id}-compound`||o.id===`garden-city-${id}-path`)).map(o=>{
  if(o.id===house){const {color,neighborhoodStyle,...rest}=o;return {...rest,assetUrl:'/models/dakar-city/almadies-v2fun-house.glb',scale:[1,1,1],rotation:[0,Math.PI,0]};}
  if(o.id===moved[0])return {...o,position:[-98,0,53],rotation:[0,0,0]};
  if(o.id===moved[1])return {...o,position:[-45,0,53],rotation:[0,0,0]};
  if(o.id==='garden-city-shade-tree-15'||o.id==='garden-city-shade-tree-16')return {...o,hidden:true};
  return o;
 });
 const roads=[...(input.roads??[]),{id:'almadies-v-west',kind:'local' as const,width:4.6,sidewalkWidth:2,points:[{x:-98,z:30},{x:-85,z:40},{x:-72,z:53}]},{id:'almadies-v-east',kind:'local' as const,width:4.6,sidewalkWidth:2,points:[{x:-72,z:53},{x:-59,z:40},{x:-46,z:30}]}];
 const base=input.areas?.find(a=>a.id==='dakar-original');
 const areas=[...(input.areas??[]),{id:'almadies-neighborhood',name:'Les Almadies',minX:-104,maxX:-39,minZ:-15,maxZ:64,kind:'blank' as const,groundRole:'grass' as const,...(base?.surfaces?{surfaces:base.surfaces}:{})}];
 return {...input,objects,roads,areas};
}

/** Place two color variants around the first V2Fun house, including saved maps. */
export function applyAlmadiesHouseRow(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='almadies-courtyard-west'))return input;
 const center=input.objects.find(o=>o.id==='residential-se-north-6');
 const east=input.objects.find(o=>o.id==='residential-se-south-1');
 const compound=input.objects.find(o=>o.id==='garden-city-residential-se-north-6-compound');
 const path=input.objects.find(o=>o.id==='garden-city-residential-se-north-6-path');
 if(!center||!east||!compound||!path||!input.roads?.some(r=>r.id==='almadies-v-west'))return input;
 const assetUrl='/models/dakar-city/almadies-courtyard-house.glb';
 const variant=(o:EditorObject,x:number,color:string):EditorObject=>({...o,position:[x,0,-4],rotation:[0,Math.PI,0],scale:[1,1,1],assetUrl,color});
 const objects=input.objects.map(o=>{
  if(o.id===center.id)return {...o,position:[-74,0,-4] as [number,number,number]};
  if(o.id===east.id)return variant(o,-50,'#e6efff');
  if(o.id===compound.id)return {...o,position:[-74,0,-4] as [number,number,number]};
  if(o.id===path.id)return {...o,position:[-74,0,o.position[2]] as [number,number,number]};
  if(o.id==='garden-city-residential-se-south-1-compound')return {...o,position:[-50,0,-4] as [number,number,number]};
  if(o.id==='garden-city-residential-se-south-1-path')return {...o,position:[-50,0,o.position[2]] as [number,number,number]};
  return o;
 });
 objects.push(variant({...east,id:'almadies-courtyard-west'},-98,'#fff2df'));
 objects.push({...compound,id:'almadies-courtyard-west-compound',position:[-98,0,-4]});
 objects.push({...path,id:'almadies-courtyard-west-path',position:[-98,0,path.position[2]]});
 return {...input,objects};
}

/** The courtyard is included in the model bounds; give its house more presence. */
export function sizeAlmadiesCourtyardHouses(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar')return input;
 let changed=false;
 const objects=input.objects.map(o=>{
  if(!['almadies-courtyard-west','residential-se-south-1'].includes(o.id)||o.assetUrl!=='/models/dakar-city/almadies-courtyard-house.glb'||o.scale.every(n=>n===1.3))return o;
  changed=true;
  return {...o,scale:[1.3,1.3,1.3] as [number,number,number]};
 });
 return changed?{...input,objects}:input;
}

/** Replace the two trial villas and leave a fourth adjacent lot to the east. */
export function updateAlmadiesVillaRow(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar')return input;
 const west=input.objects.find(o=>o.id==='almadies-courtyard-west');
 const center=input.objects.find(o=>o.id==='residential-se-north-6');
 const east=input.objects.find(o=>o.id==='residential-se-south-1');
 if(!west||!center||!east)return input;
 const positions:Record<string,number>={
  'almadies-courtyard-west':-98,'almadies-courtyard-west-compound':-98,'almadies-courtyard-west-path':-98,
  'residential-se-north-6':-82,'garden-city-residential-se-north-6-compound':-82,'garden-city-residential-se-north-6-path':-82,
  'residential-se-south-1':-66,'garden-city-residential-se-south-1-compound':-66,'garden-city-residential-se-south-1-path':-66,
 };
 const objects=input.objects.map(o=>{
  const x=positions[o.id];
  if(x===undefined)return o;
  const moved={...o,position:[x,o.position[1],o.position[2]] as [number,number,number]};
  if(o.id===west.id||o.id===east.id){const {color,...untinted}=moved;return {...untinted,assetUrl:'/models/dakar-city/almadies-villa-detail.glb',scale:[1.3,1.3,1.3] as [number,number,number]};}
  return moved;
 });
 return {...input,objects};
}

/** Add the distinct fourth house to the reserved eastern lot. */
export function addAlmadiesFourthVilla(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar')return input;
 const existing=input.objects.find(o=>o.id==='almadies-fourth-villa');
 if(existing){
  if(existing.assetUrl!=='/models/dakar-city/almadies-fourth-villa.glb')return input;
  return {...input,objects:input.objects.map(o=>o.id===existing.id?{...o,assetUrl:'/models/dakar-city/almadies-split-upper-left.glb'}:o)};
 }
 const house=input.objects.find(o=>o.id==='almadies-courtyard-west');
 const compound=input.objects.find(o=>o.id==='almadies-courtyard-west-compound');
 const path=input.objects.find(o=>o.id==='almadies-courtyard-west-path');
 if(!house||!compound||!path)return input;
 const {color,...template}=house;
 return {...input,objects:[...input.objects,
  {...template,id:'almadies-fourth-villa',assetUrl:'/models/dakar-city/almadies-split-upper-left.glb',position:[-50,0,-4],scale:[1.3,1.3,1.3]},
  {...compound,id:'almadies-fourth-villa-compound',position:[-50,0,-4]},
  {...path,id:'almadies-fourth-villa-path',position:[-50,0,path.position[2]]},
 ]};
}

/** Replace one existing rear-lane house with the individually generated villa. */
export function addAlmadiesCoastalVilla(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar')return input;
 const objects=input.objects.map(o=>{
  if(o.id!=='garden-villa-cafe'&&o.id!=='garden-villa-street-kitchen')return o;
  const {color,neighborhoodStyle,...house}=o;
  return {...house,assetUrl:o.id==='garden-villa-cafe'?'/models/dakar-city/almadies-coastal-villa.glb':'/models/dakar-city/almadies-terracotta-villa.glb',scale:[1.3,1.3,1.3] as [number,number,number]};
 });
 return {...input,objects};
}

/** Make room in the rear row for the hotel and a later supermarket. */
export function addAlmadiesHotel(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='almadies-hotel'))return input;
 if(!input.objects.some(o=>o.id==='garden-villa-cafe')||!input.objects.some(o=>o.id==='garden-villa-street-kitchen'))return input;
 const positions:Record<string,number>={
  'garden-villa-cafe':-98,'garden-city-garden-villa-cafe-compound':-98,'garden-city-garden-villa-cafe-path':-98,
  'garden-villa-street-kitchen':-82,'garden-city-garden-villa-street-kitchen-compound':-82,'garden-city-garden-villa-street-kitchen-path':-82,
 };
 const objects=input.objects.map(o=>positions[o.id]===undefined?o:{...o,position:[positions[o.id],o.position[1],o.position[2]] as [number,number,number]});
 objects.push({id:'almadies-hotel',sourceId:'prop:almadies-hotel',assetUrl:'/models/dakar-city/almadies-boutique-hotel.glb',position:[-66,0,16],rotation:[0,0,0],scale:[1,1,1]});
 return {...input,objects};
}

/** Shared parking and access from the existing neighborhood street. */
export function addAlmadiesSupermarket(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='almadies-supermarket'))return input;
 if(!input.objects.some(o=>o.id==='almadies-hotel'))return input;
 return {...input,objects:[...input.objects,
  {id:'almadies-supermarket',sourceId:'prop:almadies-supermarket',assetUrl:'/models/dakar-city/almadies-supermarket.glb',position:[-50,0,16],rotation:[0,0,0],scale:[1,1,1]},
  {id:'almadies-commercial-parking',sourceId:'prop:almadies-parking',position:[-57,0,23],rotation:[0,0,0],scale:[1,1,1]},
 ],roads:[...(input.roads??[]),
  {id:'almadies-parking-lane',kind:'local',width:5,sidewalkWidth:2,points:[{x:-71,z:23},{x:-43,z:23}]},
  {id:'almadies-parking-access',kind:'local',width:4,sidewalkWidth:2,points:[{x:-58,z:23},{x:-58,z:30}]},
 ]};
}

/** Homes in the two outer M spaces, billboard in the center. */
export function addAlmadiesVHomes(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar')return input;
 const ids=['residential-se-felix-faure-1','residential-se-felix-faure-2'];
 if(!ids.every(id=>input.objects.some(o=>o.id===id)))return input;
 const objects=input.objects.map(o=>{
  if(o.id==='almadies-v-billboard')return {...o,position:[-72,0,37.5] as [number,number,number]};
  if(o.id==='garden-city-shade-tree-23')return {...o,position:[-41,0,62] as [number,number,number]};
  const index=ids.indexOf(o.id);if(index<0)return o;
  const {color,neighborhoodStyle,...house}=o;
  return {...house,position:[index===0?-89:-53,0,60] as [number,number,number],rotation:[0,Math.PI,0] as [number,number,number],scale:[1.5,1.5,1.5] as [number,number,number],assetUrl:index===0?'/models/dakar-city/almadies-v-blue.glb':'/models/dakar-city/almadies-v-terrace.glb'};
 });
 if(!objects.some(o=>o.id==='almadies-v-billboard'))objects.push({id:'almadies-v-billboard',sourceId:'prop:almadies-v-billboard',position:[-72,0,37.5],rotation:[0,0,0],scale:[1,1,1]});
 return {...input,objects};
}

