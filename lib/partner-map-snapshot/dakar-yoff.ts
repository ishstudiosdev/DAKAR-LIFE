import type {EditorDocument, EditorObject} from '../dakar-editor-data';

/** Compact coastal block northwest of the Renaissance park, only in Original Dakar. */
export function applyDakarYoff(input: EditorDocument): EditorDocument {
  if (input.cityId !== 'dakar' || input.objects.some(o => o.id === 'yoff-house-1')) return input;
  const existing = ['residential-se-south-2', 'residential-se-south-4'];
  if (!existing.every(id => input.objects.some(o => o.id === id))) return input;
  const unwanted = (o:EditorObject) => existing.some(id => o.id === id || o.id === `garden-city-${id}-compound` || o.id === `garden-city-${id}-path`)
    || o.id.startsWith('residential-picnic-')
    || (o.id.startsWith('garden-city-shade-tree-') && o.position[0] < -38 && o.position[0] > -106 && o.position[2] < -20 && o.position[2] > -65);
  const objects = input.objects.filter(o => !unwanted(o));
  // The retained house IDs continue to function as homes and destinations.
  const homes = [
    ['residential-se-south-2',-96,-55,0,'#dcc9a8',1],
    ['residential-se-south-4',-80,-55,0,'#c9b9a1',1.14],
    ['yoff-house-1',-64,-55,0,'#e7d9bf',1.34],
    ['yoff-house-2',-48,-55,0,'#d8c1a5',.94],
    ['yoff-house-3',-96,-29,Math.PI,'#dfd4c2',1.12],
    ['yoff-house-4',-78,-29,Math.PI,'#d4c3aa',1.32],
    ['yoff-house-5',-59,-29,Math.PI,'#e3d2b7',1.03],
  ] as const;
  for(const [id,x,z,yaw,color,height] of homes) objects.push({id,sourceId:'home-centre-ville-2',position:[x,0,z],rotation:[0,yaw,0],scale:[1,height,1],...(id==='yoff-house-1'?{assetUrl:'/models/dakar-city/yoff-meshy-house.glb'}:{color,neighborhoodStyle:'downtown' as const})});
  objects.push({id:'yoff-beach-mosque',sourceId:'prop:yoff-mosque',position:[-126,0,-58],rotation:[0,Math.PI/2,0],scale:[1,1,1]});
  for(const [i,z] of [-45,-38,-31,-24].entries())objects.push({id:`yoff-pirogue-${i}`,sourceId:'prop:yoff-pirogue',position:[-135,0,z],rotation:[0,.12*(i-1),0],scale:[1,1,1]});
  objects.push({id:'yoff-fishing-cart',sourceId:'prop:yoff-cart',position:[-117,0,-32],rotation:[0,.4,0],scale:[1,1,1]});
  const roads = [...(input.roads??[]).map(r=>['teranga-avenue-0','teranga-lane-0','teranga-lane-1'].includes(r.id)?{...r,width:Math.max(7.5,r.width)}:r), {id:'yoff-neighborhood-lane',width:5,sidewalkWidth:2,kind:'local' as const,points:[{x:-104,z:-42},{x:-81,z:-42},{x:-67,z:-41},{x:-52,z:-42},{x:-36,z:-42}]}];
  const areas = [...(input.areas??[]),{id:'yoff-residential-block',name:'Yoff · Quartier côtier',minX:-106,maxX:-39,minZ:-63,maxZ:-21,kind:'blank' as const,theme:'residential' as const,groundRole:'ground' as const,surfaces:{ground:{color:'#ddcba8'},grass:{color:'#ddcba8'},paving:{color:'#d8c7ad'},asphalt:{color:'#807d71'}}},{id:'yoff-fishing-beach',name:'Yoff · Plage des pêcheurs',minX:-146,maxX:-108,minZ:-66,maxZ:-18,kind:'blank' as const,groundRole:'ground' as const,surfaces:{ground:{color:'#d8bc8e'}}}];
  return {...input,objects,roads,areas};
}
