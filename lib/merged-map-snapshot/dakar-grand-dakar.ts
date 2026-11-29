import type {EditorDocument} from '../dakar-editor-data';

/** A compact Grand Dakar-inspired block northeast of the monument. */
export function applyGrandDakar(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='grand-dakar-house-1'))return input;
 const retained=['residential-se-north-3','residential-se-north-5'];
 if(!retained.every(id=>input.objects.some(o=>o.id===id)))return input;
 const objects=input.objects.filter(o=>{
  if(retained.some(id=>o.id===id||o.id===`garden-city-${id}-compound`||o.id===`garden-city-${id}-path`))return false;
  return !(o.id.startsWith('garden-city-shade-tree-')&&o.position[0]>40&&o.position[0]<105&&o.position[2]>-64&&o.position[2]<-21);
 });
 const houses=[
  ['residential-se-north-3',49,-55,0,'#d4bd9d'],['residential-se-north-5',69,-55,0,'#e2c4a9'],['grand-dakar-house-1',89,-55,0,'#c7b59a'],
  ['grand-dakar-house-2',49,-29,Math.PI,'#d5ba9e'],['grand-dakar-house-3',69,-29,Math.PI,'#c7c4ad'],['grand-dakar-house-4',89,-29,Math.PI,'#ddc7af'],
 ] as const;
 for(const [id,x,z,yaw,color] of houses)objects.push({id,sourceId:'home-centre-ville-2',position:[x,0,z],rotation:[0,yaw,0],scale:[1,1,1],color,neighborhoodStyle:'downtown'});
 const roads=[...(input.roads??[]),{id:'grand-dakar-lane',kind:'local' as const,width:5,sidewalkWidth:2,points:[{x:36,z:-42},{x:55,z:-42},{x:73,z:-40.5},{x:91,z:-42},{x:104,z:-42}]}];
 const areas=[...(input.areas??[]),{id:'grand-dakar-residential-block',name:'Grand Dakar',minX:40,maxX:104,minZ:-63,maxZ:-21,kind:'blank' as const,groundRole:'ground' as const,surfaces:{ground:{color:'#d1bc9e'},grass:{color:'#d1bc9e'},paving:{color:'#d2bca1'},asphalt:{color:'#a59a87'}}}];
 return {...input,objects,roads,areas};
}
