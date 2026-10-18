const assert = require('node:assert/strict');
const THREE = require('three');
const load = require('./load-ts.cjs');
const {batchStaticCityBoxes} = load('lib/world-3d-batching.ts');

const scene = new THREE.Scene(), building = new THREE.Group();
building.position.set(8,0,12); scene.add(building);
for(let i=0;i<25;i++){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(.8,1.2,.2),new THREE.MeshStandardMaterial({color:i%2?'#aabbcc':'#335566'}));
  mesh.userData.cityStaticBox=true;
  mesh.position.set(i*.25,2,1); mesh.castShadow=i%2===0; building.add(mesh);
}
const actor=new THREE.Group(); scene.add(actor);
const actorBody=new THREE.Mesh(new THREE.BoxGeometry(.4,.8,.3),new THREE.MeshStandardMaterial({color:'#bb6644'}));
actor.add(actorBody);
const result=batchStaticCityBoxes(scene);
assert.deepEqual(result,{boxes:25,batches:2});
assert.equal(scene.children.filter(o=>o.isInstancedMesh).length,2,'many boxes become two draw calls');
assert.equal(building.children.length,0,'old boxes are removed');
const shadowed=scene.getObjectByName('city-static-shadow-boxes');
assert.equal(shadowed.count,13);
const matrix=new THREE.Matrix4(); shadowed.getMatrixAt(0,matrix);
const point=new THREE.Vector3().setFromMatrixPosition(matrix);
assert.deepEqual(point.toArray(),[8,2,13],'instance preserves parent transform');
const scale=new THREE.Vector3(); matrix.decompose(new THREE.Vector3(),new THREE.Quaternion(),scale);
assert.ok(Math.abs(scale.x-.8)<1e-6&&Math.abs(scale.y-1.2)<1e-6,'instance preserves source dimensions');
const color=new THREE.Color(); shadowed.getColorAt(0,color);
const expectedColor=new THREE.Color('#335566');
assert.ok(Math.abs(color.r-expectedColor.r)<1e-6&&Math.abs(color.g-expectedColor.g)<1e-6&&Math.abs(color.b-expectedColor.b)<1e-6,'instance preserves wall color');
assert.ok(scene.children.includes(actor),'non-static actor group remains in the scene');
assert.equal(actor.children[0],actorBody,'dynamic actor mesh is not batched');
console.log('Static city boxes batch into two colored, correctly transformed draw calls.');
