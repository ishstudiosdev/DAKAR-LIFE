import { VEHICLES } from './garage';
import { resolveVehicleId, legacyVehiclePrice } from './vehicle-catalog';

type Save = {balance:number;inventory:string[];activeVehicle?:string;garageVersion?:number;
  vehicleColors?:Record<string,string>;vehicleFuel?:Record<string,number>;vehicleCondition?:Record<string,number>;vehicleSerials?:Record<string,number>;
  pendingVehicle?:{id:string;cost:number};retiredVehicles?:{id:string;refund:number}[]};
/** Idempotent local-save migration. Keep history and refund displaced purchases. */
export function migrateGarage<T extends Save>(save:T):T {
  if(save.garageVersion===2)return save;
  const known=new Map(VEHICLES.map(car=>[car.id,car]));
  const entries=[...new Set(save.inventory)].map(id=>({old:id,car:known.get(resolveVehicleId(id))}));
  const winners=new Map<string,typeof entries[number]>();
  for(const entry of entries)if(entry.car){const previous=winners.get(entry.car.model!);if(!previous||(entry.car.tier??0)>(previous.car?.tier??0))winners.set(entry.car.model!,entry);}
  let balance=save.balance;
  const retiredVehicles=[...(save.retiredVehicles??[])];
  for(const entry of entries)if(entry.car&&winners.get(entry.car.model!)!==entry){
    const refund=legacyVehiclePrice(entry.old)??entry.car.price;balance+=refund;retiredVehicles.push({id:entry.old,refund});
  }
  const inventory=[...entries.filter(e=>!e.car).map(e=>e.old),...[...winners.values()].map(e=>e.car!.id)];
  const remap=(values:Record<string,number>|undefined)=>Object.fromEntries([...winners.values()].flatMap(e=>values?.[e.old]===undefined?[]:[[e.car!.id,values[e.old]]]));
  const active=known.get(resolveVehicleId(save.activeVehicle??''));
  let pendingVehicle=save.pendingVehicle?{...save.pendingVehicle,id:resolveVehicleId(save.pendingVehicle.id)}:undefined;
  const pendingCar=pendingVehicle&&known.get(pendingVehicle.id);
  if(pendingVehicle&&pendingCar&&winners.has(pendingCar.model!)&&!inventory.includes(pendingCar.id)){
    balance+=pendingVehicle.cost;retiredVehicles.push({id:save.pendingVehicle!.id,refund:pendingVehicle.cost});pendingVehicle=undefined;
  }
  return {...save,garageVersion:2,balance,inventory,retiredVehicles,pendingVehicle,
    activeVehicle:active?winners.get(active.model!)?.car?.id:inventory.find(id=>known.has(id)),
    vehicleColors:Object.fromEntries([...winners.values()].map(e=>[e.car!.id,e.car!.color])),
    vehicleFuel:remap(save.vehicleFuel),vehicleCondition:remap(save.vehicleCondition),vehicleSerials:remap(save.vehicleSerials)};
}
