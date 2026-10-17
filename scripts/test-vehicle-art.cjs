const assert=require('node:assert/strict');
const load=require('./load-ts.cjs');
const {drawCar}=load('components/isometric/vehicle-rig.ts');
const {VEHICLES}=load('lib/garage.ts');
class Drawing{
  operations=[];
  clear(){this.operations=[];return this;}
  poly(points){assert.ok(points.every(Number.isFinite));this.operations.push({points});return this;}
  fill(color){this.operations.at(-1).color=color;return this;}
  stroke(){return this;}
}
const g=new Drawing();let cases=0;
for(const car of VEHICLES)for(let camera=0;camera<4;camera++)for(const heading of [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]){
  drawCar(g,car,car.color,{x:2,y:3},heading,camera);
  assert.ok(g.operations.length>200);
  assert.ok(g.operations.some(o=>['#fff2bd','#dce9e5','#edf2dc','#b6322e'].includes(o.color)), 'visible front or rear lighting');
  assert.ok(Number.isFinite(g.zIndex));cases++;
}
const shapes=new Set();
for(const car of VEHICLES.filter(v=>v.id.endsWith('-light-blue'))){drawCar(g,car,car.color,{x:0,y:0},{x:1,y:0},0);shapes.add(JSON.stringify(g.operations.map(o=>o.points)));}
assert.equal(shapes.size,6,'six distinct meshes, not six recolors');
const sample=VEHICLES[0];
drawCar(g,sample,sample.color,{x:0,y:0},{x:1,y:0},0);
const retained=g.operations;
drawCar(g,sample,sample.color,{x:0,y:0},{x:1,y:0},0);
assert.equal(g.operations,retained,'unchanged car reuses the retained drawing');
console.log(`Passed: ${cases} vehicle/camera/heading combinations, front/rear lamps and six distinct meshes.`);
