import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BusinessInterior } from './business-interiors';

/** Visual dressing stays on walls or inside existing furniture collision footprints. */
function interiorKit(parent: THREE.Object3D) {
  const group = new THREE.Group(); group.name = 'Dakar authored interior details'; parent.add(group);
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const material = (role: string, color: string) => {
    const key = `${role}:${color}`;
    if (!materials.has(key)) { const m = new THREE.MeshStandardMaterial({ color, roughness: role === 'metal' ? .3 : role === 'paint' ? .48 : .83, metalness: role === 'metal' ? .72 : 0 }); m.userData.materialRole = role; materials.set(key, m); }
    return materials.get(key)!;
  };
  const shape = (geo: THREE.BufferGeometry, p: number[], s: number[], role: string, color: string, rotation = 0) => {
    const mesh = new THREE.Mesh(geo, material(role, color)); mesh.position.set(p[0],p[1],p[2]); mesh.scale.set(s[0],s[1],s[2]); mesh.rotation.y = rotation; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.materialRole = role; group.add(mesh); return mesh;
  };
  const box = (p: number[], s: number[], role: string, color: string, radius = .025) => shape(new RoundedBoxGeometry(1,1,1,2,radius),p,s,role,color);
  const cylinder = (p: number[], radius: number, h: number, role: string, color: string, top = radius) => shape(new THREE.CylinderGeometry(top,radius,h,16),p,[1,1,1],role,color);
  const cup = (x: number,y: number,z: number) => { cylinder([x,y+.012,z],.105,.024,'paint','#ded8c7'); cylinder([x,y+.075,z],.055,.12,'paint','#c4b79d',.067); cylinder([x,y+.138,z],.056,.006,'paint','#493a2e'); const handle=shape(new THREE.TorusGeometry(.039,.011,6,12),[x+.065,y+.079,z],[1,1,1],'paint','#c4b79d');handle.rotation.y=Math.PI/2; };
  const books = (x: number,y: number,z: number) => { ['#6e7c73','#a28b6f','#7a5553'].forEach((color,i)=>{box([x,y+i*.035,z],[.3,.032,.22],'fabric',color);box([x+.005,y+i*.035+.002,z+.112],[.26,.023,.008],'paint','#c9c0ac');}); };
  const lamp = (x: number,z: number,y = .6) => { cylinder([x,y+.035,z],.13,.035,'metal','#85735e');cylinder([x,y+.21,z],.018,.36,'metal','#85735e'); cylinder([x,y+.45,z],.18,.27,'fabric','#ded5c0',.12); cylinder([x,y+.584,z],.115,.009,'paint','#f0debb'); };
  const art = (x:number,y:number,z:number,w=.85,h=.95) => {box([x,y,z],[w,h,.07],'wood','#78634c');box([x,y,z+.041],[w-.09,h-.09,.015],'fabric','#d4c9ac'); const disc=shape(new THREE.CircleGeometry(.22,24),[x+w*.1,y+h*.09,z+.053],[1,1,1],'paint','#aa755b');disc.scale.setScalar(w);box([x-w*.14,y-h*.13,z+.057],[w*.19,h*.4,.009],'paint','#61756b');box([x+w*.11,y-h*.31,z+.057],[w*.5,h*.06,.009],'paint','#746650');};
  const finish = () => {
    // Consolidate the static dressing into one draw per material role/color.
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>(); group.updateMatrixWorld(true);
    for (const child of [...group.children]) { if (!(child instanceof THREE.Mesh)) continue; child.updateMatrix(); const source=child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone(); const geo=source.applyMatrix4(child.matrix);const m=child.material as THREE.Material;if(!batches.has(m))batches.set(m,[]);batches.get(m)!.push(geo);child.geometry.dispose();group.remove(child); }
    for(const [m,geos] of batches) {const merged=mergeGeometries(geos,false);if(merged){const mesh=new THREE.Mesh(merged,m);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.materialRole=m.userData.materialRole;group.add(mesh);}geos.forEach(g=>g.dispose());}
    return group;
  };
  return {group,box,cylinder,shape,cup,books,lamp,art,finish};
}

/** The permanent bed footprint is x:0..3 / y:0..4 on the saved furnishing grid. */
export function addDakarHomeDetails(parent: THREE.Object3D, sleeping = true) {
  const k=interiorKit(parent), {box,cylinder,shape}=k;
  if(sleeping) {
    // Dress the interactive branch bed without replacing its picking mesh or
    // the mattress height used by the sleep/stand animation transitions.
    box([-3.5,.75,-4.54],[2.6,.56,.06],'fabric','#777a70',.07);
    box([-3.5,.856,-2.86],[2.45,.06,2.25],'fabric','#a5afa7',.07);
    box([-3.5,.897,-3.67],[2.45,.055,.3],'fabric','#b7bdb0',.06);
    for(const x of [-4.09,-2.91]) {const pillow=box([x,.94,-4.15],[1,.16,.58],'fabric','#dfdace',.15);pillow.rotation.y=x< -3.5?-.06:.06;}
    for(let i=0;i<9;i++)box([-4.5+i*.25,.891,-2.07],[.012,.006,.6],'fabric','#7d8c81');
    box([-1.78,.38,-4],[.55,.7,.63],'wood','#9c8466');box([-1.78,.54,-3.67],[.49,.19,.025],'paint','#999f95');box([-1.78,.27,-3.67],[.49,.24,.025],'paint','#999f95');cylinder([-1.78,.55,-3.64],.025,.025,'metal','#b5a17e');k.lamp(-1.78,-4,.76);
  }
  // Kitchen worktop, cabinet fronts, sink and breakfast preparation, within fridge zone.
  const kitchenStart=k.group.children.length;
  box([2.48,.46,-4.42],[1.8,.9,.88],'wood','#9b866a');box([2.48,.94,-4.42],[1.88,.09,.97],'stone','#d4cdbb');
  for(const x of [1.94,2.51,3.06]){box([x,.49,-3.966],[.52,.75,.035],'paint','#7d8c81');box([x,.75,-3.936],[.18,.025,.025],'metal','#aca389');}
  box([1.99,1.002,-4.44],[.65,.012,.57],'metal','#817f72');box([1.99,1.009,-4.44],[.49,.009,.4],'metal','#585e58');
  cylinder([1.99,1.13,-4.73],.021,.28,'metal','#b1b4a5');box([1.99,1.27,-4.62],[.04,.04,.23],'metal','#b1b4a5');
  box([2.94,1.005,-4.43],[.55,.025,.58],'metal','#343d3b');for(const x of [2.79,3.07]){const ring=shape(new THREE.TorusGeometry(.095,.012,6,16),[x,1.03,-4.43],[1,1,1],'metal','#878b7f');ring.rotation.x=Math.PI/2;}
  box([2.47,1.27,-4.91],[2.05,.54,.02],'stone','#c5c4b5');box([2.49,1.96,-4.69],[1.94,.68,.39],'paint','#d7d2c4');for(const x of [2.02,2.96])box([x,1.94,-4.48],[.026,.22,.025],'metal','#867963');
  for(const mesh of k.group.children.slice(kitchenStart)) mesh.position.x+=.6;
  // Bathroom vanity and a wall of small ceramic tiles behind the existing shower.
  box([-4.63,.55,2.36],[.65,.87,.75],'wood','#8b7961');box([-4.63,1.005,2.36],[.72,.08,.82],'stone','#d1ccbd');
  const basin=shape(new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),[-4.63,1.04,2.36],[.28,.14,.31],'paint','#e4e0d6');basin.rotation.z=Math.PI;
  box([-4.925,1.64,2.35],[.035,.87,.65],'metal','#aca895');box([-4.9,1.64,2.35],[.012,.76,.55],'glass','#8d9c95');
  for(let row=0;row<5;row++)for(let col=0;col<7;col++)box([-4.938,.28+row*.4,2.08+col*.4],[.025,.38,.38],'stone',row%2?'#b9bbaa':'#c7c8ba',.005);
  k.art(.05,1.7,-4.91,1.3,.95);k.art(-1.45,1.7,-4.91,.7,.95);
  // Recessed window frames, sills and curtains add depth to the original wall panels.
  for(const x of [-2.4,1.6]) {
    for(const side of [-1,1]){box([x+side*.73,1.55,-4.86],[.07,1.32,.15],'wood','#a18c71');box([x+side*.93,1.59,-4.79],[.25,1.54,.16],'fabric','#c4c0b0');}
    for(const y of [.91,2.19])box([x,y,-4.84],[1.57,.07,.19],'wood','#a18c71');box([x,1.55,-4.82],[.045,1.22,.05],'wood','#d4d0c2');box([x,1.55,-4.81],[1.4,.045,.05],'wood','#d4d0c2');box([x,.875,-4.78],[1.73,.065,.34],'stone','#d9d2c2');
  }
  return k.finish();
}

export function addDakarVenueDetails(parent: THREE.Object3D,room: BusinessInterior) {
  const k=interiorKit(parent);
  for(const f of room.fixtures) {
    const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    if(f.kind==='table'){k.cup(x-.2,.82,z+.09);k.books(x+.2,.82,z-.12);k.cylinder([x,.86,z-.25],.07,.13,'paint','#a69478');}
    if(f.kind==='counter'){k.box([x-f.w*.2,1.1,z],[.45,.055,.3],'wood','#b29a77');k.cup(x-f.w*.2,1.13,z);k.box([x,1.14,z-.13],[.3,.2,.27],'metal','#788078');k.cylinder([x,1.27,z-.13],.095,.025,'metal','#a6aa9e');}
    if(f.kind==='desk'){k.books(x-f.w*.27,.84,z);k.cup(x+f.w*.27,.83,z);k.box([x,.825,z+.15],[.53,.018,.19],'paint','#acb0a4');}
    if(f.kind==='shelf'&&!['book-cafe','street-kitchen','juice-bar','dibiterie','garden-club','sandaga-market','record-shop','craft-house','fish-market'].includes(room.id)){for(let row=0;row<3;row++)k.books(x+f.w*.26,.43+row*.41,z+.03);}
    if(f.kind==='sofa'){for(const side of [-1,1]){const pillow=k.box([x+side*f.w*.24,.62,z+.1],[Math.min(.48,f.w*.23),.35,.19],'fabric',side===1?'#a78c6d':'#788779',.12);pillow.rotation.z=side*.13;}}
    if(f.kind==='rack'){for(let i=0;i<5;i++){const px=x-f.w*.29+i*f.w*.145;k.box([px,1.12,z+.102],[.015,.64,.008],'fabric','#c9bfa7');}}
    if(f.kind==='basin'){k.box([x,1.12,z-.25],[f.w*.75,.13,.1],'metal','#b5b4a9');for(const side of [-1,1])k.cylinder([x+side*.22,1.15,z-.24],.03,.1,'metal','#b5b4a9');}
  }
  // Wall mounted lights and skirting never narrow an existing activity aisle.
  for(const x of [-room.width*.33,room.width*.33]) {k.box([x,1.65,-room.depth/2+.12],[.16,.33,.14],'metal','#847762');k.box([x,1.65,-room.depth/2+.21],[.12,.26,.09],'paint','#e0d6bc');}
  k.box([0,.09,-room.depth/2+.13],[room.width,.18,.08],'wood','#8c7b64');k.box([-room.width/2+.12,.09,0],[.08,.18,room.depth],'wood','#8c7b64');
  if(room.id==='cafe') addTerangaCafeDressing(k,room);
  if(room.id==='book-cafe') addBaobabBookshopDressing(k,room);
  if(room.id==='street-kitchen') addStreetKitchenDressing(k,room);
  if(room.id==='juice-bar') addBissapBarDressing(k,room);
  if(room.id==='la-pointe') addCoastalRestaurantDressing(k,room);
  if(room.id==='beach-club') addCornicheClubDressing(k,room);
  if(room.id==='dibiterie') addDibiterieDressing(k,room);
  if(room.id==='business-cafe') addPlateauCafeDressing(k,room);
  if(room.id==='garden-club') addGardenClubDressing(k,room);
  if(room.id==='wave') addWaveServiceDressing(k,room);
  if(room.id==='salon') addSalonDressing(k,room);
  if(room.id==='sandaga-market') addSandagaMarketDressing(k,room);
  if(room.id==='fashion') addFashionAtelierDressing(k,room);
  if(room.id==='record-shop') addRecordShopDressing(k,room);
  if(room.id==='craft-house') addCraftHouseDressing(k,room);
  if(room.id==='furniture') addFurnitureShowroomDressing(k,room);
  if(room.id==='ocean-photo') addOceanPhotoDressing(k,room);
  if(room.id==='fish-market') addFishMarketDressing(k,room);
  return k.finish();
}

function addFishMarketDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const blue='#347b88',deep='#305465',ice='#dcebe5',wood='#8a6848',silver='#9bb5b3',coral='#c5765c';
  // Washable tile wall and a simple fishing motif.
  for(let i=0;i<20;i++)for(let j=0;j<3;j++)box([-room.width/2+.32+i*.59,.6+j*.3,back+.11],[.56,.27,.035],'paint',(i+j)%5===0?blue:ice,.004);
  for(let i=0;i<16;i++)for(let j=0;j<6;j++)box([left+.12,.3+j*.3,-room.depth/2+.32+i*.59],[.035,.27,.56],'paint',(i+j)%6===0?blue:ice,.004);
  // Flat ceramic tiles remain visually and physically below the player.
  for(let i=0;i<room.width*2;i++)for(let j=0;j<room.depth*2;j++)box([left+.25+i*.5,.005,back+.25+j*.5],[.48,.01,.48],'paint',(i+j)%7===0?'#c8ddda':'#e4eeea',.002);
  for(const z of [-2.7,0,2.7]){box([left+.13,1.65,z],[.05,.9,1.2],'wood',wood);box([left+.17,1.65,z],[.02,.8,1.1],'paint',ice);const fish=shape(new THREE.SphereGeometry(.18,12,8),[left+.2,1.65,z],[.08,.55,1.9],'paint',blue);fish.rotation.x=.08;box([left+.21,1.65,z+.34],[.015,.15,.12],'paint',deep,.003);}
  // Iced fish trays sit within the existing display-table footprints.
  for(const f of room.fixtures.filter(v=>v.kind==='fish')){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    box([x,.64,z],[f.w*.8,.13,f.d*.72],'wood',wood);for(const side of [-1,1])box([x+side*f.w*.34,.3,z],[.1,.6,f.d*.6],'wood',wood);
    box([x,.73,z],[f.w*.72,.08,f.d*.62],'paint',ice);
    // Three staggered layers: contrasting backs, fins, eyes and forked tails.
    for(let layer=0;layer<3;layer++)for(let i=0;i<12-layer*3;i++){
      const col=i%4,row=Math.floor(i/4),scale=[.72,.88,1.05,1.17][(i+layer)%4];
      const px=x-f.w*.3+col*f.w*.2+(layer%2)*.11,pz=z-.3+row*.3+(layer%2)*.05,y=.83+layer*.12;
      const color=[silver,'#6f93a0','#c88e79','#829b79','#c6c9b7','#b98a72'][(i+layer*2)%6];
      const body=shape(new THREE.SphereGeometry(.14,16,10),[px,y,pz],[.63*scale,.48*scale,1.3*scale],'paint',color);body.rotation.y=(i%3-1)*.12;
      shape(new THREE.SphereGeometry(.115,12,8),[px,y+.045*scale,pz],[.65*scale,.22*scale,1.35*scale],'paint',i%2?deep:'#60818a');
      const fin=shape(new THREE.ConeGeometry(.07*scale,.13*scale,3),[px,y+.085*scale,pz],[1,.5,1],'paint',deep);fin.rotation.x=.3;
      for(const side of [-1,1]){const tail=shape(new THREE.ConeGeometry(.065*scale,.14*scale,3),[px+side*.055*scale,y,pz+.22*scale],[1,.4,1],'paint',color);tail.rotation.x=Math.PI/2;tail.rotation.z=side*.45;}
      shape(new THREE.SphereGeometry(.018,8,6),[px+.07*scale,y+.055*scale,pz-.12*scale],[1,1,1],'paint',deep);
      shape(new THREE.SphereGeometry(.007,6,4),[px+.082*scale,y+.061*scale,pz-.13*scale],[1,1,1],'paint',ice);
    }
  }
  const shelf=room.fixtures.find(v=>v.kind==='shelf');
  if(shelf){const x=shelf.x+shelf.w/2-room.width/2,z=shelf.y+shelf.d/2-room.depth/2;
    // A shallow open-top crustacean tank replaces the shelf, within its collision area.
    box([x,.32,z],[shelf.w*.8,.62,shelf.d*.65],'paint',deep);
    box([x,.65,z],[shelf.w*.76,.035,shelf.d*.61],'paint','#6eafb2');
    for(let i=0;i<4;i++){const px=x-shelf.w*.27+i*shelf.w*.18,pz=z+(i%2?-.12:.12);
      shape(new THREE.SphereGeometry(.12,10,6),[px,.72,pz],[1,.42,.75],'paint',coral);
      for(const side of [-1,1]){const claw=shape(new THREE.SphereGeometry(.06,8,6),[px+side*.15,.72,pz+.08],[1,.5,.7],'paint',coral);claw.rotation.y=side*.4;}
    }
  }
  const produce=room.fixtures.find(v=>v.kind==='produce');
  if(produce){const x=produce.x+produce.w/2-room.width/2,z=produce.y+produce.d/2-room.depth/2;for(let i=0;i<6;i++)shape(new THREE.SphereGeometry(.1,8,6),[x-.5+(i%3)*.4,.95,z-.16+Math.floor(i/3)*.3],[1,.9,1],'paint',i%2?'#d2b452':'#6c8d5a');}
}

function addOceanPhotoDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const ocean='#376f79', deep='#294756', sand='#e5d2ab', coral='#c87d65', charcoal='#303b40';
  box([0,.4,back+.11],[room.width-.2,.68,.04],'paint',ocean);box([left+.11,.4,0],[.04,.68,room.depth-.2],'paint',ocean);
  // Original framed coast studies: sea, sand and a small pirogue silhouette.
  for(const [z,color] of [[-2.7,coral],[0,sand],[2.7,coral]] as const){
    box([left+.13,1.66,z],[.05,1.1,1.5],'wood','#674d3e');box([left+.17,1.66,z],[.02,.99,1.39],'paint',sand);
    box([left+.19,1.49,z],[.015,.31,1.28],'paint',ocean);box([left+.2,1.4,z],[.015,.06,1.28],'paint',deep);
    const sun=shape(new THREE.CircleGeometry(.14,20),[left+.2,1.91,z+.32],[1,1,1],'paint',color);sun.rotation.y=Math.PI/2;
    box([left+.21,1.59,z-.25],[.015,.06,.42],'paint',deep,.005);
  }
  const camera=room.fixtures.find(v=>v.kind==='camera');
  if(camera){const x=camera.x+camera.w/2-room.width/2,z=camera.y+camera.d/2-room.depth/2;
    box([x,1.55,z],[.42,.27,.25],'metal',charcoal,.025);
    const lens=shape(new THREE.CylinderGeometry(.11,.11,.18,20),[x,1.55,z+.18],[1,1,1],'metal',charcoal);lens.rotation.x=Math.PI/2;
    const glass=shape(new THREE.CircleGeometry(.08,20),[x,1.55,z+.28],[1,1,1],'paint',ocean);
    for(const side of [-1,1]){const leg=box([x+side*.15,.42,z],[.035,.8,.035],'metal',charcoal);leg.rotation.z=side*.25;}glass.receiveShadow=true;
  }
  const desk=room.fixtures.find(v=>v.kind==='desk');
  if(desk){const x=desk.x+desk.w/2-room.width/2,z=desk.y+desk.d/2-room.depth/2;for(let i=0;i<3;i++){box([x+.35+i*.18,.84,z+.12],[.15,.015,.18],'paint',[sand,coral,ocean][i],.002);}}
  box([.1,.015,2.6],[2.3,.018,1.1],'fabric',sand,.005);for(let i=0;i<6;i++)box([-.8+i*.36,.028,2.6],[.04,.008,1],'fabric',i%2?ocean:coral,.002);
}

function addFurnitureShowroomDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const forest='#486b5d',clay='#b86e55',sand='#e9d7b4',gold='#c9a35f',wood='#79573e';
  box([0,.39,back+.11],[room.width-.2,.66,.04],'paint',forest);
  box([left+.11,.39,0],[.04,.66,room.depth-.2],'paint',forest);
  // Framed textile studies and woven trays give the displays a residential context.
  for(const [z,color] of [[-2.7,clay],[0,gold],[2.7,forest]] as const){
    box([left+.13,1.65,z],[.05,1.05,1.3],'wood',wood);box([left+.17,1.65,z],[.02,.94,1.19],'fabric',sand);
    for(let row=0;row<3;row++)for(let i=0;i<4;i++){const d=box([left+.19,1.4+row*.24,z-.38+i*.25],[.015,.14,.14],'fabric',(row+i)%2?color:forest,.003);d.rotation.x=Math.PI/4;}
  }
  // Rugs are flat and do not change existing furniture collision or shopping targets.
  for(const f of room.fixtures.filter(v=>v.kind==='sofa'||v.kind==='bed')){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    box([x,.013,z],[f.w*.95,.016,f.d*.95],'fabric',sand,.005);
    for(let i=0;i<5;i++)box([x-f.w*.36+i*f.w*.18,.026,z],[.035,.008,f.d*.8],'fabric',i%2?forest:clay,.002);
  }
  const table=room.fixtures.find(v=>v.kind==='table');
  if(table){const x=table.x+table.w/2-room.width/2,z=table.y+table.d/2-room.depth/2;cylinder([x+.35,.9,z],.1,.16,'stone',clay,.07);shape(new THREE.SphereGeometry(.13,8,6),[x+.35,1.07,z],[.7,1,.7],'paint',forest);}
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;for(let i=0;i<3;i++)box([x-.55+i*.3,1.11,z+.12],[.23,.035,.2],'fabric',[sand,clay,forest][i],.006);}
}

function addCraftHouseDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const clay='#b5684b', ochre='#d0a35e', indigo='#385b6d', cream='#ecd8b5',wood='#79533b';
  box([0,.4,back+.11],[room.width-.2,.68,.04],'paint',clay);
  box([left+.11,.4,0],[.04,.68,room.depth-.2],'paint',clay);
  // Wheel-thrown forms, sized to their existing display-table footprints.
  const vase=(x:number,y:number,z:number,color:string,scale:number)=>{
    const points=[[0,0],[.13,0],[.2,.09],[.22,.26],[.17,.39],[.1,.49],[.12,.53]].map(([r,h])=>new THREE.Vector2(r*scale,h*scale));
    shape(new THREE.LatheGeometry(points,20),[x,y,z],[1,1,1],'stone',color);
    cylinder([x,y+.25*scale,z],.21*scale,.025,'paint',cream,.21*scale);
  };
  for(const [idx,f] of room.fixtures.filter(v=>v.kind==='pottery').entries()){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    box([x,.67,z],[f.w*.8,.12,f.d*.7],'wood',wood);for(const side of [-1,1])box([x+side*f.w*.34,.33,z],[.12,.65,f.d*.6],'wood',wood);
    for(let i=0;i<4;i++)vase(x-f.w*.28+i*f.w*.19,.74,z+(i%2?-.2:.2),[clay,ochre,indigo,clay][(i+idx)%4],.8+(i%2)*.25);
  }
  const shelf=room.fixtures.find(v=>v.kind==='shelf');
  if(shelf){const x=shelf.x+shelf.w/2-room.width/2,z=shelf.y+shelf.d/2-room.depth/2;
    for(let row=0;row<3;row++){const y=.35+row*.4;box([x,y,z],[shelf.w*.8,.07,.42],'wood',wood);for(let i=0;i<4;i++)vase(x-shelf.w*.27+i*shelf.w*.18,y+.04,z,[clay,ochre,indigo,cream][(i+row)%4],.48);}
    for(const side of [-1,1])box([x+side*shelf.w*.38,.8,z],[.07,1.1,.4],'wood',wood);
  }
  // Woven circular pieces introduce natural fibres and colour on the walls.
  for(const [z,r] of [[-2.7,.42],[0,.48],[2.7,.38]] as const){
    const disc=shape(new THREE.CircleGeometry(r,32),[left+.13,1.65,z],[1,1,1],'fabric',cream);disc.rotation.y=Math.PI/2;
    for(const [radius,color] of [[r*.8,clay],[r*.55,indigo],[r*.3,ochre]] as const){const ring=shape(new THREE.RingGeometry(radius-.035,radius,32),[left+.15,1.65,z],[1,1,1],'fabric',color);ring.rotation.y=Math.PI/2;}
  }
}

function addRecordShopDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const navy='#263f4c', teal='#3c807d', coral='#c46e56', gold='#d2a44e', cream='#e9d6b5', wood='#80573b';
  box([0,.4,back+.11],[room.width-.2,.68,.04],'paint',navy);
  box([left+.11,.4,0],[.04,.68,room.depth-.2],'paint',navy);
  const covers=[coral,teal,gold,cream,navy,'#a06a83'];
  for(const f of room.fixtures.filter(v=>v.kind==='shelf')){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    box([x,.45,z],[f.w*.78,.85,f.d*.55],'wood',wood);
    for(let i=0;i<12;i++){const px=x-f.w*.31+i*f.w*.056;box([px,.97,z],[.12,.42,.4],'fabric',covers[i%covers.length],.004);}
    box([x,.82,z+f.d*.27],[f.w*.8,.12,.06],'wood',wood);
  }
  // Framed record sleeves and vinyl discs are original graphic objects.
  for(const [z,color] of [[-2.6,coral],[0,teal],[2.6,gold]] as const){
    box([left+.13,1.65,z],[.05,1.16,1.16],'wood',wood);box([left+.17,1.65,z],[.02,1.05,1.05],'paint',color);
    const disc=shape(new THREE.CircleGeometry(.34,32),[left+.19,1.65,z],[1,1,1],'paint','#22292b');disc.rotation.y=Math.PI/2;
    const label=shape(new THREE.CircleGeometry(.12,24),[left+.2,1.65,z],[1,1,1],'paint',cream);label.rotation.y=Math.PI/2;
  }
  const desk=room.fixtures.find(v=>v.kind==='desk');
  if(desk){const x=desk.x+desk.w/2-room.width/2,z=desk.y+desk.d/2-room.depth/2;
    box([x+.4,.86,z+.16],[.62,.09,.48],'metal','#343b3c');cylinder([x+.4,.92,z+.16],.19,.025,'paint','#1d2528');cylinder([x+.4,.94,z+.16],.055,.01,'paint',gold);
    box([x+.65,.96,z+.14],[.04,.035,.3],'metal',cream);
  }
  box([0,.015,2.6],[2.4,.018,1.2],'fabric',coral,.005);for(let i=0;i<7;i++)box([-.96+i*.32,.028,2.6],[.045,.008,1.05],'fabric',i%2?navy:cream,.002);
}

function addFashionAtelierDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const indigo='#284e5a', rust='#bc624d', gold='#d4a64f', cream='#ead8b6', green='#537b68',wood='#78523d';
  box([0,.42,back+.11],[room.width-.2,.72,.04],'paint',green);
  box([left+.11,.42,0],[.04,.72,room.depth-.2],'paint',green);
  // Framed patterned textiles, authored as layered fabric rather than borrowed imagery.
  for(const [z,base] of [[-2.7,indigo],[0,rust],[2.7,gold]] as const){
    box([left+.13,1.65,z],[.05,1.2,1.35],'wood',wood);box([left+.17,1.65,z],[.02,1.1,1.25],'fabric',base);
    for(let row=0;row<4;row++)for(let i=0;i<5;i++){const diamond=box([left+.19,1.27+row*.24,z-.48+i*.24],[.015,.13,.13],'fabric',(i+row)%2?cream:green,.003);diamond.rotation.x=Math.PI/4;}
  }
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;
    // Folded fabric, thread spools and a compact sewing machine.
    for(let i=0;i<3;i++)box([x-.6,1.1+i*.055,z],[.45,.05,.32],'fabric',[indigo,gold,rust][i],.01);
    for(let i=0;i<4;i++)cylinder([x-.08+i*.15,1.18,z+.1],.045,.12,'paint',[cream,rust,gold,indigo][i]);
    box([x+.58,1.2,z-.08],[.48,.22,.25],'paint',cream,.025);box([x+.7,1.37,z-.08],[.18,.18,.25],'paint',cream,.02);box([x+.48,1.12,z+.08],[.4,.035,.16],'metal','#6d7371');
  }
  box([0,.015,2.8],[2.4,.018,1.1],'fabric',cream,.005);for(let i=0;i<7;i++)box([-.96+i*.32,.028,2.8],[.045,.008,1.02],'fabric',i%2?indigo:rust,.002);
  for(const x of [-2.5,2.5]){cylinder([x,2.45,-.4],.015,.38,'metal',gold);cylinder([x,2.18,-.4],.25,.2,'fabric',cream,.12);}
}

function addSandagaMarketDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const wood='#805337', straw='#d4a865', rust='#b8583c', teal='#267b7c', cream='#ecd7ac', green='#638449';
  // Market tables and shallow woven baskets remain inside the produce footprints.
  for(const [idx,f] of room.fixtures.filter(v=>v.kind==='produce').entries()) {const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    box([x,.67,z],[f.w*.8,.12,f.d*.76],'wood',wood);
    for(const side of [-1,1])box([x+side*f.w*.34,.33,z],[.12,.65,f.d*.65],'wood',wood);
    for(let j=0;j<3;j++){const bx=x-f.w*.26+j*f.w*.26;cylinder([bx,.77,z],.29,.13,'wood',straw,.34);
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7;shape(new THREE.SphereGeometry(.11,10,8),[bx+Math.cos(a)*.17,.91,z+Math.sin(a)*.17],[1,.85,1],'paint',[rust,goldColor(idx),green][j]);}
    }
  }
  function goldColor(i:number){return i%2?'#d8aa45':'#e5c15e';}
  const shelf=room.fixtures.find(v=>v.kind==='shelf');
  if(shelf){const x=shelf.x+shelf.w/2-room.width/2,z=shelf.y+shelf.d/2-room.depth/2;
    for(let row=0;row<3;row++){const y=.35+row*.4;box([x,y,z],[shelf.w*.8,.07,.42],'wood',wood);for(let i=0;i<5;i++){const px=x-shelf.w*.3+i*shelf.w*.15;cylinder([px,y+.14,z],.11,.23,'paint',[rust,straw,green,teal,cream][(i+row)%5],.09);cylinder([px,y+.27,z],.09,.025,'wood',wood);}}
    for(const side of [-1,1])box([x+side*shelf.w*.38,.8,z],[.07,1.1,.4],'wood',wood);
  }
  // Textile-inspired wall panels bring the cloth stall's colours into the room.
  box([0,.38,back+.11],[room.width-.2,.65,.04],'paint',rust);
  for(const z of [-2.7,0,2.7]){box([left+.13,1.65,z],[.05,1.05,1.2],'wood',wood);box([left+.17,1.65,z],[.02,.95,1.1],'fabric',cream);for(let i=0;i<5;i++)for(let j=0;j<3;j++){const diamond=box([left+.19,1.4+j*.23,z-.4+i*.2],[.014,.12,.12],'fabric',(i+j)%2?teal:rust,.002);diamond.rotation.x=Math.PI/4;}}
}

function addSalonDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const plum='#75445c', rose='#c98591', cream='#f2dfd5', brass='#b99962', dark='#40343c';
  box([0,.43,back+.11],[room.width-.2,.74,.04],'paint',rose);
  box([left+.11,.43,0],[.04,.74,room.depth-.2],'paint',rose);
  // Upholstered styling chairs sit within the original chair collision zones.
  for(const f of room.fixtures.filter(v=>v.kind==='chair')) {const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    cylinder([x,.06,z],.4,.07,'metal',brass);cylinder([x,.28,z],.08,.42,'metal',brass);
    box([x,.53,z],[.8,.18,.72],'fabric',plum,.09);box([x,.92,z-.3],[.8,.75,.17],'fabric',plum,.1);
    for(const side of [-1,1]){box([x+side*.43,.67,z],[.09,.1,.65],'fabric',dark,.03);box([x+side*.43,.55,z],[.06,.25,.06],'metal',brass);}
  }
  // Framed hairstyle-inspired silhouettes and product shelves.
  for(const z of [-2.6,0,2.6]){
    box([left+.13,1.65,z],[.05,1.05,1.2],'metal',brass);box([left+.17,1.65,z],[.02,.94,1.09],'paint',cream);
    const head=shape(new THREE.CircleGeometry(.22,20),[left+.2,1.72,z],[1,1,1],'paint',plum);head.rotation.y=Math.PI/2;
    box([left+.21,1.45,z],[.015,.2,.32],'paint',rose,.02);
  }
  for(const x of [-3.5,3.5]){box([x,1.25,back+.25],[1.25,.06,.28],'wood',brass);for(let i=0;i<4;i++){const px=x-.45+i*.3;cylinder([px,1.4,back+.27],.07,.25,'paint',i%2?cream:plum,.055);cylinder([px,1.54,back+.27],.04,.04,'metal',brass);}}
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;for(let i=0;i<4;i++)cylinder([x-.55+i*.28,1.22,z],.07,.23,'paint',i%2?rose:cream,.05);}
  box([0,.015,2.6],[2.4,.018,1.15],'fabric',cream,.005);for(let i=0;i<6;i++)box([-.9+i*.36,.028,2.6],[.04,.008,1.02],'fabric',i%2?rose:plum,.002);
}

function addWaveServiceDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const blue='#157da1', deep='#254b68', aqua='#75c8d1', white='#e8f1ed', gold='#dfb654';
  // A customer-facing service wall with a simple, locally authored wave motif.
  box([0,.42,back+.11],[room.width-.2,.74,.04],'paint',blue);
  box([left+.11,.42,0],[.04,.74,room.depth-.2],'paint',blue);
  for(const z of [-2.7,0,2.7]){
    box([left+.13,1.6,z],[.05,1,1.38],'wood',deep);box([left+.17,1.6,z],[.02,.9,1.28],'paint',white);
    for(let i=0;i<5;i++){const h=.12+i*.065;box([left+.19,1.39+h/2,z-.5+i*.23],[.016,h,.12],'paint',i%2?blue:aqua,.008);}
    const circle=shape(new THREE.CircleGeometry(.11,20),[left+.2,1.84,z+.32],[1,1,1],'paint',gold);circle.rotation.y=Math.PI/2;
  }
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;
    box([x+.5,1.18,z],[.28,.16,.22],'paint',deep);box([x+.5,1.27,z],[.2,.025,.14],'paint',aqua);
    for(let i=0;i<3;i++)box([x-.5+i*.22,1.1,z+.12],[.16,.025,.21],'paint',i%2?white:aqua,.004);
  }
  const desk=room.fixtures.find(v=>v.kind==='desk');
  if(desk){const x=desk.x+desk.w/2-room.width/2,z=desk.y+desk.d/2-room.depth/2;
    box([x+.55,.84,z],[.3,.025,.22],'paint',white);box([x+.55,.86,z],[.19,.01,.04],'paint',blue,.002);
  }
  // A flat waiting-area mat preserves the walkable floor.
  box([1.1,.015,2.4],[2.5,.018,1.2],'fabric',white,.005);
  for(let i=0;i<6;i++)box([.15+i*.36,.028,2.4],[.045,.008,1.08],'fabric',i%2?blue:aqua,.002);
}

function addGardenClubDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const wood='#855e40', soil='#513d2e', green='#4e7952', pale='#91a965', terracotta='#b87954', cream='#e7dab9';
  // Raised beds live entirely inside the pre-existing planter footprints.
  for(const [index,f] of room.fixtures.filter(v=>v.kind==='planter').entries()){
    const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    box([x,.32,z],[f.w*.78,.6,f.d*.72],'wood',wood);box([x,.64,z],[f.w*.7,.04,f.d*.64],'stone',soil);
    for(let i=0;i<6;i++){const px=x-f.w*.27+(i%3)*f.w*.27,pz=z-.25+Math.floor(i/3)*.5;
      for(let n=0;n<4;n++){const a=n*Math.PI/2;const leaf=shape(new THREE.SphereGeometry(.17,8,6),[px+Math.cos(a)*.1,.8+(n%2)*.06,pz+Math.sin(a)*.1],[.5,1.4,.7],'paint',(i+n+index)%2?green:pale);leaf.rotation.z=Math.cos(a)*.5;}
      if(i%2===0)shape(new THREE.SphereGeometry(.08,8,6),[px,1.02,pz],[1,1,1],'paint',index%2?'#d4a44a':'#cd7768');
    }
  }
  const shelf=room.fixtures.find(v=>v.kind==='shelf');
  if(shelf){const x=shelf.x+shelf.w/2-room.width/2,z=shelf.y+shelf.d/2-room.depth/2;
    for(let row=0;row<3;row++){const y=.35+row*.4;box([x,y,z],[shelf.w*.8,.07,.42],'wood',wood);for(let i=0;i<5;i++){const px=x-shelf.w*.3+i*shelf.w*.15;cylinder([px,y+.13,z],.11,.2,'stone',terracotta,.14);shape(new THREE.SphereGeometry(.13,8,6),[px,y+.31,z],[.8,1.1,.8],'paint',i%2?green:pale);}}
    for(const side of [-1,1])box([x+side*shelf.w*.38,.8,z],[.06,1.1,.4],'wood',wood);
  }
  // Botanical prints and an unobtrusive terracotta wall band.
  box([0,.36,back+.11],[room.width-.2,.62,.04],'paint','#b98668');
  for(const z of [-2.7,0,2.7]){box([left+.13,1.65,z],[.05,1.05,1.2],'wood',wood);box([left+.17,1.65,z],[.02,.95,1.1],'paint',cream);box([left+.19,1.6,z],[.014,.65,.025],'paint',green);for(const side of [-1,1])for(let i=0;i<2;i++){const leaf=shape(new THREE.SphereGeometry(.14,8,6),[left+.2,1.43+i*.23,z+side*.14],[.08,1,.5],'paint',i%2?green:pale);leaf.rotation.x=side*.7;}}
}

function addPlateauCafeDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const forest='#315750', gold='#c6a05c', clay='#a96048', cream='#eadbc0', dark='#443c36';
  // Low paneling, framed city silhouettes and warm brass accents.
  box([0,.4,back+.11],[room.width-.2,.7,.04],'paint',forest);
  box([left+.11,.4,0],[.04,.7,room.depth-.2],'paint',forest);
  for(const z of [-2.8,-.1,2.6]){
    box([left+.13,1.65,z],[.05,1.05,1.55],'wood',dark);
    box([left+.17,1.65,z],[.02,.94,1.44],'paint',cream);
    for(let i=0;i<7;i++){const h=.16+(i%3)*.12;box([left+.19,1.37+h/2,z-.59+i*.19],[.015,h,.14],'paint',i%2?forest:clay,.002);}
    const sun=shape(new THREE.CircleGeometry(.16,20),[left+.2,1.88,z+.28],[1,1,1],'paint',gold);sun.rotation.y=Math.PI/2;
  }
  // Flat woven lounge rug; it does not alter pathfinding.
  box([1.2,.015,2.45],[2.8,.02,1.5],'fabric','#c29a72',.006);
  for(let i=0;i<7;i++)box([.1+i*.36,.029,2.45],[.035,.008,1.3],'fabric',i%2?forest:cream,.002);
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;
    box([x+.35,1.25,z-.12],[.42,.4,.32],'metal',dark);box([x+.35,1.32,z+.06],[.3,.2,.04],'metal',gold);
    for(let i=0;i<3;i++)cylinder([x-.45+i*.22,1.15,z+.1],.07,.12,'paint',cream,.09);
  }
  const desk=room.fixtures.find(v=>v.kind==='desk');
  if(desk){const x=desk.x+desk.w/2-room.width/2,z=desk.y+desk.d/2-room.depth/2;
    box([x+.55,.84,z],[.35,.025,.25],'fabric',clay);cylinder([x-.55,.88,z],.07,.12,'paint',cream,.09);
  }
  for(const x of [-2.5,2.5]){cylinder([x,2.48,-1],.015,.38,'metal',gold);cylinder([x,2.2,-1],.25,.2,'fabric',cream,.13);}
}

function addDibiterieDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const clay='#ad563a', charcoal='#343a38', cream='#eed7ae', gold='#cf9e4b';
  // A warm tiled backsplash and hanging utensils give the cooking station purpose.
  for(let i=0;i<20;i++)for(let j=0;j<3;j++)box([-room.width/2+.32+i*.59,.6+j*.3,back+.11],[.56,.27,.035],'paint',(i+j)%4===0?clay:cream,.004);
  box([-2.6,1.85,back+.2],[3,.06,.08],'metal',charcoal);
  for(let i=0;i<5;i++){const x=-3.65+i*.52;box([x,1.61,back+.23],[.03,.36,.03],'metal',charcoal);shape(new THREE.TorusGeometry(.15,.03,7,20),[x,1.38,back+.24],[1,1,1],'metal',i%2?charcoal:gold);}
  const shelf=room.fixtures.find(v=>v.kind==='shelf');
  if(shelf){const x=shelf.x+shelf.w/2-room.width/2,z=shelf.y+shelf.d/2-room.depth/2;
    for(let row=0;row<3;row++){const y=.36+row*.4;box([x,y,z],[shelf.w*.8,.07,.42],'wood','#795039');for(let i=0;i<5;i++){const px=x-shelf.w*.3+i*shelf.w*.15;cylinder([px,y+.15,z],.1,.23,'paint',[clay,gold,cream,charcoal][(i+row)%4],.08);}}
    for(const side of [-1,1])box([x+side*shelf.w*.38,.8,z],[.07,1.1,.4],'wood','#795039');
  }
  for(const z of [-2.4,.25,2.5]){box([left+.12,1.6,z],[.05,.9,1.1],'wood','#694532');box([left+.16,1.6,z],[.02,.8,1],'fabric',cream);for(let i=0;i<5;i++){const d=box([left+.18,1.6,z-.36+i*.18],[.014,.16,.16],'paint',i%2?gold:clay,.003);d.rotation.x=Math.PI/4;}}
  const produce=room.fixtures.find(v=>v.kind==='produce');
  if(produce){const x=produce.x+produce.w/2-room.width/2,z=produce.y+produce.d/2-room.depth/2;for(let i=0;i<8;i++)shape(new THREE.SphereGeometry(.11,10,8),[x-.6+(i%4)*.35,.97,z-.18+Math.floor(i/4)*.35],[1,.8,1],'paint',[clay,gold,'#69824d'][i%3]);}
}

function addCornicheClubDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const midnight='#26334f', teal='#278d91', rose='#c76b83', gold='#d8ad66', ivory='#ead8bc';
  // Graphic acoustic panels suggest ocean waves and music without blocking the stage.
  for(const z of [-2.8,-.1,2.6]) {
    box([left+.12,1.68,z],[.06,1.28,1.7],'wood','#342b39');
    box([left+.16,1.68,z],[.025,1.16,1.58],'paint',midnight);
    for(let i=0;i<6;i++) {const bar=box([left+.18,1.23+i*.17,z],[.018,.045,1.4],'paint',i%2?teal:rose,.003);bar.rotation.x=(i%2?1:-1)*.09;}
    const sun=shape(new THREE.CircleGeometry(.19,24),[left+.2,1.94,z+.35],[1,1,1],'paint',gold);sun.rotation.y=Math.PI/2;
  }
  box([0,.36,back+.11],[room.width-.2,.64,.04],'paint',midnight);
  for(let i=0;i<18;i++)box([-room.width/2+.34+i*.64,.36,back+.14],[.34,.04,.025],'paint',i%2?teal:rose,.003);
  const stage=room.fixtures.find(v=>v.kind==='stage');
  if(stage){const x=stage.x+stage.w/2-room.width/2,z=stage.y+stage.d/2-room.depth/2;
    // Microphone and stand stay inside the existing stage footprint.
    cylinder([x,.46,z],.19,.035,'metal','#37383d');cylinder([x,1.06,z],.025,1.2,'metal','#777b78');
    const mic=shape(new THREE.CapsuleGeometry(.055,.16,4,10),[x,1.7,z],[1,1,1],'metal','#34383c');mic.rotation.z=-.3;
    for(const side of [-1,1]){const px=x+side*.72;box([px,.47,z],[.25,.07,.25],'metal','#34383c');cylinder([px,.65,z],.035,.35,'metal','#777b78');}
  }
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;
    for(let i=0;i<5;i++){const px=x-.7+i*.32;cylinder([px,1.23,z-.18],.075,.28,'paint',[teal,rose,gold,ivory,teal][i],.05);cylinder([px,1.39,z-.18],.045,.05,'metal','#c3aa7d');}
  }
  const desk=room.fixtures.find(v=>v.kind==='desk');
  if(desk){const x=desk.x+desk.w/2-room.width/2,z=desk.y+desk.d/2-room.depth/2;
    box([x,.84,z+.22],[1.15,.08,.48],'metal','#303a42');
    for(const side of [-1,1]){const disc=shape(new THREE.CylinderGeometry(.18,.18,.025,24),[x+side*.33,.9,z+.22],[1,1,1],'metal','#151e26');disc.receiveShadow=true;}
    for(let i=0;i<5;i++)box([x-.18+i*.09,.9,z+.2],[.025,.02,.2],'paint',i%2?rose:teal,.003);
  }
}

function addCoastalRestaurantDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const ocean='#286c74', sand='#e9d6af', coral='#c96d57', navy='#214855', gold='#d9a650';
  // Painted sea-coloured wainscot and a frieze recalling local fishing boats.
  box([0,.39,back+.11],[room.width-.2,.68,.04],'paint',ocean);
  box([left+.11,.39,0],[.04,.68,room.depth-.2],'paint',ocean);
  for(const z of [-2.7,0,2.7]){
    box([left+.15,1.65,z],[.06,1.02,1.55],'wood','#835f44');
    box([left+.19,1.65,z],[.02,.9,1.43],'paint',sand);
    box([left+.21,1.48,z],[.015,.12,1.1],'paint',ocean);
    const hull=box([left+.23,1.61,z],[.02,.14,.7],'paint',coral,.01);hull.rotation.x=.06;
    box([left+.24,1.81,z],[.02,.38,.025],'paint',navy);
    const sail=box([left+.25,1.84,z+.12],[.02,.28,.22],'paint',gold,.005);sail.rotation.x=.25;
  }
  // Table settings and woven runners remain within existing furniture footprints.
  for(const f of room.fixtures.filter(v=>v.kind==='table')){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    for(const side of [-1,1]){cylinder([x+side*.26,.84,z],.15,.018,'paint',sand);cylinder([x+side*.26,.86,z],.095,.013,'paint',coral);}
    cylinder([x,.89,z-.23],.07,.12,'paint',ocean,.05);
  }
  // A display of woven baskets and ceramic serving bowls on the fish counter.
  const f=room.fixtures.find(v=>v.kind==='fish');
  if(f){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    for(let i=0;i<3;i++){const px=x-.65+i*.65;cylinder([px,.83,z+.35],.22,.09,'wood',sand,.28);cylinder([px,.89,z+.35],.14,.035,'paint',i%2?coral:ocean);}
  }
  for(const x of [-2.8,2.8]){cylinder([x,2.45,-.8],.015,.4,'metal',navy);cylinder([x,2.17,-.8],.29,.2,'fabric',sand,.12);}
}

function addBissapBarDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior){
  const {box,cylinder,shape}=k,back=-room.depth/2,left=-room.width/2;
  const berry='#8e3150', pink='#e5a6a3', cream='#f4e1c3', leaf='#547c5c',gold='#d5a64c';
  box([0,.46,back+.11],[room.width-.2,.86,.04],'paint',berry);
  for(const x of [-3.5,-1.5,.5,2.5,4.5]){
    const stem=box([x,1.37,back+.15],[.035,.75,.02],'paint',leaf);stem.rotation.z=.1;
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const petal=shape(new THREE.SphereGeometry(.15,10,8),[x+Math.cos(a)*.15,1.85+Math.sin(a)*.15,back+.17],[.65,1,.12],'paint',pink);petal.rotation.z=a;}
    shape(new THREE.CircleGeometry(.075,16),[x,1.85,back+.2],[1,1,1],'paint',gold);
  }
  const f=room.fixtures.find(v=>v.kind==='shelf');
  if(f){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    for(let row=0;row<3;row++){const y=.36+row*.4;box([x,y,z],[f.w*.8,.06,.42],'wood','#865a44');for(let i=0;i<6;i++){const px=x-f.w*.3+i*f.w*.12;cylinder([px,y+.17,z],.085,.29,'paint',i%2?berry:gold,.065);cylinder([px,y+.33,z],.05,.045,'paint',cream);}}
    for(const side of [-1,1])box([x+side*f.w*.38,.8,z],[.06,1.1,.4],'wood','#865a44');
  }
  const counter=room.fixtures.find(v=>v.kind==='counter');
  if(counter){const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;
    for(let i=0;i<3;i++){const px=x-.55+i*.36;cylinder([px,1.23,z+.05],.12,.25,'paint',i===1?gold:berry,.16);cylinder([px,1.36,z+.05],.13,.025,'paint',cream);}
  }
  for(const z of [-2.5,.2,2.5]){box([left+.12,1.6,z],[.05,.95,.85],'wood','#79533e');box([left+.16,1.6,z],[.02,.85,.75],'paint',cream);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const p=box([left+.18,1.6+Math.sin(a)*.2,z+Math.cos(a)*.2],[.015,.22,.12],'paint',berry,.02);p.rotation.x=a;}}
}

function addStreetKitchenDressing(k:ReturnType<typeof interiorKit>,room:BusinessInterior) {
  const {box,cylinder,shape}=k, back=-room.depth/2,left=-room.width/2;
  const teal='#236e70', ochre='#d49b39', clay='#b95d3e', cream='#f0dfbd', metal='#424744';
  // An easy-clean tiled backsplash and a rail of pans frame the open grill.
  for(let i=0;i<20;i++)for(let j=0;j<3;j++)box([-room.width/2+.32+i*.59,.6+j*.3,back+.11],[.56,.27,.035],'paint',(i+j)%5===0?teal:cream,.004);
  box([-2.6,1.85,back+.22],[3,.06,.09],'metal',metal);
  for(let i=0;i<5;i++){
    const x=-3.7+i*.52;
    box([x,1.64,back+.24],[.035,.32,.035],'metal',metal);
    const pan=shape(new THREE.TorusGeometry(.17,.035,7,20),[x,1.43,back+.25],[1,1,1],'metal',i%2?metal:'#a76c44');
    pan.castShadow=true;
  }
  // Wall shelves hold pantry jars, bowls and spices instead of books.
  const f=room.fixtures.find(v=>v.kind==='shelf');
  if(f){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    for(let row=0;row<3;row++){
      const y=.38+row*.42;box([x,y,z],[f.w*.8,.07,.43],'wood','#795339');
      for(let i=0;i<5;i++) {const px=x-f.w*.3+i*f.w*.15;cylinder([px,y+.14,z],.1,.22,'paint',[ochre,clay,teal,cream,metal][(i+row)%5],.08);cylinder([px,y+.26,z],.085,.025,'metal',metal);}
    }
    for(const side of [-1,1])box([x+side*f.w*.38,.84,z],[.07,1.1,.43],'wood','#795339');
  }
  // A woven wall piece and textile runner give the dining side a local identity.
  for(const z of [-1.8,.2]){
    box([left+.12,1.58,z],[.05,1.05,1.2],'wood','#6c4730');
    box([left+.16,1.58,z],[.025,.95,1.1],'fabric',ochre);
    for(let i=0;i<5;i++){const tile=box([left+.18,1.58,z-.42+i*.21],[.014,.23,.14],'fabric',i%2?teal:clay,.004);tile.rotation.x=Math.PI/4;}
  }
  const produce=room.fixtures.find(v=>v.kind==='produce');
  if(produce){const x=produce.x+produce.w/2-room.width/2,z=produce.y+produce.d/2-room.depth/2;
    for(let i=0;i<8;i++)shape(new THREE.SphereGeometry(.11,10,8),[x-.6+(i%4)*.35,.97,z-.18+Math.floor(i/4)*.35],[1,.8,1],'paint',[clay,ochre,'#63864d'][i%3]);
  }
}

function addBaobabBookshopDressing(k: ReturnType<typeof interiorKit>, room: BusinessInterior) {
  const {box,shape,cylinder}=k, back=-room.depth/2, left=-room.width/2;
  const blue='#21566c', yellow='#d5ad31', terracotta='#b95d47', cream='#f1dfb7';
  const covers=['#af4b3d','#d7a633','#315c65','#ead9ae','#775561','#28445a','#c77b53'];
  // Slim wall bookcases with individually coloured spines and face-out covers.
  for(const x of [-4.2,0,4.2]) {
    const width=2.45;
    box([x,1.25,back+.23],[width,2.35,.28],'paint',blue);
    for(let row=0;row<5;row++) {
      const y=.27+row*.43;
      box([x,y,back+.43],[width,.045,.34],'wood',row%2?yellow:blue,.008);
      for(let i=0;i<12;i++) {
        const h=.22+(i%4)*.035, bx=x-1.06+i*.19;
        box([bx,y+.04+h/2,back+.4],[.13,h,.11],'paint',covers[(i+row*2)%covers.length],.004);
        box([bx,y+.08+h*.55,back+.464],[.08,.015,.008],'paint',cream,.001);
      }
    }
  }
  // Low face-out display, mounted close to the left wall so the floor stays clear.
  box([left+.24,.45,1.7],[.38,.86,2.5],'paint',yellow);
  for(let i=0;i<7;i++) {
    const z=.65+i*.34;
    box([left+.45,.66,z],[.045,.4,.25],'paint',covers[i],.004);
    box([left+.478,.7,z],[.01,.08,.15],'paint',cream,.002);
  }
  // A flat reading rug and woven border add warmth without new obstacles.
  box([.2,.012,2.65],[2.6,.018,1.45],'fabric','#d98d72',.01);
  for(let i=0;i<7;i++)box([-.9+i*.36,.026,2.65],[.06,.009,1.3],'fabric',i%2?yellow:blue,.002);
  for(const z of [2.03,3.27])box([.2,.031,z],[2.42,.01,.05],'fabric',terracotta,.002);
  // Framed graphic patterns evoke woven cloth and add a local artistic voice.
  for(const z of [-2.8,-.75]) {
    box([left+.12,1.72,z],[.055,1.1,1.25],'wood','#65452f');
    box([left+.16,1.72,z],[.02,1,1.14],'fabric',cream);
    for(let i=0;i<5;i++)for(let j=0;j<4;j++) {const tile=box([left+.18,1.38+j*.22,z-.44+i*.22],[.014,.12,.12],'fabric',(i+j)%2?terracotta:blue,.002);tile.rotation.x=Math.PI/4;}
  }
  // Small pottery and foliage on the existing counter footprint.
  const f=room.fixtures.find(v=>v.kind==='counter');
  if(f){const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2;
    cylinder([x+.45,1.18,z],.13,.22,'stone',terracotta,.17);
    for(let i=0;i<5;i++){const leaf=shape(new THREE.SphereGeometry(.15,8,6),[x+.45+Math.sin(i)*.12,1.43+(i%2)*.08,z+Math.cos(i)*.12],[.55,1.4,.55],'paint','#52754b');leaf.rotation.z=(i-2)*.25;}
  }
}

/** Café Teranga: woven colour, warm timber and hand-made ceramic details.
 * All floor decoration is flat; objects sit on existing furniture or walls. */
function addTerangaCafeDressing(k: ReturnType<typeof interiorKit>, room: BusinessInterior) {
  const {box,cylinder,shape}=k, back=-room.depth/2, left=-room.width/2;
  const cream='#e7d6af', indigo='#233f54', rust='#a84f36', gold='#dba83e', green='#53715c';
  // Coral and turquoise gallery walls, with framed, colourful figurative abstractions.
  box([left+.105,.43,0],[.035,.82,room.depth-.25],'paint','#168a94');
  box([0,.43,back+.105],[room.width-.25,.82,.035],'paint','#168a94');
  for(const [z,base] of [[-2.55,indigo],[.1,rust],[2.5,green]] as const) {
    box([left+.12,1.58,z],[.055,1.25,1.12],'wood','#302d2a');
    box([left+.16,1.58,z],[.025,1.13,1],'paint',base===indigo?'#e0a843':base===rust?'#48a999':'#e8caa0');
    const figure=shape(new THREE.CircleGeometry(.22,20),[left+.19,1.7,z],[1,1,1],'paint',base);figure.rotation.y=Math.PI/2;
    const body=box([left+.20,1.42,z+.04],[.016,.42,.35],'paint',base,.025);body.rotation.x=.3;
    for(const dz of [-.35,.35]) {const motif=box([left+.21,1.85,z+dz],[.018,.16,.16],'paint',dz<0?rust:indigo,.005);motif.rotation.x=Math.PI/4;}
  }
  // Decorative woven trays are mounted above the work counter and outside the walking area.
  for(const [x,y,r] of [[-1.2,1.62,.37],[.05,1.56,.48],[1.35,1.58,.34]] as const) {
    const tray=shape(new THREE.CircleGeometry(r,32),[x,y,back+.24],[1,1,1],'fabric',cream);
    for(const [radius,color] of [[r*.83,rust],[r*.65,gold],[r*.46,indigo],[r*.27,cream]] as const) {
      const ring=shape(new THREE.RingGeometry(radius-.025,radius,32),[x,y,back+.252],[1,1,1],'fabric',color); ring.renderOrder=1;
    }
    for(let i=0;i<12;i++) {const a=i*Math.PI/6;const bead=box([x+Math.cos(a)*r*.54,y+Math.sin(a)*r*.54,back+.26],[.07,.07,.014],'fabric',i%2?indigo:rust,.005);bead.rotation.z=a;}
    tray.receiveShadow=true;
  }
  // A flat woven mat gives the entrance a warm focal point without blocking movement.
  box([.15,.012,2.75],[2.65,.018,1.35],'fabric',indigo,.008);
  for(let i=0;i<9;i++)box([-.91+i*.265,.024,2.75],[.045,.008,1.22],'fabric',i%2?gold:cream,.002);
  for(const z of [2.2,3.3])box([.15,.029,z],[2.45,.008,.045],'fabric',rust,.002);
  // Hand-thrown clay vessels and a bowl of fruit, set on the existing counter footprint.
  const counter=room.fixtures.find(f=>f.kind==='counter');
  if(counter){
    const x=counter.x+counter.w/2-room.width/2,z=counter.y+counter.d/2-room.depth/2;
    for(const [dx,rad,h,color] of [[-.58,.13,.28,rust],[-.3,.11,.2,gold]] as const){
      cylinder([x+dx,1.15+h/2,z-.2],rad,h,'stone',color,rad*.72);
      cylinder([x+dx,1.15+h,z-.2],rad*.73,.025,'stone',cream);
    }
    cylinder([x+.45,1.16,z+.08],.23,.08,'wood','#855b39',.3);
    for(let i=0;i<5;i++)shape(new THREE.SphereGeometry(.09,10,8),[x+.45+Math.cos(i*1.7)*.13,1.25,z+.08+Math.sin(i*1.7)*.12],[1,.85,1],'paint',i%2?gold:rust);
  }
  // Pendant shades hang high enough to preserve the camera and gameplay silhouette.
  for(const [x,z] of [[-2.5,-.3],[2.2,.4]] as const){
    cylinder([x,2.48,z],.018,.42,'metal','#493a2e');
    cylinder([x,2.2,z],.29,.2,'fabric',cream,.12);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;box([x+Math.cos(a)*.2,2.18,z+Math.sin(a)*.2],[.025,.14,.025],'fabric',i%2?rust:indigo,.003);}
  }
  // Blue geometric wall accents echo the gallery's diamond panels.
  for(const z of [-3.8,1.35,3.7]){const tile=box([left+.115,2.35,z],[.025,.33,.33],'paint','#27647d',.003);tile.rotation.x=Math.PI/4;}
}
