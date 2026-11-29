import type {EditorDocument, EditorObject} from '../dakar-editor-data';

export const PARK_CENTER = {x: 0, z: 6};
export const PARK_RADIUS = 20;
export const PARK_MARKER = 'renaissance-park-marker';

/** A non-destructive, repeatable migration of Original Dakar's four central homes. */
export function applyDakarMonumentPark(input: EditorDocument): EditorDocument {
  if (input.cityId !== 'dakar' || input.objects.some(o => o.id === PARK_MARKER)) return input;
  const moved: Record<string, number> = {
    'residential-se-pompidou-1': -72,
    'residential-se-pompidou-3': -24,
    'garden-villa-sandaga-market': 24,
    'garden-villa-boat-workshop': 72,
  };
  // Only migrate the documented layout; do not relocate an unrelated custom map.
  if (!Object.keys(moved).every(id => input.objects.some(o => o.id === id))) return input;
  const objects = input.objects.map((o): EditorObject => {
    const homeId = Object.keys(moved).find(id => o.id === id || o.id === `garden-city-${id}-compound` || o.id === `garden-city-${id}-path`);
    if (homeId) {
      const isPath = o.id.endsWith('-path');
      return {...o, position: [moved[homeId], o.position[1], isPath ? -84 : -94], rotation: [0, 0, 0], ...(isPath ? {scale: [1, 1, 2] as [number,number,number]} : {})};
    }
    if (o.id === 'district-prop-lamp-44') return {...o, position: [-25, o.position[1], -14.35]};
    if (o.id === 'district-prop-lamp-55') return {...o, position: [25, o.position[1], 26.35]};
    if (o.id === 'garden-city-shade-tree-11') return {...o, position: [-30, o.position[1], 16]};
    // The previous monument and plinth are superseded by the new centerpiece.
    if (o.id === 'district-prop-monument-161' || o.id === 'district-prop-plinth-160') return {...o, hidden: true};
    return o;
  });
  objects.push({id:PARK_MARKER,sourceId:'prop:renaissance-park',position:[PARK_CENTER.x,0,PARK_CENTER.z],rotation:[0,0,0],scale:[1,1,1]});
  const area = input.areas?.find(a => a.id === 'dakar-original');
  const extension = {id:'renaissance-relocated-homes',name:'Teranga · North neighborhood',minX:-108,maxX:108,minZ:-110,maxZ:-72,kind:'blank' as const,theme:'residential' as const,groundRole:'grass' as const,...(area?.surfaces?{surfaces:area.surfaces}:{})};
  const ring=Array.from({length:49},(_,i)=>{const angle=i*Math.PI*2/48;return{x:PARK_CENTER.x+Math.cos(angle)*24,z:PARK_CENTER.z+Math.sin(angle)*24};});
  const roads = [...(input.roads??[]),
    {id:'renaissance-north-lane',width:5,sidewalkWidth:2.7,kind:'local' as const,points:[{x:-100,z:-82},{x:100,z:-82}]},
    ...[-36,36].map(x=>({id:`renaissance-north-link-${x<0?'west':'east'}`,width:5,sidewalkWidth:2.7,kind:'local' as const,points:[{x,z:-82},{x,z:-66}]})),
    {id:'renaissance-park-ring',width:4,sidewalkWidth:2,kind:'local' as const,points:ring},
    ...[-1,1].map(side=>({id:`renaissance-park-link-${side<0?'west':'east'}`,width:4,sidewalkWidth:2,kind:'local' as const,points:[{x:side*24,z:PARK_CENTER.z},{x:side*36,z:PARK_CENTER.z}]})),
  ];
  return {...input,objects,roads,areas:[...(input.areas??[]),extension]};
}
