'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {loadVertexAnimation,loadFatouAnimation} from '@/lib/vertex-npc-animation';
import {disposeStudy} from '@/lib/city-study-kit';

export default function DressFittingPreview(){
 const host=useRef<HTMLDivElement>(null),moving=useRef(false);
 const [palette,setPalette]=useState(0);const paletteRef=useRef(0);paletteRef.current=palette;
 const [walk,setWalk]=useState(false),[status,setStatus]=useState('Chargement…');moving.current=walk;
 useEffect(()=>{const el=host.current;if(!el)return;let alive=true,frame=0,last=performance.now();
 const scene=new T.Scene();scene.background=new T.Color('#282a2a');scene.add(new T.HemisphereLight(0xffffff,0x777777,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,4,4);scene.add(light);
 const camera=new T.PerspectiveCamera(35,1,.01,30);camera.position.set(.3,1.05,3.4);
 let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true});}catch{setStatus('Aperçu 3D indisponible');return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;el.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.85,0);controls.enableDamping=true;controls.minDistance=.3;controls.maxDistance=5;
 const resize=()=>{const w=el.clientWidth,h=Math.max(1,el.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
 let model:T.Group|undefined,mixer:T.AnimationMixer|undefined,actions:T.AnimationAction[]=[],active=-1;
 void Promise.all([new GLTFLoader().loadAsync('/api/vertex-preview?asset=dress-study'),loadVertexAnimation('idle'),loadFatouAnimation('walk')]).then(([gltf,idle,walking])=>{if(!alive){disposeStudy(gltf.scene);return;}model=gltf.scene;model.traverse(o=>{if(o instanceof T.Mesh)o.frustumCulled=false;});scene.add(model);
 // Hue-shift the textured dress and its plain patches together. Hair and skin
 // are intentionally untouched; this is a palette review, not NPC fitting.
 const shades=[0,.25,.48,.65,.82];
 model.traverse(o=>{if(!(o instanceof T.Mesh)||!['MeshySenegalDressStudy','Local_green_side_panels','Sleeve_lining_study'].includes(o.name))return;
  for(const material of (Array.isArray(o.material)?o.material:[o.material])){if(!(material instanceof T.MeshStandardMaterial))continue;
   const original=material.color.clone();material.onBeforeCompile=shader=>{shader.uniforms.dressHue={get value(){return shades[paletteRef.current]}};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    uniform float dressHue;
    vec3 shiftDressHue(vec3 c,float a){float cs=cos(a*6.2831853),sn=sin(a*6.2831853);mat3 m=mat3(.299+.701*cs+.168*sn,.299-.299*cs-.328*sn,.299-.3*cs+1.25*sn,.587-.587*cs+.33*sn,.587+.413*cs+.035*sn,.587-.588*cs-1.05*sn,.114-.114*cs-.497*sn,.114-.114*cs+.292*sn,.114+.886*cs-.203*sn);return clamp(m*c,0.0,1.0);}`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = shiftDressHue(diffuseColor.rgb, dressHue);');
   };material.customProgramCacheKey=()=> 'dress-palette-v1';material.color.copy(original);material.needsUpdate=true;
  }});
 mixer=new T.AnimationMixer(model);actions=[mixer.clipAction(idle),mixer.clipAction(walking)];setStatus('Glisse pour tourner · pince ou défile pour zoomer');}).catch(e=>{if(alive)setStatus('Impossible de charger : '+String(e));});
 const draw=(now:number)=>{frame=requestAnimationFrame(draw);const dt=Math.min((now-last)/1000,.05);last=now;const next=moving.current?1:0;if(actions.length&&active!==next){actions[next].reset().play();if(active>=0)actions[next].crossFadeFrom(actions[active],.2,false);active=next;}mixer?.update(dt);controls.update();renderer.render(scene,camera);};frame=requestAnimationFrame(draw);
 return()=>{alive=false;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();mixer?.stopAllAction();if(model)disposeStudy(model);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-5xl"><h1 className="text-2xl font-bold">Essayage · robe sénégalaise</h1><p className="my-3 text-sm text-amber-200">Prototype local : les manches présentent encore des défauts en mouvement.</p><div ref={host} className="h-[70dvh] min-h-[420px] overflow-hidden rounded-xl touch-none"/><p role="status" className="my-2 text-sm">{status}</p><label className="block my-3 text-sm">Couleur de la robe<select value={palette} onChange={e=>setPalette(Number(e.target.value))} className="ml-3 rounded bg-stone-800 p-2"><option value="0">Vert original</option><option value="1">Bleu-vert</option><option value="2">Bleu</option><option value="3">Violet</option><option value="4">Rose</option></select></label><p className="my-2 text-sm text-stone-300">Étude de cinq couleurs sur le même modèle ; les essayages sur les personnages restent à faire.</p><div className="flex gap-2"><button className="rounded bg-white/15 p-3" aria-pressed={!walk} onClick={()=>setWalk(false)}>Debout</button><button className="rounded bg-white/15 p-3" aria-pressed={walk} onClick={()=>setWalk(true)}>Marcher</button><a className="p-3 underline" href="/vertex-npc-gallery">Personnages</a></div></div></main>;
}
