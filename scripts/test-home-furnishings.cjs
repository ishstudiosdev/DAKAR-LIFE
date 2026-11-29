const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('three'),load=require('./load-ts.cjs');
const {arrangeHomeFurnishings,refineHomeDiningLayout,furnishingFacing,canWatchHomeTV,homeFurnitureObstacles,createHomeFurnishing}=load('lib/home-furnishings.ts');
const {footprint,placementError}=load('lib/home-layout.ts');
const {home3DPlan,home3DPath,home3DBuiltIns,home3DFurnitureApproach}=load('lib/home-3d-plan.ts');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const assets={};let total=0;
 for(const name of ['sofa-teranga','dining-table','dining-chair','fridge-kitchen','tv-console','toilet-porcelain','window-casement','plant-rubber']){
  const b=fs.readFileSync(`public/furniture/${name}.glb`),scene=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
  let tris=0,draws=0;scene.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;draws++;}});
  assert.ok(tris<16000&&draws<=8,`${name} has a bounded mobile rendering budget`);total+=tris;assets[name]=scene;
  const box=new THREE.Box3().setFromObject(scene);assert.ok(box.min.y>=-.0001);assert.ok(box.max.y> .7);
 }
 function fitted(name,x,z,yaw,rect,sx=1,sz=1){
  const root=new THREE.Group();root.add(assets[name].clone(true));root.position.set(x,0,z);root.rotation.y=yaw;root.scale.set(sx,1,sz);
  const b=new THREE.Box3().setFromObject(root),eps=.001;
  assert.ok(b.min.x>=rect.x-5-eps&&b.max.x<=rect.x+rect.w-5+eps&&b.min.z>=rect.y-5-eps&&b.max.z<=rect.y+rect.d-5+eps,`${name} stays within its reserved tiles: ${JSON.stringify([b.min,b.max])}`);
 }
 fitted('fridge-kitchen',3.5,-3.5,0,{x:7,y:0,w:3,d:3});
 fitted('dining-table',3,-3.02,0,{x:7,y:0,w:3,d:3},.90,.85);
 fitted('dining-chair',3,-2.32,Math.PI,{x:7,y:0,w:3,d:3});
 const old=[{id:'iso-sofa',x:7,y:4,rotation:0},{id:'iso-table',x:3,y:4,rotation:0},{id:'iso-tv',x:4,y:7,rotation:0},{id:'iso-chair',x:6,y:7,rotation:0},{id:'iso-plant',x:9,y:4,rotation:0}];
 const before=JSON.stringify(old),layout=arrangeHomeFurnishings(old),rooms=home3DPlan('Appartement');
 assert.equal(JSON.stringify(old),before,'migration never mutates caller data');
 assert.deepEqual(layout.map(i=>i.id).sort(),old.map(i=>i.id).sort(),'purchased furniture is preserved');
 assert.deepEqual(arrangeHomeFurnishings(layout),layout,'arrangement is idempotent');
 for(const item of layout){assert.equal(placementError(layout,item),null);const approach=home3DFurnitureApproach({x:5,y:8},footprint(item),rooms,homeFurnitureObstacles(layout));assert.ok(approach,`${item.id} remains reachable`);}
 const sofa=layout.find(p=>p.id==='iso-sofa'),tv=layout.find(p=>p.id==='iso-tv');
 assert.equal(furnishingFacing(sofa,layout),Math.PI);assert.equal(furnishingFacing(tv,layout),0);
 for(const item of [sofa,tv]){const r=footprint(item);fitted(item===sofa?'sofa-teranga':'tv-console',r.x+r.w/2-5,r.y+r.d/2-5,furnishingFacing(item,layout),r);}
 fitted('dining-table',3,-1,0,{x:7,y:3,w:2,d:2});
 for(const side of [-1,1])fitted('dining-chair',3,-1+side*.65,side>0?Math.PI:0,{x:7,y:3,w:2,d:2});
 fitted('toilet-porcelain',-3.78,4,Math.PI,{x:0,y:7,w:3,d:3});
 fitted('plant-rubber',-.5,-.5,0,{x:4,y:4,w:1,d:1});
 const v1=layout.map(p=>['iso-table','iso-chair'].includes(p.id)?{...p,y:4}:p);
 const upgraded=refineHomeDiningLayout(v1);
 assert.equal(upgraded.find(p=>p.id==='iso-table').y,3,'existing players get the extra metre of TV clearance');
 assert.equal(upgraded.find(p=>p.id==='iso-chair').y,3);
 assert.deepEqual(refineHomeDiningLayout(upgraded),upgraded,'second migration never repeatedly moves the dining set');
 const custom=[{id:'iso-table',x:4,y:4,rotation:0}];assert.deepEqual(refineHomeDiningLayout(custom),custom,'custom arrangements remain untouched');
 const blockedChair=[{id:'iso-table',x:7,y:4,rotation:0},{id:'iso-chair',x:9,y:4,rotation:3},{id:'iso-plant',x:9,y:5,rotation:0}];
 const clear=refineHomeDiningLayout(blockedChair);
 for(const item of clear)assert.ok(home3DFurnitureApproach({x:5,y:8},footprint(item),rooms,homeFurnitureObstacles(clear)),`${item.id} reachable after upgrade`);
 const wb=new THREE.Box3().setFromObject(assets['window-casement']);
 assert.ok(wb.max.y+.9<2.5&&wb.min.z-4.87>=-4.96&&wb.max.z-4.87< -4.65,'framed window attaches in front of the wall and below the ceiling');
 assets['toilet-porcelain'].updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new THREE.Vector3(0,2,.06),new THREE.Vector3(0,-1,0));
 const hit=ray.intersectObject(assets['toilet-porcelain'],true)[0];
 assert.ok(hit&&hit.point.y<.35,'toilet bowl has a real open centre rather than a solid box');
 assert.ok(hit.object.material.name.includes('Water'),'open bowl reveals water in the well');
 for(const point of [{x:3,y:2},{x:6,y:2},{x:3,y:8},{x:5,y:9}])assert.ok(home3DPath({x:5,y:8},point,rooms,homeFurnitureObstacles(layout)).length,'essential route remains open');
 const lone=arrangeHomeFurnishings([{id:'iso-sofa',x:7,y:4,rotation:0}]);assert.equal(lone.length,1,'a sofa never generates a free TV');
 assert.equal(homeFurnitureObstacles(lone).length,1,'no invisible complimentary console blocks movement');
 const seat={x:7.5,y:8};
 assert.equal(canWatchHomeTV(lone,[],seat),false,'no purchase: no watching');
 assert.equal(canWatchHomeTV(lone,['iso-tv'],seat),false,'owned but stored: no watching');
 assert.equal(canWatchHomeTV(layout,[],seat),false,'stale unowned placement: no watching');
 assert.equal(canWatchHomeTV(layout,['iso-tv'],seat),true,'purchased and placed nearby: watching enabled');
 assert.equal(canWatchHomeTV(layout,['iso-tv'],{x:0,y:0}),false,'TV must be near the seat');
 for(const item of home3DBuiltIns(rooms))if(item.kind==='sofa'||item.kind==='tv'){
  fitted(item.kind==='sofa'?'sofa-teranga':'tv-console',item.x+item.w/2-5,item.y+item.d/2-5,item.kind==='sofa'?Math.PI:0,item);
  assert.ok(home3DFurnitureApproach({x:5,y:8},item,rooms,[]));
 }
 // Resolve the actual asynchronous asset loader; no stale fallback pick targets.
 const original=GLTFLoader.prototype.loadAsync;let resolveAsset;GLTFLoader.prototype.loadAsync=()=>new Promise(resolve=>{resolveAsset=resolve;});
 const picks=[];const root=createHomeFurnishing('sofa-teranga','sofa-test',0,0,0,(added,removed)=>{for(const m of removed)picks.splice(picks.indexOf(m),1);picks.push(...added);});
 assert.equal(picks.length,1);
 for(let i=0;!resolveAsset&&i<20;i++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.ok(resolveAsset);resolveAsset({scene:assets['sofa-teranga']});await new Promise(resolve=>setTimeout(resolve,10));GLTFLoader.prototype.loadAsync=original;
 assert.ok(picks.length>1&&picks.every(m=>m.userData.homeObjectId==='sofa-test'));assert.equal(root.children.length,1);
 console.log(`Passed: eight GLBs (${total} triangles total), exact room fit, dining clearance, hollow toilet bowl, window fit, plant bounds, migrations, essential routes and async picking.`);
})().catch(e=>{console.error(e);process.exitCode=1;});
