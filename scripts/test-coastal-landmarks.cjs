const assert=require('node:assert/strict'),THREE=require('three'),load=require('./load-ts.cjs');
const {createCoastalLandmark,COASTAL_LANDMARK_SIZES,coastalLandmarkObstacle}=load('lib/dakar-coastal-landmarks.ts');
for(const [source,[w,d]] of Object.entries(COASTAL_LANDMARK_SIZES)){
 const root=createCoastalLandmark(source);root.updateMatrixWorld(true);const size=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
 assert.ok(size.x<=w+.01&&size.z<=d+.01,source+' stays within reserved footprint');
 assert.ok(size.y>1,source+' has visible geometry');let triangles=0;root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});assert.ok(triangles<12000,source+' stays low poly');
 const item={id:'test',sourceId:source,position:[0,0,0],rotation:[0,Math.PI/2,0],scale:[1,1,1]};const obstacles=coastalLandmarkObstacle(item);if(source.endsWith('square'))assert.equal(obstacles.length,0);else assert.ok(Math.abs(obstacles[0].w-d)<1e-5);
}
console.log('Coastal landmark silhouettes, reserved footprints, polygon budgets and rotated collision pass.');
