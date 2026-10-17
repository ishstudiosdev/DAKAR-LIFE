import type { Vehicle } from "./garage";
import { ownedVehicles } from "./garage";
type GarageState = {
  balance:number; inventory:string[]; activeVehicle?:string;
  vehicleColors?:Record<string,string>; vehicleFuel?:Record<string,number>; vehicleCondition?:Record<string,number>;
  pendingVehicle?:{id:string;cost:number}; vehicleSerials?:Record<string,number>;
};
export function beginVehiclePurchase<T extends GarageState>(p:T,item:Vehicle):T {
  if(p.pendingVehicle){if(p.pendingVehicle.id!==item.id)throw Error("Un achat est déjà en attente.");return p;}
  if(p.inventory.includes(item.id))return p;
  if(ownedVehicles(p.inventory).some(car=>car.model===item.model))throw Error("Tu possèdes déjà ce modèle.");
  if(!Number.isFinite(p.balance)||p.balance<item.price)throw Error("Solde insuffisant.");
  return {...p,balance:p.balance-item.price,pendingVehicle:{id:item.id,cost:item.price}};
}
export function finishVehiclePurchase<T extends GarageState>(p:T,item:Vehicle,serial:number):T {
  if(!Number.isInteger(serial)||serial<1||(item.editionSize!==undefined&&serial>item.editionSize))throw Error("Numéro d’édition invalide.");
  if(ownedVehicles(p.inventory).some(car=>car.model===item.model&&car.id!==item.id))throw Error("Tu possèdes déjà ce modèle.");
  if(!p.inventory.includes(item.id)&&p.pendingVehicle?.id!==item.id)throw Error("Achat non réservé.");
  return {...p,pendingVehicle:undefined,inventory:[...new Set([...p.inventory,item.id])],activeVehicle:item.id,
    vehicleColors:{...p.vehicleColors,[item.id]:item.color},vehicleFuel:{...p.vehicleFuel,[item.id]:p.vehicleFuel?.[item.id]??100},
    vehicleCondition:{...p.vehicleCondition,[item.id]:p.vehicleCondition?.[item.id]??item.condition},vehicleSerials:{...p.vehicleSerials,[item.id]:serial}};
}
export function refundVehiclePurchase<T extends GarageState>(p:T,id:string):T {
  return p.pendingVehicle?.id===id?{...p,balance:p.balance+p.pendingVehicle.cost,pendingVehicle:undefined}:p;
}
