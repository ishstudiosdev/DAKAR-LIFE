import type {EditorDocument} from '../dakar-editor-data';

/** The block immediately north of the monument, beside the Yoff prototype. */
export function applyDakarParcelles(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='parcelles-house-1'))return input;
 const retained=['residential-se-south-6','residential-se-north-1'];
 if(!retained.every(id=>input.objects.some(o=>o.id===id)))return input;
 const objects=input.objects.filter(o=>{
  if(retained.some(id=>o.id===id||o.id===`garden-city-${id}-compound`||o.id===`garden-city-${id}-path`))return false;
  if(o.position[0]>-30&&o.position[0]<30&&o.position[2]>-63&&o.position[2]<-21&&
    (o.id.startsWith('garden-city-shade-tree-')||o.id.startsWith('garden-city-park-tree-')||o.id.startsWith('garden-city-flowers-')||o.id==='garden-city-north-park-shade'))return false;
  return true;
 }).map(o=>o.id==='residential-skate-bench'?{...o,position:[-30,0,-32] as [number,number,number]}:o);
 const houses=[
  ['residential-se-south-6',-22,-55,0,'#b99f7f'],['residential-se-north-1',0,-55,0,'#d7c6ac'],['parcelles-house-1',22,-55,0,'#a69c88'],
  ['parcelles-house-2',-22,-29,Math.PI,'#b49a83'],['parcelles-house-3',0,-29,Math.PI,'#cab8a0'],['parcelles-house-4',22,-29,Math.PI,'#bca998'],
 ] as const;
 for(const [id,x,z,yaw,color] of houses)objects.push({id,sourceId:'home-centre-ville-2',position:[x,0,z],rotation:[0,yaw,0],scale:[1,1,1],color,neighborhoodStyle:'downtown'});
 const roads=[...(input.roads??[]),{id:'parcelles-sand-lane',kind:'local' as const,width:5,sidewalkWidth:2,points:[{x:-36,z:-42},{x:-17,z:-42},{x:0,z:-41},{x:18,z:-42},{x:36,z:-42}]}];
 const areas=[...(input.areas??[]),{id:'parcelles-residential-block',name:'Parcelles Assainies',minX:-32,maxX:32,minZ:-63,maxZ:-21,kind:'blank' as const,groundRole:'ground' as const,surfaces:{ground:{color:'#c5a982'},grass:{color:'#c5a982'},paving:{color:'#c5a982'},asphalt:{color:'#c5a982'}}}];
 return {...input,objects,roads,areas};
}
