const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const module = { exports: {} };
  cache.set(name, module.exports);
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  new Function("module", "exports", "require", code)(module, module.exports, (path) => load(path.replace("./", "")));
  cache.set(name, module.exports);
  return module.exports;
}
const { VEHICLES, GARAGE_SPAWN, GARAGE_STOPS, GARAGE_OBSTACLES, vehicleQuote, fuelUsed, refuelPrice, repairPrice, ownsVehicle } = load("garage");
const { blocked, findPath } = load("isometric-world");

assert.equal(VEHICLES.length, 45);
assert.equal(new Set(VEHICLES.map((item) => item.id)).size, 45);
assert.ok(VEHICLES.every((item) => item.price > 0 && item.speed > 0));
for (const [id, stop] of Object.entries(GARAGE_STOPS)) {
  assert.equal(blocked(stop.x, stop.y, "shop", GARAGE_OBSTACLES), false, `${id} walkable`);
  const path = findPath(GARAGE_SPAWN, stop, "shop", GARAGE_OBSTACLES);
  assert.ok(path.length || Math.hypot(GARAGE_SPAWN.x - stop.x, GARAGE_SPAWN.y - stop.y) < 0.6, `${id} reachable`);
}
assert.equal(vehicleQuote("car-504", VEHICLES[0].color, [], 11999).ok, false);
assert.equal(vehicleQuote("car-504", VEHICLES[0].color, [], 12000).ok, true);
assert.equal(vehicleQuote("car-504", VEHICLES[0].color, ["car-504"], 0).owned, true);
assert.equal(ownsVehicle(["iso-sofa", "car-ndar"]), true);
assert.equal(ownsVehicle(["iso-sofa"]), false);
assert.equal(fuelUsed(10), 6);
assert.equal(refuelPrice(100), 0);
assert.equal(repairPrice(100), 0);
assert.ok(refuelPrice(20) > 0 && repairPrice(20) > refuelPrice(20));
console.log("Garage Mamadou: catalogue, purchases, ownership, upkeep, and walkable showroom passed.");
const limited=VEHICLES.filter(v=>v.editionSize);
assert.equal(limited.length,20);
assert.equal(new Set(limited.map(v=>v.body)).size,4);
assert.equal(new Set(limited.map(v=>v.speed)).size,5);
for(const model of new Set(limited.map(v=>v.model))){
  const group=limited.filter(v=>v.model===model),black=group.find(v=>v.id.endsWith('-black'));
  assert.equal(group.length,5);assert.equal(new Set(group.map(v=>v.color)).size,5);
  assert.ok(group.every(v=>v===black||v.price<black.price));
}
for(const car of limited){
  assert.equal(vehicleQuote(car.id,car.color,[],car.price).ok,true);
  assert.equal(vehicleQuote(car.id,'#123456',[],99999999).ok,false,'fixed edition colors');
  assert.equal(vehicleQuote(car.id,car.color,[],99999999,{[car.id]:{remaining:0}}).ok,false);
  assert.equal(vehicleQuote(car.id,car.color,[car.id],0,{[car.id]:{remaining:0}}).cost,0);
}
const {beginVehiclePurchase,finishVehiclePurchase,refundVehiclePurchase}=load('vehicle-purchase');
const car=limited[0],p={balance:9999999,inventory:[],vehicleFuel:{},vehicleCondition:{}};
const pending=beginVehiclePurchase(p,car);
assert.equal(beginVehiclePurchase(pending,car).balance,pending.balance);
const complete=finishVehiclePurchase(JSON.parse(JSON.stringify(pending)),car,3);
assert.equal(complete.activeVehicle,car.id);assert.equal(complete.vehicleColors[car.id],car.color);
assert.equal(complete.vehicleFuel[car.id],100);assert.equal(complete.vehicleSerials[car.id],3);
assert.equal(finishVehiclePurchase({...complete,vehicleFuel:{[car.id]:20}},car,3).vehicleFuel[car.id],20,'replay never refuels for free');
assert.equal(refundVehiclePurchase(refundVehiclePurchase(pending,car.id),car.id).balance,p.balance);
assert.throws(()=>beginVehiclePurchase({...p,balance:0},car));
assert.throws(()=>finishVehiclePurchase(pending,car,999));
console.log('Passed: 45 variants, 20 limited editions, fixed paints, black premium, sold-out ownership, debit/retry/refund and saved vehicle state.');
