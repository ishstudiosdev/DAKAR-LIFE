const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('three'),load=require('./load-ts.cjs');
const {HOME_WINDOW_OPENINGS,createHomeWindowWall,finishHomeWindowGlass,createHomeWindowExteriors}=load('lib/home-windows.ts');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const b=fs.readFileSync('public/furniture/window-casement.glb');
 const frame=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
 finishHomeWindowGlass(frame);let glass=0;
 frame.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];
  assert.ok(!mats.some(m=>/Polish_(Gasket|Reflection)$/.test(m.name)),'no opaque backing or painted reflection strips');
  if(mats.some(m=>m.name==='Home_ClearGlass')){glass++;assert.ok(o.material.transparent&&o.material.opacity<.25&&!o.material.depthWrite);assert.equal(o.castShadow,false);}
 });assert.ok(glass>0);
 const wall=createHomeWindowWall(0xddddcc,2.5,true);wall.updateMatrixWorld(true);
 for(const {x,bottom,top} of HOME_WINDOW_OPENINGS){
  const ray=new THREE.Raycaster(new THREE.Vector3(x,(bottom+top)/2,0),new THREE.Vector3(0,0,-1));
  assert.equal(ray.intersectObject(wall,true).length,0,'glass has a real wall aperture');
 }
 for(const x of [-4,0,4]){const ray=new THREE.Raycaster(new THREE.Vector3(x,1.6,0),new THREE.Vector3(0,0,-1));assert.ok(ray.intersectObject(wall,true).length,'plaster stays solid between windows');}
 const outside=createHomeWindowExteriors();outside.updateMatrixWorld(true);let actualDepth=false;
 let masks=0;
 outside.traverse(o=>{if(!o.isMesh)return;if(o.name==='Window_PortalMask'){masks++;assert.equal(o.material.colorWrite,false);return;}if(o.name!=='Window_Sky')assert.equal(o.material.clippingPlanes.length,4,'geometry is clipped to its portal');assert.equal(o.material.stencilFunc,THREE.EqualStencilFunc,'exteriors cannot leak above the back wall');assert.ok([1,2].includes(o.material.stencilRef));assert.equal(o.castShadow,false);if(o.position.z< -6)actualDepth=true;});
 assert.equal(masks,2,'each exterior has an image-space stencil portal');
 assert.ok(actualDepth,'exterior contains real geometry beyond the glass plane');
 const ray=new THREE.Raycaster(new THREE.Vector3(HOME_WINDOW_OPENINGS[0].x,1.53,0),new THREE.Vector3(0,0,-1));
 assert.ok(ray.intersectObject(outside,true).some(hit=>hit.point.z< -5.2),'courtyard geometry lies behind the wall, not on the pane');
 const roof=createHomeWindowWall(0xaaaaaa,.8,false);assert.equal(roof.children.length,1,'rooftop parapet stays intact');
 console.log('Passed: transparent physical glass, no opaque backing/painted strips, two actual wall apertures, 3D exterior depth, portal clipping and rooftop wall.');
})().catch(e=>{console.error(e);process.exitCode=1;});
