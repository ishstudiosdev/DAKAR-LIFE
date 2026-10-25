const assert=require('node:assert/strict'),path=require('node:path'),THREE=require('three'),load=require('./load-ts.cjs');
const {createMaterialLibrary,measure}=require('./export-dakar-furniture.cjs');
const root=path.resolve(__dirname,'..');
const {batchHomeSurfaces,disposeHomeSurfaces}=load(path.join(root,'lib/home-render-batching.ts'));
const {addHomeRoomArt}=load(path.join(root,'lib/home-room-art.ts'));
const {home3DPlan}=load(path.join(root,'lib/home-3d-plan.ts'));
const {homeTheme}=load(path.join(root,'lib/home-theme.ts'));
const scene=new THREE.Scene(),library=createMaterialLibrary();library.furnitureMaterial=library.material;
const art=addHomeRoomArt(scene,library,home3DPlan('Appartement'),homeTheme('Appartement'));
const before=measure(scene),bounds=new THREE.Box3().setFromObject(scene);
const ray=new THREE.Raycaster(),probes=[];
for(const id of new Set(art.pickMeshes.map(m=>m.userData.homeObjectId))){
 const mesh=art.pickMeshes.find(m=>m.userData.homeObjectId===id);const center=new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
 ray.set(new THREE.Vector3(center.x,5,center.z),new THREE.Vector3(0,-1,0));
 const hit=ray.intersectObjects(art.pickMeshes).find(h=>h.object.userData.homeObjectId===id);assert.ok(hit,id+' is pickable before batching');probes.push({id,x:center.x,z:center.z,y:hit.point.y});
}
let wallDisposed=0;art.walls[0].mesh.material.addEventListener('dispose',()=>wallDisposed++);
const picks=batchHomeSurfaces(scene),after=measure(scene),nextBounds=new THREE.Box3().setFromObject(scene);
assert.equal(after.triangles,before.triangles,'Batching preserves every triangle');assert.equal(after.invalid,0);
assert.ok(after.draws<before.draws*.7,'Substantially fewer static draw calls');
assert.ok(after.draws<=120&&after.triangles<=60000,'Base home stays inside its static rendering budget');
assert.ok(bounds.min.distanceTo(nextBounds.min)<1e-6&&bounds.max.distanceTo(nextBounds.max)<1e-6,'World bounds preserved');
assert.equal(wallDisposed,0,'Materials shared with moving walls remain alive');
for(const wall of art.walls){assert.ok(wall.mesh.parent,'Cutaway walls remain independent');wall.mesh.scale.y=1;wall.mesh.position.y=1.25;}
for(const probe of probes){ray.set(new THREE.Vector3(probe.x,5,probe.z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObjects(picks).find(h=>h.object.userData.homeObjectId===probe.id);assert.ok(hit,probe.id+' remains pickable');assert.ok(Math.abs(hit.point.y-probe.y)<1e-5,'Picked surface height preserved');}
// Disposal must release each owned resource once without destroying borrowed library textures.
const texture=new THREE.Texture(),ownedTexture=new THREE.Texture();let borrowedDisposals=0,ownedDisposals=0;
texture.addEventListener('dispose',()=>borrowedDisposals++);ownedTexture.addEventListener('dispose',()=>ownedDisposals++);
const avatar=new THREE.Group();scene.add(avatar);const ownedMaterial=new THREE.MeshStandardMaterial({map:ownedTexture});avatar.add(new THREE.Mesh(new THREE.BoxGeometry(),ownedMaterial));
scene.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({map:texture})));
disposeHomeSurfaces(scene,avatar);assert.equal(borrowedDisposals,0);assert.equal(ownedDisposals,1);assert.equal(wallDisposed,1);
texture.dispose();console.log(JSON.stringify({passed:true,staticDrawsBefore:before.draws,staticDrawsAfter:after.draws,triangles:after.triangles,pickingPreserved:true,movingWallsPreserved:true,textureOwnership:true}));
