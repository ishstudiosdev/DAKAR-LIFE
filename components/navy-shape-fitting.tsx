'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {attachOutfitToCharacter,syncOutfitMorphs} from '@/lib/vertex-outfit-rig';
import {loadVertexAnimation} from '@/lib/vertex-npc-animation';
import {disposeStudy} from '@/lib/city-study-kit';

const controls=['Large Arms','Large Torso','Large Hips','Large Legs','Large Breasts','Large Butt','Muscles'] as const;
export default function NavyShapeFitting(){
 const host=useRef<HTMLDivElement>(null), values=useRef<Record<string,number>>({}),motionRef=useRef('idle');
 const [shapes,setShapes]=useState<Record<string,number>>({}),[motion,setMotion]=useState('idle'),[status,setStatus]=useState('Chargement…');
 values.current=shapes;motionRef.current=motion;
 useEffect(()=>{
  const el=host.current;if(!el)return;let alive=true,frame=0;const scene=new T.Scene();scene.background=new T.Color('#282a2a');
  const camera=new T.PerspectiveCamera(35,1,.01,30);camera.position.set(.3,1.05,3.4);
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true});}catch{setStatus('Aperçu 3D indisponible');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;el.appendChild(renderer.domElement);
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,.85,0);orbit.enableDamping=true;orbit.minDistance=.3;orbit.maxDistance=5;
  scene.add(new T.HemisphereLight(0xffffff,0x777777,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,4,4);scene.add(light);
  const resize=()=>{renderer.setSize(el.clientWidth,el.clientHeight);camera.aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let model:T.Group|undefined,body:T.Mesh|undefined,garment:T.SkinnedMesh|undefined,mixer:T.AnimationMixer|undefined,actions:T.AnimationAction[]=[],active=-1;const clock=new T.Clock();
  Promise.all([new GLTFLoader().loadAsync('/api/vertex-preview?asset=navy-morph-host'),new GLTFLoader().loadAsync('/api/vertex-preview?asset=navy-morph-garment'),...(['idle','walk','run','sit'] as const).map(loadVertexAnimation)]).then(([base,clothing,...clips])=>{
   if(!alive){disposeStudy(base.scene);disposeStudy(clothing.scene);return;}
   model=base.scene;model.traverse(o=>{if(o instanceof T.Mesh){o.frustumCulled=false;if(o.name.startsWith('NavyOutfitStudy'))o.visible=false;if(o.morphTargetDictionary?.['Large Hips']!==undefined)body=o;if(o.name==='StarterAfro')o.visible=false;}});
   clothing.scene.traverse(o=>{if(o instanceof T.SkinnedMesh&&o.morphTargetDictionary?.['Large Hips']!==undefined)garment=o;});
   if(!body||!garment)throw new Error('Modèle ou tenue personnalisable introuvable');
   attachOutfitToCharacter(model,garment);scene.add(model);mixer=new T.AnimationMixer(model);actions=clips.map(c=>mixer!.clipAction(c));actions[3].setLoop(T.LoopOnce,1);actions[3].clampWhenFinished=true;setStatus('Glisse pour tourner · pince ou défile pour zoomer');
  }).catch(error=>{if(alive)setStatus('Chargement impossible : '+String(error));});
  const draw=()=>{frame=requestAnimationFrame(draw);const dt=Math.min(clock.getDelta(),.05);if(body&&garment){model?.traverse(o=>{if(o instanceof T.Mesh&&o.morphTargetInfluences&&o.morphTargetDictionary)for(const [name,value] of Object.entries(values.current)){const i=o.morphTargetDictionary[name];if(i!==undefined&&o!==garment)o.morphTargetInfluences[i]=value;}});syncOutfitMorphs(body,garment);}const next=['idle','walk','run','sit'].indexOf(motionRef.current);if(actions.length&&active!==next){actions[next].reset().play();if(active>=0)actions[next].crossFadeFrom(actions[active],.2,false);active=next;}mixer?.update(dt);orbit.update();renderer.render(scene,camera);};draw();
  return()=>{alive=false;cancelAnimationFrame(frame);observer.disconnect();orbit.dispose();mixer?.stopAllAction();if(model)disposeStudy(model);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-5xl"><h1 className="text-2xl font-bold">Essayage · morphologie et ensemble bleu</h1><p className="my-3 text-amber-200">Essai local : les formes et les animations restent à ajuster.</p><div ref={host} className="h-[65dvh] min-h-[400px] touch-none overflow-hidden rounded-xl"/><p role="status" className="my-2 text-sm">{status}</p><div className="flex flex-wrap gap-2">{[['idle','Debout'],['walk','Marcher'],['run','Courir'],['sit','Assis']].map(([id,label])=><button key={id} className="rounded bg-white/15 p-3" aria-pressed={motion===id} onClick={()=>setMotion(id)}>{label}</button>)}</div><div className="grid gap-3 py-4 sm:grid-cols-2">{controls.map(name=><label className="block rounded bg-white/5 p-3" key={name}>{name} · {Math.round((shapes[name]||0)*100)}%<input className="block w-full" type="range" min="0" max="0.8" step="0.05" value={shapes[name]||0} onChange={e=>setShapes(v=>({...v,[name]:Number(e.target.value)}))}/></label>)}</div><button className="rounded bg-white/15 p-3" onClick={()=>setShapes(Object.fromEntries(controls.map(n=>[n,0])))}>Réinitialiser</button></div></main>;
}

