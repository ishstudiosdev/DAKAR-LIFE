import type {EditorDocument} from '../dakar-editor-data';

/** Replace the eastern middle residential block with a Colobane-inspired market. */
export function applyDakarColobane(input:EditorDocument):EditorDocument {
 if(input.cityId!=='dakar'||input.objects.some(o=>o.id==='colobane-market'))return input;
 const replaced=['residential-se-pompidou-5','residential-se-pompidou-6','garden-villa-grand-theatre','garden-villa-dance-school'];
 if(!replaced.every(id=>input.objects.some(o=>o.id===id)))return input;
 const objects=input.objects.filter(o=>{
  if(replaced.some(id=>o.id===id||o.id===`garden-city-${id}-compound`||o.id===`garden-city-${id}-path`))return false;
  return !(o.id.startsWith('garden-city-shade-tree-')&&o.position[0]>40&&o.position[0]<105&&o.position[2]>-15&&o.position[2]<25);
 });
 objects.push({id:'colobane-market',sourceId:'prop:colobane-market',position:[73,0,-5],rotation:[0,0,0],scale:[1,1,1]});
 for(let i=0;i<7;i++)objects.push({id:`colobane-stall-${i}`,sourceId:'prop:colobane-stall',position:[47+i*8.7,0,8],rotation:[0,0,0],scale:[1,1,1]});
 for(let i=0;i<5;i++)objects.push({id:`colobane-stall-back-${i}`,sourceId:'prop:colobane-stall',position:[51+i*10.2,0,20],rotation:[0,Math.PI,0],scale:[1,1,1]});
 const areas=[...(input.areas??[]),{id:'colobane-market-block',name:'Marché de Colobane',minX:40,maxX:104,minZ:-15,maxZ:27,kind:'blank' as const,groundRole:'ground' as const,surfaces:{ground:{color:'#ad9679'},grass:{color:'#ad9679'},paving:{color:'#b3a187'},asphalt:{color:'#8e897d'}}}];
 return {...input,objects,areas};
}
