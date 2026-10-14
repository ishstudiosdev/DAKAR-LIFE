"use client";
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ImmersiveDemo } from '@/lib/immersive-demo';
import { VEHICLES } from '@/lib/garage';
import type { Point } from '@/lib/isometric-world';

export default function ImmersivePreview(){
  const host=useRef<HTMLDivElement>(null),demo=useRef<ImmersiveDemo|null>(null),input=useRef<Point|null>(null);
  const [mode,setMode]=useState<'home'|'drive'>('home'),[error,setError]=useState(''),[ready,setReady]=useState(false),[progress,setProgress]=useState(0),[braking,setBraking]=useState(false),[selection,setSelection]=useState('car-edition-corniche-gold');
  useEffect(()=>{
    let cancelled=false,dispose=()=>{};
    void (async()=>{
      const [{Application},{ImmersiveRenderer}]=await Promise.all([import('pixi.js'),import('./immersive-renderer')]);
      if(cancelled||!host.current)return;
      const el=host.current,app=new Application();await app.init({resizeTo:el,antialias:true,resolution:Math.min(devicePixelRatio||1,2),autoDensity:true,preference:'webgl'});
      if(cancelled){app.destroy(true,{children:true});return;}
      const view=new ImmersiveRenderer(),state=new ImmersiveDemo();demo.current=state;app.stage.addChild(view);el.appendChild(app.canvas);setReady(true);
      const keys=new Set<string>(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
      const down=(e:KeyboardEvent)=>{if(e.target instanceof HTMLElement&&e.target.closest('button,input,select,a'))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' '].includes(e.key)){e.preventDefault();keys.add(e.key);}};
      const up=(e:KeyboardEvent)=>keys.delete(e.key),reset=()=>{keys.clear();input.current=null;state.brake=false;setBraking(false);};
      const tap=(e:PointerEvent)=>{if(state.mode!=='home')return;const bounds=el.getBoundingClientRect(),p={x:e.clientX-bounds.left,y:e.clientY-bounds.top},hit=view.pick(p);if(hit&&hit.kind!=='exit')state.interact(hit.id);else{const floor=view.floorPoint(p);if(floor&&floor.x>=0&&floor.x<10&&floor.y>=0&&floor.y<10)state.walkTo(floor);}};
      window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset);el.addEventListener('pointerup',tap);
      let report=0;app.ticker.maxFPS=30;
      app.ticker.add(ticker=>{const dt=Math.min(.05,ticker.deltaMS/1000);const keyInput={x:keys.has('d')||keys.has('ArrowRight')?1:keys.has('a')||keys.has('ArrowLeft')?-1:0,y:keys.has('s')||keys.has('ArrowDown')?1:keys.has('w')||keys.has('ArrowUp')?-1:0};const heldBrake=state.brake;state.brake=heldBrake||keys.has(' ');state.tick(dt,input.current??keyInput);if(state.mode==='home')view.home(state.homeFrame(dt),app.screen.width,app.screen.height);else view.drive(state.driveFrame(dt,reduced.matches),app.screen.width,app.screen.height);report+=dt;if(report>.25){report=0;setProgress(state.progress);setBraking(state.brake);}state.brake=heldBrake;});
      dispose=()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset);el.removeEventListener('pointerup',tap);app.destroy(true,{children:true});demo.current=null;};
    })().catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:'Impossible de charger cet aperçu.');});
    return()=>{cancelled=true;dispose();};
  },[]);
  const chooseMode=(next:'home'|'drive')=>{if(demo.current){demo.current.mode=next;demo.current.brake=false;}input.current=null;setBraking(false);setMode(next);};
  const release=()=>{if(demo.current)demo.current.brake=false;setBraking(false);};
  const button='min-h-11 rounded-xl border border-white/25 bg-[#304d46]/95 px-4 py-2 text-sm font-semibold text-[#fff5df] focus-visible:outline-2 focus-visible:outline-[#f1d381]';
  return <main className="relative h-[100dvh] overflow-hidden bg-[#b5d6d7]">
    <div ref={host} className="absolute inset-0 touch-none" aria-label={mode==='home'?'Maison en vue rapprochée interactive':'Conduite en vue de poursuite'}/>
    <header className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#263f39]/95 p-3 text-[#fff5df] sm:inset-x-6 sm:top-5">
      <div><h1 className="text-lg font-bold">DakarLife · vue rapprochée</h1><p className="text-xs text-white/75">{mode==='home'?'Marche, explore et utilise les meubles.':'De Plateau à Almadies, derrière ta voiture.'}</p></div>
      <div className="flex flex-wrap gap-2"><button className={button} aria-pressed={mode==='home'} onClick={()=>chooseMode('home')}>Maison</button><button className={button} aria-pressed={mode==='drive'} onClick={()=>chooseMode('drive')}>Conduite</button><Link href="/game" className={button}>Jouer</Link></div>
    </header>
    {!ready&&!error&&<p className="absolute left-1/2 top-1/2 -translate-x-1/2 rounded-xl bg-[#304d46] px-5 py-3 text-white">Chargement de l’aperçu…</p>}
    {error&&<p role="alert" className="absolute inset-x-5 top-1/2 rounded-xl bg-[#304d46] p-5 text-white">{error}</p>}
    {mode==='home'?<>
      <div className="absolute right-3 top-32 flex gap-2"><button className={button} aria-label="Tourner à gauche" onClick={()=>{if(demo.current)demo.current.angle=(demo.current.angle+3)%4;}}>↶</button><button className={button} aria-label="Tourner à droite" onClick={()=>{if(demo.current)demo.current.angle=(demo.current.angle+1)%4;}}>↷</button></div>
      <div className="absolute bottom-5 left-3 right-3 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-[70%] rounded-2xl bg-[#263f39]/95 p-3 text-white"><p className="mb-2 text-xs">Touche le sol ou marche avec les flèches / WASD.</p><div className="flex flex-wrap gap-2">{[['bed','Se reposer'],['fridge','Manger'],['shower','Se laver'],['iso-sofa','S’asseoir']].map(([id,label])=><button key={id} className={button} onClick={()=>demo.current?.interact(id)}>{label}</button>)}</div></div>
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#263f39]/95 p-2" aria-label="Déplacement">{[[0,-1,'Avancer','↑'],[-1,0,'Gauche','←'],[0,1,'Reculer','↓'],[1,0,'Droite','→']].map(([x,y,label,icon],i)=><button key={String(label)} aria-label={String(label)} className={`${button} h-11 w-11 !px-0 ${i===0?'col-start-2':i===1?'col-start-1':''}`} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);input.current={x:Number(x),y:Number(y)};}} onPointerUp={()=>{input.current=null;}} onPointerCancel={()=>{input.current=null;}} onLostPointerCapture={()=>{input.current=null;}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.current={x:Number(x),y:Number(y)};}}} onKeyUp={()=>{input.current=null;}} onBlur={()=>{input.current=null;}}>{icon}</button>)}</div>
      </div>
    </>:<div className="absolute bottom-5 left-3 right-3 rounded-2xl bg-[#263f39]/95 p-4 text-white sm:left-auto sm:w-96">
      <label htmlFor="preview-car" className="text-xs">Voiture et couleur</label><select id="preview-car" value={selection} className="mt-1 min-h-11 w-full rounded-xl bg-[#3f6056] px-3 text-sm" onChange={e=>{setSelection(e.target.value);if(demo.current)demo.current.car=VEHICLES.find(car=>car.id===e.target.value)!;}}>{VEHICLES.map(car=><option key={car.id} value={car.id}>{car.name}</option>)}</select>
      <p className="mt-3 text-sm">Trajet guidé · {braking?0:(demo.current?.car.speed??20)*8} km/h</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-[#e7c569]" style={{width:`${progress*100}%`}}/></div>
      <div className="mt-3 flex gap-2"><button className={`${button} grow`} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);if(demo.current)demo.current.brake=true;setBraking(true);}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(demo.current)demo.current.brake=true;setBraking(true);}}} onKeyUp={release} onBlur={release}>{braking?'Frein maintenu':'Maintenir pour freiner'}</button><button className={button} onClick={()=>demo.current?.restartDrive()}>Repartir</button></div>
    </div>}
  </main>;
}
