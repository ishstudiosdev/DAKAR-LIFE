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
    box([-3.5,.14,-3.1],[2.42,.2,3.15],'wood','#82705a');
    for(const x of [-4.55,-2.45])for(const z of [-4.35,-1.85]) cylinder([x,.12,z],.055,.24,'wood','#675642');
    box([-3.5,.43,-3.07],[2.32,.4,3.02],'fabric','#c3bdae',.09);
    box([-3.5,.77,-4.56],[2.48,1.38,.18],'fabric','#777a70',.07);
    for(let i=0;i<8;i++)box([-4.56+i*.3,.84,-4.455],[.012,1.05,.008],'fabric','#8c8f82');
    box([-3.5,.675,-2.73],[2.34,.1,2.12],'fabric','#a5afa7',.07);
    box([-3.5,.733,-3.6],[2.34,.095,.35],'fabric','#b7bdb0',.06);
    for(const x of [-4.09,-2.91]) {const pillow=box([x,.72,-4.02],[.96,.21,.55],'fabric','#dfdace',.15);pillow.rotation.y=x< -3.5?-.06:.06;box([x,.83,-4.07],[.52,.035,.3],'fabric','#c3c0ac',.13);}
    for(let i=0;i<9;i++)box([-4.5+i*.25,.737,-2.07],[.012,.006,.6],'fabric','#7d8c81');
    box([-3.5,.51,-1.59],[2.33,.4,.055],'fabric','#a5afa7',.06);
    box([-4.63,.38,-3.9],[.55,.7,.63],'wood','#9c8466');box([-4.63,.54,-3.57],[.49,.19,.025],'paint','#999f95');box([-4.63,.27,-3.57],[.49,.24,.025],'paint','#999f95');cylinder([-4.63,.55,-3.54],.025,.025,'metal','#b5a17e');k.lamp(-4.63,-3.9,.76);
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
    if(f.kind==='shelf'){for(let row=0;row<3;row++)k.books(x+f.w*.26,.43+row*.41,z+.03);}
    if(f.kind==='sofa'){for(const side of [-1,1]){const pillow=k.box([x+side*f.w*.24,.62,z+.1],[Math.min(.48,f.w*.23),.35,.19],'fabric',side===1?'#a78c6d':'#788779',.12);pillow.rotation.z=side*.13;}}
    if(f.kind==='rack'){for(let i=0;i<5;i++){const px=x-f.w*.29+i*f.w*.145;k.box([px,1.12,z+.102],[.015,.64,.008],'fabric','#c9bfa7');}}
    if(f.kind==='basin'){k.box([x,1.12,z-.25],[f.w*.75,.13,.1],'metal','#b5b4a9');for(const side of [-1,1])k.cylinder([x+side*.22,1.15,z-.24],.03,.1,'metal','#b5b4a9');}
  }
  // Wall mounted lights and skirting never narrow an existing activity aisle.
  for(const x of [-room.width*.33,room.width*.33]) {k.box([x,1.65,-room.depth/2+.12],[.16,.33,.14],'metal','#847762');k.box([x,1.65,-room.depth/2+.21],[.12,.26,.09],'paint','#e0d6bc');}
  k.box([0,.09,-room.depth/2+.13],[room.width,.18,.08],'wood','#8c7b64');k.box([-room.width/2+.12,.09,0],[.08,.18,room.depth],'wood','#8c7b64');
  return k.finish();
}
