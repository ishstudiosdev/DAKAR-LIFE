import * as THREE from 'three';

export const HOME_WINDOW_OPENINGS = [-2.4, 1.6].map(x => ({x, width: 1.32, bottom: 1.095, top: 2.105}));

function block(parent: THREE.Group, width: number, height: number, depth: number, x: number, y: number, z: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth), material);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

/** Real apertures: glass must not have a solid plaster wall immediately behind it. */
export function createHomeWindowWall(color: THREE.ColorRepresentation, height: number, withWindows: boolean) {
  const wall = new THREE.Group(), material = new THREE.MeshStandardMaterial({color,roughness:.85});
  if (!withWindows) { block(wall,10,height,.18,0,height/2,-5.05,material); return wall; }
  const {bottom,top}=HOME_WINDOW_OPENINGS[0];
  block(wall,10,bottom,.18,0,bottom/2,-5.05,material);
  block(wall,10,height-top,.18,0,(height+top)/2,-5.05,material);
  let left=-5;
  for (const opening of HOME_WINDOW_OPENINGS) {
    const edge=opening.x-opening.width/2;
    block(wall,edge-left,top-bottom,.18,(left+edge)/2,(bottom+top)/2,-5.05,material);
    left=opening.x+opening.width/2;
  }
  block(wall,5-left,top-bottom,.18,(left+5)/2,(bottom+top)/2,-5.05,material);
  return wall;
}

/** Retain the approved frame, remove opaque backing and painted reflection strips. */
export function finishHomeWindowGlass(frame: THREE.Object3D) {
  const remove: THREE.Mesh[]=[];
  frame.traverse(object=>{
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow=false;object.receiveShadow=false;
    const mats=Array.isArray(object.material)?object.material:[object.material];
    if (mats.some(mat=>/Polish_(Gasket|Reflection)$/.test(mat.name))) { remove.push(object); return; }
    if (!mats.some(mat=>mat.name==='Polish_WindowGlass')) return;
    remove.push(object);
  });
  for (const object of remove) {
    object.removeFromParent(); object.geometry.dispose();
    for (const material of Array.isArray(object.material)?object.material:[object.material]) material.dispose();
  }
  // Single surfaces avoid the overlapping transparent front/back faces of the
  // source's thin solid pane, which can produce sorting and depth artifacts.
  for (const x of [-.355,.355]) {
    const glass=new THREE.Mesh(new THREE.PlaneGeometry(.625,1.015),
      new THREE.MeshPhysicalMaterial({name:'Home_ClearGlass',color:0xe4f1f1,transparent:true,opacity:.12,roughness:.08,metalness:0,clearcoat:.25,depthWrite:false,side:THREE.DoubleSide}));
    glass.position.set(x,.70,.048);glass.renderOrder=3;frame.add(glass);
  }
}

/** Small local 3D courtyard views, not screenshots or the multiplayer city map.
 * Four world-space clip planes keep every exterior object within its window portal.
 */
export function createHomeWindowExteriors() {
  const outside=new THREE.Group();outside.name='Home_WindowCourtyards';
  for (const [index,opening] of HOME_WINDOW_OPENINGS.entries()) {
    const {x,width,bottom,top}=opening;
    const ref=index+1;
    const maskMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide,
      stencilWrite:true,stencilRef:ref,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp});
    const mask=new THREE.Mesh(new THREE.PlaneGeometry(width,top-bottom),maskMaterial);
    mask.position.set(x,(top+bottom)/2,-4.95);mask.renderOrder=1;mask.name='Window_PortalMask';outside.add(mask);
    const planes=[new THREE.Plane(new THREE.Vector3(1,0,0),-(x-width/2)),new THREE.Plane(new THREE.Vector3(-1,0,0),x+width/2),new THREE.Plane(new THREE.Vector3(0,1,0),-bottom),new THREE.Plane(new THREE.Vector3(0,-1,0),top)];
    // A distant sky plane, masked in image space. Clipping a sky box exactly
    // against its own sides introduces precision speckle at oblique angles.
    const sky=new THREE.Mesh(new THREE.PlaneGeometry(8,6),new THREE.MeshBasicMaterial({color:0xb9d9e1,side:THREE.DoubleSide}));
    sky.position.set(x,2,-8);sky.name='Window_Sky';outside.add(sky);
    for (const [offset,color,depth] of [[-.5,0xc4a17e,-6.55],[.55,0xd6bf96,-6.95]] as const) {
      const plaster=new THREE.MeshStandardMaterial({color,roughness:.95,clippingPlanes:planes});
      block(outside,.85,2.05,.38,x+offset,1.025,depth,plaster);
      block(outside,.92,.10,.46,x+offset,2.09,depth,plaster);
      const shutter=new THREE.MeshStandardMaterial({color:0x416e72,roughness:.8,clippingPlanes:planes});
      for (const dx of [-.22,.22]) block(outside,.18,.35,.025,x+offset+dx,1.53,depth+.205,shutter);
    }
    const trunk=new THREE.MeshStandardMaterial({color:0x74563d,roughness:1,clippingPlanes:planes});
    block(outside,.04,1.5,.04,x+.03,.9,-6.0,trunk);
    const leaves=new THREE.MeshStandardMaterial({color:0x648651,roughness:.9,clippingPlanes:planes});
    for (let i=0;i<5;i++) {
      const leaf=block(outside,.09,.025,.42,x+.03,1.68,-6.0,leaves);
      leaf.rotation.y=i*Math.PI*2/5; leaf.rotation.z=.20;
    }
  }
  outside.traverse(object=>{
    if (!(object instanceof THREE.Mesh)||object.name==='Window_PortalMask')return;
    const index=HOME_WINDOW_OPENINGS.findIndex(opening=>Math.abs(object.position.x-opening.x)<1.1);
    // Each object belongs to the closest window (the portals are four metres apart).
    const material=object.material as THREE.Material;
    material.stencilWrite=true;material.stencilRef=index+1;material.stencilFunc=THREE.EqualStencilFunc;
    material.stencilFail=THREE.KeepStencilOp;material.stencilZFail=THREE.KeepStencilOp;material.stencilZPass=THREE.KeepStencilOp;
    object.renderOrder=2;object.castShadow=false;object.receiveShadow=false;
  });
  return outside;
}
