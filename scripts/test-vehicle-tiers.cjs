const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const load=require('./load-ts.cjs');
const {VEHICLES,vehicleQuote,fuelUsed}=load('lib/garage.ts');
const {CAR_COLORS,resolveVehicleId}=load('lib/vehicle-catalog.ts');
const {beginVehiclePurchase,finishVehiclePurchase}=load('lib/vehicle-purchase.ts');
const {migrateGarage}=load('lib/vehicle-migration.ts');
const {limitedClothingStore}=load('lib/limited-clothing-store.ts');
const {buildCity,DISTRICTS,planRide,isRoad,approachRoute,roadPath}=load('lib/isometric-world.ts');
const {advanceRoadVehicle,validRoadRide}=load('lib/vehicle-motion.ts');
(async()=>{
 assert.deepEqual([...new Set(VEHICLES.filter(v=>v.topTier).map(v=>v.model))].sort(),['almadies','casamance','corniche','expedition']);
 assert.deepEqual(CAR_COLORS.map(c=>c.key),['light-blue','purple','gold','white','black']);
 const beginner=VEHICLES.filter(v=>!v.topTier),premium=VEHICLES.filter(v=>v.topTier);
 assert.ok(Math.max(...beginner.map(v=>v.price))<Math.min(...premium.map(v=>v.price)));
 assert.ok(Math.max(...beginner.map(v=>v.speed))<Math.min(...premium.map(v=>v.speed)));
 for(const model of new Set(VEHICLES.map(v=>v.model))){
  const variants=VEHICLES.filter(v=>v.model===model);assert.equal(variants.length,5);
  for(let i=0;i<variants.length;i++){
   const car=variants[i];assert.equal(car.color,CAR_COLORS[i].hex);
   assert.equal(car.editionSize,car.topTier?CAR_COLORS[i].cap:undefined);
   if(i){assert.ok(car.price>variants[i-1].price);assert.ok(car.speed>variants[i-1].speed);if(car.topTier){assert.ok(car.fuelRate<variants[i-1].fuelRate);assert.ok(car.effectLevel>variants[i-1].effectLevel);}}
   assert.equal(vehicleQuote(car.id,'#ff0000',[],1e9).ok,false);
   const p={balance:1e9,inventory:[variants[(i+1)%5].id]};
   assert.equal(vehicleQuote(car.id,car.color,p.inventory,p.balance).ok,false);
   assert.throws(()=>beginVehiclePurchase(p,car));
   assert.throws(()=>finishVehiclePurchase({...p,pendingVehicle:{id:car.id,cost:car.price}},car,1));
  }
 }
 const p={balance:1e9,inventory:[]},base=beginner[0];
 assert.equal(finishVehiclePurchase(beginVehiclePurchase(p,base),base,999).inventory[0],base.id);
 assert.ok(fuelUsed(100,premium.at(-1))<fuelUsed(100,base));
 const old={balance:100,inventory:['hat','car-edition-corniche-signature','car-edition-corniche-jewel','car-edition-corniche-white','car-504'],activeVehicle:'car-edition-corniche-signature',vehicleFuel:{'car-edition-corniche-white':17},vehicleSerials:{'car-edition-corniche-white':4}};
 const migrated=migrateGarage(old);
 assert.equal(migrated.balance,100+1450000+1812500);assert.equal(migrated.retiredVehicles.length,2);
 assert.equal(migrated.activeVehicle,'car-edition-corniche-white');assert.equal(migrated.vehicleFuel[migrated.activeVehicle],17);
 assert.equal(migrated.vehicleSerials[migrated.activeVehicle],4);assert.ok(migrated.inventory.includes('hat'));assert.ok(migrated.inventory.includes(base.id));
 assert.deepEqual(migrateGarage(migrated),migrated);
 const pending=migrateGarage({...p,pendingVehicle:{id:'car-edition-corniche-jewel',cost:1812500}});
 assert.equal(pending.pendingVehicle.id,'car-edition-corniche-purple');assert.equal(pending.pendingVehicle.cost,1812500);
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'dakarlife-tiers-'));
 const store=limitedClothingStore(directory,VEHICLES,'vehicles',resolveVehicleId);
 const race=await Promise.all(VEHICLES.filter(v=>v.model==='corniche').map(car=>store.buy('same-owner',car.id,1e9)));
 assert.equal(race.filter(r=>r.ok).length,1,'model exclusivity must hold inside stock lock');
 assert.equal((await store.stock())[base.id].remaining,null,'beginners unlimited');
 assert.equal((await store.buy('beginner',base.id,base.price)).ok,true);
 assert.equal((await store.buy('beginner',beginner[1].id,1e9)).ok,false);
 const black=VEHICLES.find(v=>v.model==='almadies'&&v.colorKey==='black');
 const blackSales=await Promise.all(Array.from({length:15},(_,i)=>store.buy('black-'+i,black.id,1e9)));
 assert.equal(blackSales.filter(r=>r.ok).length,10);assert.equal((await store.stock())[black.id].remaining,0);
 // Legacy ledger migration retains consumed stock and receipt replay.
 const legacyDirectory=await fs.mkdtemp(path.join(os.tmpdir(),'dakarlife-legacy-cars-'));
 await fs.writeFile(path.join(legacyDirectory,'vehicles-editions-v1.json'),JSON.stringify({version:1,receipts:[{owner:'old',itemId:'car-edition-corniche-signature',serial:1}]}));
 const legacyStore=limitedClothingStore(legacyDirectory,VEHICLES,'vehicles',resolveVehicleId);
 assert.equal((await legacyStore.stock())['car-edition-corniche-light-blue'].remaining,99);
 assert.equal((await legacyStore.buy('old','car-edition-corniche-light-blue',0)).receipt.serial,1);
 assert.equal((await legacyStore.buy('old','car-edition-corniche-black',1e9)).ok,false);
 let trips=0,frames=0;
 for(const home of DISTRICTS){const city=buildCity(home.id);
  for(const destination of DISTRICTS){const plan=planRide(city,home.spawn,'car',destination.spawn);if(!plan)continue;
   assert.equal(validRoadRide(city,plan),true);
   for(const speed of [10,12,16,18,20,22,24]){
    let point={...plan.pickup},route=[...plan.route],travelled=0;
    while(route.length){const step=advanceRoadVehicle(city,point,route,.1,speed);assert.equal(step.blocked,false);
     for(const p of step.traversed){assert.ok(isRoad(city,Math.round(p.x),Math.round(p.y)));assert.ok(Math.abs(p.x-point.x)<1e-7||Math.abs(p.y-point.y)<1e-7,'no diagonal corner cuts');travelled+=Math.abs(p.x-point.x)+Math.abs(p.y-point.y);point=p;}
     point=step.point;frames++;assert.ok(frames<1e6);
    }
    assert.deepEqual(point,plan.dropoff);assert.ok(Math.abs(travelled-plan.route.length)<1e-5);trips++;
   }
   for(const target of [plan.pickup,plan.dropoff]){const approach=approachRoute(city,target);let point=approach.shift();if(point){while(approach.length){const step=advanceRoadVehicle(city,point,approach,.1,24);assert.equal(step.blocked,false);point=step.point;}}}
  }
  assert.equal(roadPath(city,{x:-1,y:-1},home.spawn),null);
  assert.equal(advanceRoadVehicle(city,home.spawn,[{x:home.spawn.x+1,y:home.spawn.y+1}],.1,24).blocked,true);
 }
 console.log(`Passed: 45 color/price tiers, unique-model purchases under concurrency, 10 black caps, unlimited beginners, migrations, ${trips} road trips and ${frames} driving frames.`);
})().catch(e=>{console.error(e);process.exitCode=1;});
