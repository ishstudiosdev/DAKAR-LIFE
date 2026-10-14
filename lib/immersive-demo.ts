import { buildCity, DISTRICTS, planRide, findPath, type Point } from './isometric-world';
import { advanceRoadVehicle } from './vehicle-motion';
import { cameraRelativeDirection } from './immersive-camera';
import { HOME_OBJECTS } from './home-objects';
import { footprint, furnitureApproach, type FurniturePlacement } from './home-layout';
import { VEHICLES } from './garage';
import type { ImmersiveHomeFrame, ImmersiveDriveFrame } from '../components/isometric/immersive-renderer';

/** Isolated playable preview. It never reads/writes a player save or purchases stock. */
export class ImmersiveDemo {
  mode:'home'|'drive'='home';
  angle=0;
  readonly city=buildCity('plateau');
  readonly layout:FurniturePlacement[]=[{id:'iso-sofa',x:7,y:4,rotation:3},{id:'iso-table',x:4,y:3,rotation:0},{id:'iso-plant',x:8,y:8,rotation:0},{id:'iso-lamp',x:4,y:0,rotation:0}];
  readonly plan=planRide(this.city,DISTRICTS.find(d=>d.id==='plateau')!.spawn,'car',DISTRICTS.find(d=>d.id==='almadies')!.spawn)!;
  car=VEHICLES.find(car=>car.model==='corniche'&&car.colorKey==='gold')!;
  appearance:ImmersiveHomeFrame['player']={home:'Appartement',gender:'Femme',skinTone:'#9b5e3c',hairStyle:'braids',hairColor:'#241a14',outfit:'boubou-sagnse-white',outfitColor:'#fffaf0',bodyBuild:'normal',homeLights:{'iso-lamp':true}};
  position:Point={x:5,y:6};
  facing:Point={x:0,y:-1};
  homePath:Point[]=[];
  carPosition={...this.plan.pickup};
  carHeading:Point={x:1,y:0};
  route=[...this.plan.route];
  trail:Point[]=[];
  brake=false;
  pose:ImmersiveHomeFrame['pose']='idle';
  activeFurniture:string|null=null;
  private action:{id:string;pose:ImmersiveHomeFrame['pose'];until:number}|null=null;
  private pending:{id:string;pose:ImmersiveHomeFrame['pose']}|null=null;
  private clock=0;
  private restartWait=0;
  get progress(){return 1-this.route.length/Math.max(1,this.plan.route.length);}
  restartDrive(){this.carPosition={...this.plan.pickup};this.route=[...this.plan.route];this.trail=[];this.restartWait=0;this.brake=false;}
  walkTo(target:Point){if(this.action)return;this.pending=null;this.activeFurniture=null;this.homePath=findPath(this.position,target,true,this.layout.map(footprint));}
  move(screen:Point){if(this.action||this.homePath.length)return;const direction=cameraRelativeDirection(this.angle,screen),target={x:Math.round(this.position.x)+direction.x,y:Math.round(this.position.y)+direction.y};const next=findPath(this.position,target,true,this.layout.map(footprint));if(next.length===1)this.homePath=next;}
  interact(id:string){
    if(this.action)return;
    const object=HOME_OBJECTS.find(o=>o.id===id),decor=this.layout.find(item=>item.id===id);
    if(object){this.homePath=findPath(this.position,object.stand,true,this.layout.map(footprint));this.pending={id,pose:object.effect==='sleep'?'sleep':object.effect==='wash'?'wash':'eat'};}
    else if(decor){const approach=furnitureApproach(this.layout,decor,this.position);if(!approach)return;this.homePath=approach.path;this.pending={id,pose:id==='iso-sofa'?'sit':id==='iso-table'?'dine':'idle'};}
  }
  tick(dt:number,input?:Point|null){
    dt=Math.max(0,Math.min(.05,dt));this.clock+=dt;
    if(this.mode==='home'){
      if(this.action&&this.clock>=this.action.until){this.action=null;this.activeFurniture=null;this.pose='idle';}
      if(!this.action&&input&&(input.x||input.y))this.move(input);
      if(this.homePath.length){const target=this.homePath[0],dx=target.x-this.position.x,dy=target.y-this.position.y,d=Math.hypot(dx,dy),step=dt*3;this.facing={x:dx,y:dy};if(d<=step){this.position={...target};this.homePath.shift();}else this.position={x:this.position.x+dx/d*step,y:this.position.y+dy/d*step};this.pose='walk';}
      else if(this.pending){this.activeFurniture=this.pending.id;this.action={...this.pending,until:this.clock+5};this.pose=this.pending.pose;this.pending=null;}
      else if(!this.action)this.pose='idle';
    }else{
      if(!this.route.length){this.restartWait+=dt;if(this.restartWait>2)this.restartDrive();}
      if(!this.brake){const step=advanceRoadVehicle(this.city,this.carPosition,this.route,dt,this.car.speed);if(step.blocked)throw Error('Preview route left road');this.carPosition=step.point;if(step.heading)this.carHeading=step.heading;this.trail.push(...step.traversed);if(this.trail.length>36)this.trail.splice(0,this.trail.length-36);}
    }
  }
  homeFrame(dt:number):ImmersiveHomeFrame{return {player:this.appearance,position:this.position,facing:this.facing,angle:this.angle,layout:this.layout,pose:this.pose,time:this.clock,dt,activeFurniture:this.activeFurniture};}
  driveFrame(dt:number,reducedMotion=false):ImmersiveDriveFrame{return {city:this.city,car:this.car,position:this.carPosition,heading:this.carHeading,route:this.route,trail:this.trail,time:this.clock,dt,moving:!this.brake&&!!this.route.length,reducedMotion};}
}
