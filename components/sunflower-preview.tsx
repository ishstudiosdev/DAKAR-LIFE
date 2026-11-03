'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {loadVertexAnimation} from '@/lib/vertex-npc-animation';
import {disposeStudy} from '@/lib/city-study-kit';
import {createOutfitTint} from '@/lib/vertex-outfit-tint';

export default function SunflowerPreview(){
 const host=useRef<HTMLDivElement>(null),moving=useRef(false);
 const setView=useRef<(view:'front'|'side'|'back'|'face')=>void>(()=>{});
 const [walk,setWalk]=useState(false),[status,setStatus]=useState('Chargement…');moving.current=walk;
 const [color,setColor]=useState('original');const colorRef=useRef('original');colorRef.current=color;
 useEffect(()=>{const el=host.current;if(!el)return;let alive=true,frame=0,last=performance.now();
 const scene=new T.Scene();scene.background=new T.Color('#282a2a');scene.add(new T.HemisphereLight(0xffffff,0x777777,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,4,4);scene.add(light);
 const camera=new T.PerspectiveCamera(35,1,.01,30);camera.position.set(.3,1.05,3.4);
 let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true});}catch{setStatus('Aperçu 3D indisponible');return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;el.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.85,0);controls.enableDamping=true;controls.minDistance=.3;controls.maxDistance=5;
 setView.current=view=>{const close=view==='face';controls.target.set(0,close?1.48:.85,0);const d=close?.8:3.4;camera.position.copy(controls.target).add(new T.Vector3(view==='side'?d:0,close?0:.2,view==='back'?-d:view==='side'?0:d));controls.update();};
 const resize=()=>{const w=el.clientWidth,h=Math.max(1,el.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
 let model:T.Group|undefined,mixer:T.AnimationMixer|undefined,actions:T.AnimationAction[]=[],active=-1;const tints:Array<(color:string)=>void>=[];
 const hairTime={value:0},hairMotion={value:0};
 void Promise.all([new GLTFLoader().loadAsync('/api/vertex-preview?asset=sunflower-study'),loadVertexAnimation('idle'),loadVertexAnimation('walk')]).then(([gltf,idle,walking])=>{if(!alive){disposeStudy(gltf.scene);return;}model=gltf.scene;model.traverse(o=>{if(o instanceof T.Mesh){o.frustumCulled=false;if(o.name==='SunflowerOutfitStudy')tints.push(createOutfitTint(o));}});scene.add(model);
 model.traverse(o=>{if(o.name==='StarterAfro')o.visible=false;if(o.name==='MeshyCornrows')o.visible=true;
  if(o.name==='MeshyStraightHairStudy'&&o instanceof T.Mesh){
   for(const material of Array.isArray(o.material)?o.material:[o.material]){
    if(!(material instanceof T.MeshStandardMaterial))continue;
    material.onBeforeCompile=shader=>{
     shader.uniforms.hairTime=hairTime;shader.uniforms.hairMotion=hairMotion;
     shader.vertexShader='uniform float hairTime; uniform float hairMotion;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
      float loose=1.0-smoothstep(1.25,1.47,position.y);
      float weight=loose*loose*hairMotion;
      transformed.x+=sin(hairTime*3.6+position.x*4.0)*.009*weight;
      transformed.z+=sin(hairTime*3.6+1.1+position.x*4.0)*.006*weight;`);
    };material.customProgramCacheKey=()=> 'straight-hair-preview-motion-v1';material.needsUpdate=true;
   }
  }
 });
 mixer=new T.AnimationMixer(model);actions=[mixer.clipAction(idle),mixer.clipAction(walking)];setStatus('Glisse pour tourner · pince ou défile pour zoomer');}).catch(e=>{if(alive)setStatus('Impossible de charger : '+String(e));});
 const palette:Record<string,string>={original:'#ffffff',warm:'#e7bba0',cool:'#a9d8d0',dark:'#999aaa'};let lastColor='';
 const draw=(now:number)=>{if(model&&lastColor!==colorRef.current){for(const tint of tints)tint(palette[colorRef.current]||'#ffffff');lastColor=colorRef.current;}frame=requestAnimationFrame(draw);const dt=Math.min((now-last)/1000,.05);last=now;const next=moving.current?1:0;if(actions.length&&active!==next){actions[next].reset().play();if(active>=0)actions[next].crossFadeFrom(actions[active],.2,false);active=next;}mixer?.update(dt);hairTime.value+=dt;hairMotion.value=T.MathUtils.damp(hairMotion.value,moving.current?1:0,5,dt);controls.update();renderer.render(scene,camera);};frame=requestAnimationFrame(draw);
 return()=>{alive=false;setView.current=()=>{};cancelAnimationFrame(frame);observer.disconnect();controls.dispose();mixer?.stopAllAction();if(model)disposeStudy(model);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-5xl"><h1 className="text-2xl font-bold">Essayage · robe soleil en wax</h1><p className="my-3 text-sm text-amber-200">Prototype local · ajustement de la tenue en cours.</p><div ref={host} className="h-[70dvh] min-h-[420px] overflow-hidden rounded-xl touch-none"/><p role="status" className="my-2 text-sm">{status}</p><label className="block my-3 text-sm">Teinte de la tenue <select className="rounded bg-stone-800 p-2" value={color} onChange={e=>setColor(e.target.value)}><option value="original">Originale</option><option value="warm">Chaud</option><option value="cool">Froid</option><option value="dark">Sombre</option></select></label><div className="flex flex-wrap gap-2"><button className="rounded bg-white/15 p-3" aria-pressed={!walk} onClick={()=>setWalk(false)}>Debout</button><button className="rounded bg-white/15 p-3" aria-pressed={walk} onClick={()=>setWalk(true)}>Marcher</button>{([['front','Face'],['side','Profil'],['back','Dos'],['face','Gros plan']] as const).map(([view,label])=><button key={view} className="rounded bg-white/15 p-3" onClick={()=>setView.current(view)}>{label}</button>)}<a className="p-3 underline" href="/vertex-npc-gallery">Personnages</a></div></div></main>;
}

