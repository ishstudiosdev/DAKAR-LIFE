'use client';
import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {disposeStudy} from '@/lib/city-study-kit';

export default function GranBadouPreview() {
 const host=useRef<HTMLDivElement>(null); const [status,setStatus]=useState('Chargement du modèle…');
 const [motion,setMotion]=useState<'standing'|'idle'|'yawn'|'walk'|'run'>('standing');const motionRef=useRef(motion);motionRef.current=motion;
 useEffect(()=>{
  const el=host.current;if(!el)return;let alive=true,frame=0;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#292b29');
  scene.add(new THREE.HemisphereLight('#fff4e3','#77716a',2));const light=new THREE.DirectionalLight('#ffffff',2);light.position.set(3,5,4);scene.add(light);
  const camera=new THREE.PerspectiveCamera(35,1,.01,30);camera.position.set(0,1.1,4.1);
  let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setStatus('Aperçu 3D indisponible.');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.88,0);controls.enableDamping=true;controls.minDistance=1;controls.maxDistance=7;controls.update();
  const resize=()=>{camera.aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let mixer:THREE.AnimationMixer|undefined,actions:Record<string,THREE.AnimationAction>={},active='standing',last=performance.now();
  void new GLTFLoader().loadAsync('/api/gran-badu-preview').then(({scene:model,animations})=>{
   if(!alive){disposeStudy(model);return;}const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const scale=1.70/size.y;model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);scene.add(model);
   mixer=new THREE.AnimationMixer(model);for(const clip of animations){const name=clip.name.toLowerCase();if(name==='walking')actions.walk=mixer.clipAction(clip);if(name==='running')actions.run=mixer.clipAction(clip);}
   for(const id of ['shopIdle','yawn'])void fetch('/api/meshy-npc-clip?npc=gran-badu&clip='+id).then(r=>{if(!r.ok)throw Error('Missing clip');return r.json()}).then(json=>{if(alive&&mixer)actions[id==='shopIdle'?'idle':id]=mixer.clipAction(THREE.AnimationClip.parse(json));}).catch(()=>{if(alive)setStatus('Animation en essai indisponible.');});
   setStatus('Modèle riggé · glisse pour tourner · pince ou défile pour zoomer');
  }).catch(()=>{if(alive)setStatus('Impossible de charger le modèle local.');});
  const draw=(now:number)=>{frame=requestAnimationFrame(draw);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;const next=motionRef.current;if(mixer&&next!==active&&(next==='standing'||actions[next])){const prior=actions[active],action=actions[next];if(action){action.reset().fadeIn(.2).play();prior?.fadeOut(.2);}else prior?.fadeOut(.2);active=next;}mixer?.update(dt);controls.update();renderer.render(scene,camera);};frame=requestAnimationFrame(draw);
  return()=>{alive=false;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();mixer?.stopAllAction();disposeStudy(scene);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-5xl"><h1 className="text-2xl font-bold">Gran Badou · aperçu Meshy</h1><p className="my-3 text-sm text-amber-200">Test local du personnage riggé et de ses animations.</p><div ref={host} className="h-[75dvh] min-h-[400px] overflow-hidden rounded-xl touch-none"/><p role="status" className="mt-3 text-sm">{status}</p><div className="mt-3 flex flex-wrap gap-2">{([['standing','Pose'],['idle','Debout · essai'],['yawn','Bâiller · essai'],['walk','Marcher'],['run','Courir']] as const).map(([id,label])=><button key={id} onClick={()=>setMotion(id)} aria-pressed={motion===id} className="min-h-11 rounded bg-white/15 px-4 py-2 aria-pressed:bg-amber-500 aria-pressed:text-black">{label}</button>)}</div></div></main>;
}
