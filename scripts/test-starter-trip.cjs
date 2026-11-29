const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const {STARTER_ID, SANDAGA_PARKING, CAFE_PARKING, DELIVERY_PAY, takeStarterKeys, parkStarter} = load('lib/starter-trip.ts');
const {initialDriveState, stepDriving, findSafeVehicleExit, clearAt} = load('lib/dakar-driving.ts');
const city = load('lib/dakar-city-layout.ts');
const garage = load('lib/garage.ts');
city.applyCityEditorDocument(require('../public/maps/merged-editor.json'));
const fresh = {balance: 6500, inventory: ['iso-lamp']};
let player = {...fresh, ...takeStarterKeys(fresh)};
assert.equal(player.balance, fresh.balance);
assert.equal(player.activeVehicle, STARTER_ID);
assert.equal(garage.ownedVehicles(player.inventory)[0].modelName, 'Sunu 504');
assert.equal(player.vehicleFuel[STARTER_ID], 100);
assert.deepEqual(takeStarterKeys(player), {});
assert.deepEqual(takeStarterKeys({...fresh, pendingVehicle:{id:STARTER_ID,cost:12000}}), {});
const previous = {...fresh, inventory:['car-edition-sunu-gold','car-edition-ndar-purple'], activeVehicle:'car-edition-ndar-purple', vehicleFuel:{'car-edition-sunu-gold':38}, vehicleSerials:{'car-edition-ndar-purple':9}};
const returning = {...previous,...takeStarterKeys(previous)};
assert.deepEqual(returning.inventory, previous.inventory);
assert.deepEqual(returning.vehicleSerials, previous.vehicleSerials);
assert.equal(returning.activeVehicle, previous.activeVehicle);
assert.equal(returning.vehicleFuel['car-edition-sunu-gold'], 38);

let drive = initialDriveState(SANDAGA_PARKING.x, SANDAGA_PARKING.z, SANDAGA_PARKING.yaw);
assert.ok(clearAt(drive.x,drive.z,drive.yaw));
for (const [id,place] of [['sandaga-market',SANDAGA_PARKING],['cafe',CAFE_PARKING]]) {
  const entrance = city.cityEntrance(city.CITY_LAYOUT.buildings.find(b=>b.id===id));
  assert.ok(Math.hypot(place.x-entrance.x,place.z-entrance.z)<5);
}
function park() {
  assert.ok(findSafeVehicleExit(drive));
  player=JSON.parse(JSON.stringify({...player,...parkStarter(player,{x:drive.x,z:drive.z,yaw:drive.yaw})}));
}
park();
assert.equal(player.starterTrip.stage,'carrying');
assert.equal(player.balance, fresh.balance);
for(let i=0;i<420 && drive.x>-88.8;i++)
  drive=stepDriving(drive,{throttle:1,steer:0,brake:false},1/60);
assert.equal(findSafeVehicleExit(drive),null);
for(let i=0;i<100;i++) drive=stepDriving(drive,{throttle:0,steer:0,brake:true},1/60);
park();
assert.equal(player.starterTrip.stage,'paid');
assert.ok(Math.hypot(player.starterTrip.parked.x-CAFE_PARKING.x,player.starterTrip.parked.z-CAFE_PARKING.z)<4);
park();
assert.equal(player.balance,fresh.balance+DELIVERY_PAY);
console.log('Merged street drive, safe parking, garage ownership, reload and one-time delivery payment pass.');
const bus = {position:{x:-76,z:179},yaw:-Math.PI/2,width:2.5,length:5.7};
let blocked = initialDriveState(SANDAGA_PARKING.x, SANDAGA_PARKING.z, SANDAGA_PARKING.yaw);
for(let i=0;i<240;i++) blocked=stepDriving(blocked,{throttle:1,steer:0,brake:false},1/60,[bus]);
assert.ok(blocked.x>-71 && blocked.x<-70 && blocked.speed===0,'sedan stops short of the bus');
