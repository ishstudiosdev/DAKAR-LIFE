import type { EditorArea, EditorDocument, EditorObject, EditorRoad } from './dakar-editor-data';

/** Original Dakar only: stable destination identities survive the neighborhood redesign. */
export const DAKAR_BUSINESS_DISTRICTS = {
  dining: ['cafe', 'book-cafe', 'street-kitchen', 'juice-bar', 'la-pointe', 'beach-club', 'dibiterie', 'business-cafe', 'garden-club'],
  retail: ['wave', 'salon', 'sandaga-market', 'fashion', 'record-shop', 'craft-house', 'furniture', 'ocean-photo', 'fish-market'],
  offices: ['delivery-hub', 'rooftop-radio', 'tour-diallo', 'tech-campus', 'design-studio', 'city-hall', 'boat-workshop', 'fishing-coop', 'car'],
  recreation: ['arcade', 'skate-park', 'beach-ngor', 'surf-club', 'beach-yoff', 'arene-yoff', 'coast-fitness', 'grand-theatre', 'recording-studio', 'dance-school', 'cinema', 'beach-sport', 'art-gallery'],
} as const;

// World extents and original facing. Kept independent of the live city layout:
// normalizeEditorDocument calls this migration before rebuilding runtime geometry.
const dimensions: Record<string, [number, number, number]> = {
  'la-pointe':[12,12,0],furniture:[12,10,0],'beach-ngor':[6,16,1],'surf-club':[12,12,2],
  'beach-club':[12,12,0],'ocean-photo':[12,10,0],cafe:[10,12,0],wave:[10,12,0],arcade:[10,12,0],
  'garden-club':[10,12,0],'book-cafe':[10,10,0],salon:[10,10,0],'skate-park':[23,18,0],
  'fish-market':[14,12,0],'fishing-coop':[13,12,0],'boat-workshop':[16,12,0],'beach-yoff':[18,4,0],
  'arene-yoff':[18,20,0],'coast-fitness':[14,10,0],'sandaga-market':[15,14,0],fashion:[12,14,0],
  'record-shop':[12,12,2],'street-kitchen':[15,11.2,2],'delivery-hub':[15,10,2],'craft-house':[12,10,0],
  'rooftop-radio':[15,10,0],'juice-bar':[12,10,2],'tour-diallo':[12,12,0],'tech-campus':[11,14,0],
  'city-hall':[14,12,2],'design-studio':[13,12,2],car:[14,10,2],'business-cafe':[13,10,2],
  'grand-theatre':[24,18,0],dibiterie:[12,13.5,0],'recording-studio':[12,10,0],
  'dance-school':[14,10,0],cinema:[14,14,0],'art-gallery':[14,10,2],'beach-sport':[18,7,2],
  'home-almadies-1':[12,12,0],'home-almadies-2':[12,12,2],'home-almadies-3':[12,10,0],
  'home-centre-ville-1':[10,8,2],'home-centre-ville-2':[10,8,2],
  'home-yoff-1':[10,12,2],'home-yoff-2':[10,12,2],
  'home-sandaga-1':[7.8,12,1],'home-sandaga-2':[7.8,12,1],'home-grand-theatre-1':[12,10,2],
};

export function dakarDesignFootprint(object: EditorObject): { x: number; z: number; w: number; d: number } | null {
  const base = dimensions[object.sourceId];
  if (!base) return null;
  const [w,d,facing] = base, yaw = object.rotation[1], c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
  const localW = facing % 2 ? d : w, localD = facing % 2 ? w : d;
  return { x: object.position[0], z: object.position[2], w:c*localW*object.scale[0]+s*localD*object.scale[2], d:s*localW*object.scale[0]+c*localD*object.scale[2] };
}

const texture = (name: string) => `/materials/dakar-neighborhoods/${name}-color.jpg`;
const northSurfaces = {
  ground:{color:'#cfb38a',textureUrl:texture('sand'),metres:8},
  paving:{color:'#d7c6a3',textureUrl:texture('paving-warm'),metres:4},
  asphalt:{color:'#8c8171',textureUrl:texture('asphalt'),metres:6},
  grass:{color:'#8d9b69',textureUrl:texture('grass'),metres:6},
};
const southSurfaces = {
  ground:{color:'#bac6c5',textureUrl:texture('paving-cool'),metres:6},
  paving:{color:'#cbd3d0',textureUrl:texture('paving-cool'),metres:4},
  asphalt:{color:'#66757a',textureUrl:texture('asphalt'),metres:6},
  grass:{color:'#6d947a',textureUrl:texture('grass'),metres:6},
};

/** Idempotent, pure migration; imported cities and later player edits are untouched. */
export function applyDakarDistrictDesign(input: EditorDocument): EditorDocument {
  if (input.designVersion === 1 || (input.cityId && input.cityId !== 'dakar')) return input;
  const north = input.areas?.find(a=>a.id==='dakar-original');
  const south = input.areas?.find(a=>a.id==='dakar-original-copy-1' && a.minZ>=72);
  if (!north || !south || north.minX!==-108 || south.maxX!==108 || south.maxZ!==216) return input;

  const areas: EditorArea[] = [
    {...north,name:'Teranga · Residential',kind:'blank',theme:'residential',surfaces:northSurfaces},
    {id:south.id,name:'Les Saveurs · Dining',minX:-108,maxX:-36,minZ:72,maxZ:146,kind:'blank',theme:'downtown',surfaces:{...southSurfaces,ground:{...southSurfaces.ground,color:'#c5c4b9'}}},
    {id:'dakar-retail',name:'Sandaga Avenue · Retail',minX:-36,maxX:36,minZ:72,maxZ:146,kind:'blank',theme:'downtown',surfaces:southSurfaces},
    {id:'dakar-offices',name:'Plateau · Offices & Civic',minX:-108,maxX:36,minZ:146,maxZ:216,kind:'blank',theme:'downtown',surfaces:{...southSurfaces,ground:{...southSurfaces.ground,color:'#b7c4c9'}}},
    {id:'dakar-arts',name:'Les Arts · Culture & Leisure',minX:36,maxX:108,minZ:72,maxZ:216,kind:'blank',theme:'downtown',surfaces:{...southSurfaces,ground:{...southSurfaces.ground,color:'#bdc9c0'}}},
    {id:'dakar-residential-green',name:'Teranga neighborhood garden',minX:-25,maxX:25,minZ:40,maxZ:66,kind:'blank',theme:'residential',groundRole:'grass',surfaces:northSurfaces},
    {id:'dakar-civic-garden',name:'Plateau courtyard garden',minX:-25,maxX:25,minZ:174,maxZ:188,kind:'blank',theme:'downtown',groundRole:'grass',surfaces:southSurfaces},
    {id:'dakar-arts-green',name:'Les Arts pocket garden',minX:83,maxX:104,minZ:174,maxZ:188,kind:'blank',theme:'downtown',groundRole:'grass',surfaces:southSurfaces},
  ];
  const roads: EditorRoad[] = [];
  const road = (id:string,x1:number,z1:number,x2:number,z2:number,downtown:boolean) => roads.push({id,width:downtown?7.5:6,sidewalkWidth:downtown?5:4,kind:downtown?'arterial':'local',points:[{x:x1,z:z1},{x:x2,z:z2}]});
  for (const [i,x] of [-36,36].entries()) {
    road(`teranga-avenue-${i}`,x,-66,x,72,false);
    road(`downtown-avenue-${i}`,x,72,x,212,true);
  }
  for (const [i,z] of [-66,-18,30].entries()) road(`teranga-lane-${i}`,-104,z,104,z,false);
  for (const [i,z] of [76,146,212].entries()) road(`downtown-boulevard-${i}`,-104,z,104,z,true);

  const objects: EditorObject[] = [];
  const originals = new Map(input.objects.map(o=>[o.id,o]));
  const palette = {dining:['#d6c7b5','#c8b6a8','#c8d3cf'],retail:['#cbd4d6','#b7c9ce','#d3d5ce'],offices:['#aabec6','#c5ced0','#b5c7c5'],recreation:['#c3cbbc','#cbbfc4','#b5cacc']};
  for (const [district, ids] of Object.entries(DAKAR_BUSINESS_DISTRICTS)) for (const [i,id] of ids.entries()) {
    const original = originals.get(id);
    if (!original) continue;
    const [baseW,baseD,baseFacing] = dimensions[id];
    let x:number,z:number;
    if(district==='dining'){x=[-95,-74,-53][i%3];z=[94,112,130][Math.floor(i/3)];}
    else if(district==='retail'){x=[-19,0,19][i%3];z=[94,112,130][Math.floor(i/3)];}
    else if(district==='offices'){x=[-95,-74,-53,-19,0,19][i%6];z=i<6?162:196;}
    else { x=[53,74,95][i%3]; z=[94,112,130,162,196][Math.floor(i/3)]; }
    // All facades face a boulevard or an internal walkable pedestrian court.
    const facing = z===94 || z===196 ? 2 : 0;
    const localW = baseFacing%2?baseD:baseW, localD = baseFacing%2?baseW:baseD;
    const sx=Math.min(1,16/localW), sz=Math.min(1,12/localD);
    const height=district==='offices'?(id==='tour-diallo'?1.45:1.2):district==='retail'?1.12:1;
    objects.push({...original,sourceId:id,position:[x,0,z],rotation:[0,facing*Math.PI/2,0],scale:[sx,height,sz],hidden:false,color:palette[district as keyof typeof palette][i%3]});
  }

  const homes=input.objects.filter(o=>o.sourceId.startsWith('home-') && o.position[2]<72);
  for(const [i,original] of homes.entries()){
    // 24 m deep front gardens and generous gaps give the north a village rhythm.
    const x=i<12?[-86,-62,-12,12,62,86][i%6]:[-86,-62,62,86][i-12],z=[-44,6,54][Math.floor(i/6)];
    objects.push({...original,position:[x,0,z],rotation:[0,z===-44?0:Math.PI,0],scale:[1,1,1],hidden:false,color:['#d8bb91','#cfab88','#c3bc99','#ddc8a2'][i%4]});
  }

  let n=0;
  const add=(sourceId:string,x:number,z:number,yaw=0,scale:[number,number,number]=[1,1,1],color?:string)=>objects.push({id:`district-${sourceId.replace(':','-')}-${++n}`,sourceId,position:[x,0,z],rotation:[0,yaw,0],scale,...(color?{color}:{})});
  // Furnishing zone stays within the first 1.2 m from the curb. The inner
  // 2.8/3.8 m pedestrian corridor has no trees, lamps, benches, or bus shelters.
  for(const r of roads){
    const [a,b]=r.points,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let t=13;t<len-10;t+=24) for(const side of [-1,1]){
      const px=a.x+dx*t/len,pz=a.z+dz*t/len;
      if(roads.some(other=>other!==r&&other.points.some((end,i)=>i>0&&pointSegmentDistance(px,pz,other.points[i-1],end)<12)))continue;
      const offset=r.width/2+.65,x=px+nx*offset*side,z=pz+nz*offset*side;
      if(x<-106||x>106||z<-70||z>214)continue;
      add('prop:lamp',x,z,0,[.85,.95,.85],pz<72?'#756c53':'#38585e');
    }
  }
  const clear=(x:number,z:number,radius:number)=>roads.every(r=>pointSegmentDistance(x,z,r.points[0],r.points[1])>r.width/2+(r.sidewalkWidth??4)+radius)&&objects.every(o=>{const b=dakarDesignFootprint(o);return !b||Math.abs(x-b.x)>b.w/2+radius||Math.abs(z-b.z)>b.d/2+radius;});
  // Residential groves occupy gardens rather than the walking strip.
  for(const z of [-56,-32,-5,17,44,64])for(const x of [-100,-74,-48,-24,0,24,48,74,100])if(clear(x,z,2.3))add('foliage:NormalTree_3',x,z,0,[4.3,4.3,4.3]);
  for(const [x,z] of [[-20,44],[20,44],[-20,63],[20,63],[-21,176],[21,176],[-21,186],[21,186],[88,178],[100,185]])if(clear(x,z,1.5))add('foliage:PalmTree_2',x,z,0,[5.2,5.2,5.2]);
  for(const [x,z] of [[-12,48],[12,48],[-10,182],[10,182],[91,181]])if(clear(x,z,1.2))add('prop:bench',x,z,0,[1,1,1]);
  // Sculptural focal point, away from direct routes through the civic garden.
  add('prop:plinth',0,180,0,[.65,.65,.65]);
  add('prop:monument',0,180,0,[.55,.55,.55]);
  for(const [x,z] of [[-25,170],[25,170],[-101,139],[101,139]])if(clear(x,z,.8))add('prop:planter',x,z,0,[1.1,1.1,1.1]);
  return {...input,cityId:'dakar',designVersion:1,environmentVersion:1,areas,roads,objects};
}

function pointSegmentDistance(x:number,z:number,a:{x:number;z:number},b:{x:number;z:number}):number{
  const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz,t=length?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length)):0;
  return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
}
