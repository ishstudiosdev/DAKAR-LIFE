'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {NPC_CAST} from '@/lib/npc-catalog';
import {vertexNpcDesign} from '@/lib/vertex-npc-design';
import {OUTFIT_ASSIGNMENT_STUDIES,OUTFIT_STUDIES} from '@/lib/outfit-studies';
import {loadVertexPlayer,loadFatouAnimation,loadVertexAnimation} from '@/lib/vertex-player';
import {disposeStudy} from '@/lib/city-study-kit';
const cast=NPC_CAST.filter(p=>p.gender==='female');
const motionStudies:Record<string,string>={jumpsuit:'/jumpsuit-motion-fitting',leopard:'/leopard-motion-fitting',sunflower:'/sunflower-motion-fitting',burgundy:'/burgundy-motion-fitting',jilbab:'/jilbab-face-fitting',beige:'/beige-motion-fitting'};
export default function VertexNpcGallery(){
 const host=useRef<HTMLDivElement>(null);const [id,setId]=useState('marieme'),[walk,setWalk]=useState(false),[status,setStatus]=useState('Loading…');const motion=useRef(walk);motion.current=walk;
 const setView=useRef<(view:'front'|'side'|'back'|'face')=>void>(()=>{});
 const profile=cast.find(p=>p.id===id)??cast[0];
 const planned=OUTFIT_ASSIGNMENT_STUDIES.find(item=>item.npcId===profile.id);
 const outfit=planned&&OUTFIT_STUDIES.find(item=>item.id===planned.outfitId);
 useEffect(()=>{const el=host.current;if(!el)return;let alive=true,frame=0,last=performance.now();let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true});}catch{setStatus('WebGL unavailable');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;el.appendChild(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#282a2a');scene.add(new T.HemisphereLight(0xffffff,0x777777,2));const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(2,4,4);scene.add(sun);
  const camera=new T.PerspectiveCamera(35,1,.01,30);camera.position.set(.3,1.05,3.4);const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,.85,0);orbit.enableDamping=true;orbit.minDistance=.3;orbit.maxDistance=5;
  setView.current=view=>{const height=designHeight(),face=view==='face';orbit.target.set(0,face?height*.88:height*.5,0);const d=face?.7:3.4;camera.position.copy(orbit.target).add(new T.Vector3(view==='side'?d:0,face?0:.2,view==='back'?-d:view==='side'?0:d));orbit.update();};
  function designHeight(){return vertexNpcDesign(profile)?.appearance.height??1.63;}
  let model:T.Group|undefined,mixer:T.AnimationMixer|undefined,actions:T.AnimationAction[]=[],active=-1,update:(dt:number)=>void=()=>{};
  const resize=()=>{const w=el.clientWidth,h=Math.max(el.clientHeight,1);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const design=vertexNpcDesign(profile)!;setStatus('Loading local character…');
  void Promise.all([loadVertexPlayer(design.appearance,design.variant,design),loadVertexAnimation('idle'),design.variant==='fatou'?loadFatouAnimation('walk'):loadVertexAnimation('walk')]).then(([figure,idle,walking])=>{if(!alive){disposeStudy(figure.model);return;}model=figure.model;update=figure.updateHair;scene.add(model);mixer=new T.AnimationMixer(model);actions=[mixer.clipAction(idle),mixer.clipAction(walking)];setStatus(design.gym&&!figure.gymApplied?'Sport texture unavailable; showing the existing outfit. Drag to rotate · scroll / pinch to zoom':'Drag to rotate · scroll / pinch to zoom');}).catch(e=>{if(alive)setStatus('Could not load: '+String(e));});
  const draw=(now:number)=>{frame=requestAnimationFrame(draw);const dt=Math.min((now-last)/1000,.05);last=now;const next=motion.current?1:0;if(actions.length&&active!==next){actions[next].reset().play();if(active>=0)actions[next].crossFadeFrom(actions[active],.2,false);active=next;}mixer?.update(dt);update(dt);orbit.update();renderer.render(scene,camera);};frame=requestAnimationFrame(draw);
  return()=>{alive=false;setView.current=()=>{};cancelAnimationFrame(frame);observer.disconnect();orbit.dispose();mixer?.stopAllAction();if(model)disposeStudy(model);renderer.dispose();renderer.domElement.remove();};
 },[profile]);
 return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-6xl"><h1 className="text-2xl font-bold">DakarLife · female NPC studies</h1><p className="my-2 text-sm text-stone-300">Local studies using shared outfits, including a sport outfit. Individual tailoring, additional hairstyles and hijabs are still needed.</p><div className="grid gap-4 lg:grid-cols-[1fr_320px]"><section><div ref={host} className="h-[72dvh] min-h-[420px] rounded-xl overflow-hidden touch-none"/><p role="status" className="mt-2 text-sm">{status}</p></section><aside className="space-y-4"><label className="block">Character<select value={id} onChange={e=>setId(e.target.value)} className="mt-2 w-full rounded bg-stone-800 p-3">{cast.map(p=><option value={p.id} key={p.id}>{p.name} · {p.place}</option>)}</select></label><div className="rounded bg-white/5 p-3"><b>{profile.name}</b><p className="text-sm text-stone-300">{profile.role} · {profile.place}</p></div>{outfit&&<div className="rounded bg-white/5 p-3"><b>Planned outfit: {outfit.label}</b><p className="text-sm text-stone-300">Fitting in progress. The character above still wears her current outfit.</p>{planned&&<div className="mt-3"><p className="text-xs text-stone-300">Planned tint filters · original plus two variations</p><div className="mt-2 flex gap-2" aria-label="Planned tint filters">{planned.palette.map((tint,index)=><span key={tint} className="h-7 w-7 rounded-full border border-white/40" style={{backgroundColor:tint}} title={index===0?"Original texture":`Tint filter ${index}`} aria-label={index===0?"Original texture":`Tint filter ${index}`}/>)}</div></div>}{outfit.preview&&<a className="mt-2 inline-block underline" href={outfit.preview}>Open fitting study</a>}{motionStudies[outfit.id]&&<a className="mt-2 ml-3 inline-block underline" href={motionStudies[outfit.id]}>Compare motion study</a>}</div>}<div className="flex gap-2"><button className="rounded bg-white/15 p-3" aria-pressed={!walk} onClick={()=>setWalk(false)}>Standing</button><button className="rounded bg-white/15 p-3" aria-pressed={walk} onClick={()=>setWalk(true)}>Walking</button></div><div className="grid grid-cols-2 gap-2" aria-label="Camera views">{(['front','side','back','face'] as const).map(view=><button key={view} className="rounded bg-white/15 p-3 capitalize" onClick={()=>setView.current(view)}>{view}</button>)}</div><a className="block underline" href="/vertex-preview">Back to character studio</a></aside></div></div></main>;
}


