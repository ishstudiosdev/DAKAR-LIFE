"use client";
import { useEffect,useRef,useState } from "react";
import type { Vehicle } from "@/lib/garage";
export function VehiclePreview({vehicle,color}:{vehicle:Vehicle;color:string}){
  const host=useRef<HTMLDivElement>(null);
  const [angle,setAngle]=useState(0),[error,setError]=useState("");
  const state=useRef({vehicle,color,angle});state.current={vehicle,color,angle};
  const redraw=useRef<()=>void>(()=>{});
  useEffect(()=>redraw.current(),[vehicle,color,angle]);
  useEffect(()=>{
    let cancelled=false,dispose=()=>{};
    (async()=>{
      const [{Application,Graphics},{drawCar}]=await Promise.all([import("pixi.js"),import("./vehicle-rig")]);
      if(cancelled)return;
      const app=new Application();
      await app.init({width:360,height:205,autoStart:false,antialias:true,resolution:Math.min(devicePixelRatio||1,1.5),background:'#d8ccb7',preference:'webgl'});
      if(cancelled){app.destroy(true,{children:true});return;}
      host.current?.appendChild(app.canvas);Object.assign(app.canvas.style,{width:'100%',height:'205px',objectFit:'contain'});
      app.stage.addChild(new Graphics().ellipse(180,151,125,24).fill({color:'#5e655d',alpha:.17}));
      const car=new Graphics();car.position.set(180,140);car.scale.set(2.4);app.stage.addChild(car);
      let previous='';
      const tick=()=>{const s=state.current,key=s.vehicle.id+s.color+s.angle;if(key===previous)return;previous=key;drawCar(car,s.vehicle,s.color,{x:0,y:0},{x:1,y:0},s.angle);app.render();};
      redraw.current=tick;tick();dispose=()=>{redraw.current=()=>{};app.destroy(true,{children:true});};
    })().catch(()=>{if(!cancelled)setError('WebGL indisponible. Recharge la page pour réessayer.');});
    return()=>{cancelled=true;dispose();};
  },[]);
  return <div className="overflow-hidden rounded-2xl bg-[#d8ccb7]">
    <div ref={host} className="h-[205px]" aria-label="Aperçu du véhicule dans le moteur du jeu" />
    {error&&<p className="px-3 text-sm text-red-900">{error}</p>}
    <div className="flex justify-center gap-2 pb-3">{['Avant droit','Avant gauche','Arrière gauche','Arrière droit'].map((name,i)=><button key={name} aria-pressed={angle===i} onClick={()=>setAngle(i)} className={`min-h-10 rounded-lg px-2 text-xs ${angle===i?'bg-[#344c3f] text-white':'bg-white/60 text-[#342b1e]'}`}>{name}</button>)}</div>
  </div>;
}
