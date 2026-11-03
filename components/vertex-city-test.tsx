'use client';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {CITY_LAYOUT,CITY_WALK_RADIUS,cityWalkable,applyCityEditorDocument,createDefaultEditorDocument} from '@/lib/dakar-city-layout';
import {loadEditorDocument,parseEditorDocument} from '@/lib/dakar-editor-data';
import {createDakarCityArt} from '@/lib/dakar-city-art';
import {createDakarMaterials} from '@/lib/dakar-materials';
import {disposeStudy} from '@/lib/city-study-kit';
import {parseVertexAppearance,VERTEX_TEST_KEY} from '@/lib/vertex-test-appearance';
import {installBraidMotion} from './vertex-braid-motion';
import {World3DControls,type MovementInput} from './world-3d-controls';

export default function VertexCityTest(){
 const host=useRef<HTMLDivElement>(null),touch=useRef<MovementInput>({x:0,y:0});
 const [status,setStatus]=useState('Loading Original Dakar and your character…');
 useEffect(()=>{
  const el=host.current;if(!el)return;let disposed=false,frame=0;
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{setStatus('Unable to start 3D. Enable hardware acceleration and refresh.');return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.domElement.style.touchAction='none';el.appendChild(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#c5d5ce');scene.fog=new T.Fog('#c5d5ce',90,210);scene.add(new T.HemisphereLight('#f5eedc','#968d79',2));
  const sun=new T.DirectionalLight('#fff0d4',2.5);sun.position.set(-30,60,30);scene.add(sun);
  const camera=new T.PerspectiveCamera(43,1,.1,250),orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=2;orbit.maxDistance=22;orbit.maxPolarAngle=Math.PI*.485;
  const actor=new T.Group();scene.add(actor);let mixer:T.AnimationMixer|undefined,actions:T.AnimationAction[]=[],active=-1,updateHair:(dt:number)=>void=()=>{};
  const keys=new Set<string>();let city:ReturnType<typeof createDakarCityArt>|undefined;let last=performance.now();
  const resize=()=>{const w=el.clientWidth,h=Math.max(1,el.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const down=(e:KeyboardEvent)=>{if((e.target as HTMLElement)?.closest('button,input,select,textarea,a'))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);}};
  const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());const clear=()=>{keys.clear();touch.current={x:0,y:0};};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  const forward=new T.Vector3(),right=new T.Vector3(),move=new T.Vector3();
  const draw=(now:number)=>{frame=requestAnimationFrame(draw);const dt=Math.min((now-last)/1000,.05);last=now;if(document.hidden)return;
   const x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+touch.current.x;
   const y=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+touch.current.y;
   camera.getWorldDirection(forward);forward.y=0;forward.normalize();right.crossVectors(forward,camera.up).normalize();move.copy(right).multiplyScalar(x).addScaledVector(forward,-y);if(move.lengthSq()>1)move.normalize();
   let moving=false;if(city&&actions.length&&move.lengthSq()>.001){const before=actor.position.clone();const next={x:before.x+move.x*2.3*dt,z:before.z+move.z*2.3*dt};if(cityWalkable(next,CITY_WALK_RADIUS)){actor.position.x=next.x;actor.position.z=next.z;moving=true;actor.rotation.y=Math.atan2(move.x,move.z);}const delta=actor.position.clone().sub(before);camera.position.add(delta);orbit.target.add(delta);}
   const next=moving?1:0;if(actions.length&&active!==next){actions[next].reset().play();if(active>=0)actions[next].crossFadeFrom(actions[active],.2,false);active=next;}mixer?.update(dt);updateHair(dt);orbit.update();renderer.render(scene,camera);
  };frame=requestAnimationFrame(draw);
  void(async()=>{try{
   let doc=loadEditorDocument();if(!doc){const response=await fetch('/maps/dakar-editor.json',{cache:'no-store'});if(response.ok)doc=parseEditorDocument(await response.json());}if(disposed)return;try{applyCityEditorDocument(doc||createDefaultEditorDocument());}catch{applyCityEditorDocument(createDefaultEditorDocument());}
   city=createDakarCityArt(createDakarMaterials());scene.add(city.root);actor.position.set(CITY_LAYOUT.spawn.x,.19,CITY_LAYOUT.spawn.z);orbit.target.set(actor.position.x,1.3,actor.position.z);camera.position.set(actor.position.x+4,3.5,actor.position.z+6);orbit.update();
   let raw:string|null=null;try{raw=sessionStorage.getItem(VERTEX_TEST_KEY);}catch{}const appearance=parseVertexAppearance(raw);
   const [g,...clips]=await Promise.all([new GLTFLoader().loadAsync('/api/vertex-preview'),...['idle','walk'].map(async id=>{const r=await fetch('/api/vertex-preview?asset='+id);if(!r.ok)throw Error('Animation unavailable');return T.AnimationClip.parse(await r.json());})]);
   if(disposed){disposeStudy((g as Awaited<ReturnType<GLTFLoader['loadAsync']>>).scene);return;}
   const model=(g as Awaited<ReturnType<GLTFLoader['loadAsync']>>).scene;model.scale.setScalar(appearance.height/1.6254);actor.add(model);
   model.traverse(o=>{if(o.name==='StarterAfro')o.visible=appearance.hair==='afro';if(o.name==='MeshyCornrows')o.visible=appearance.hair==='cornrows';if(o instanceof T.Mesh){o.frustumCulled=false;for(const [name,i] of Object.entries(o.morphTargetDictionary||{}))if(o.morphTargetInfluences)o.morphTargetInfluences[i]=appearance.values[name]||0;}});
   updateHair=installBraidMotion(model);mixer=new T.AnimationMixer(model);actions=(clips as T.AnimationClip[]).map(c=>mixer!.clipAction(c));
   const loader=new T.TextureLoader();await Promise.all(['Body','Head'].map(async part=>{const texture=await loader.loadAsync('/api/vertex-preview?asset=skin-'+part+'-'+appearance.tone);if(disposed){texture.dispose();return;}texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;model.traverse(o=>{if(o instanceof T.Mesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof T.MeshStandardMaterial&&mat.name===part){mat.map=texture;mat.needsUpdate=true;}});}));
   if(!disposed)setStatus(raw?'Ready · WASD or touch arrows to walk · drag to rotate · scroll / pinch to zoom':'No lab selection found; showing default appearance. Return to the lab to choose one.');
  }catch(error){if(!disposed)setStatus('Test could not load: '+String(error));}})();
  return()=>{disposed=true;cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);mixer?.stopAllAction();orbit.dispose();disposeStudy(scene);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main className="relative h-[100dvh] overflow-hidden bg-[#26332d] text-white"><div ref={host} className="absolute inset-0"/><div className="absolute left-3 top-3 max-w-[80%] rounded-xl bg-black/75 p-3"><h1 className="font-bold">Dakar · character test</h1><p role="status" className="mt-1 text-xs">{status}</p><a href="/vertex-preview" className="mt-2 inline-block rounded bg-amber-400 px-3 py-2 text-sm font-bold text-black">Back to character lab</a></div><World3DControls input={touch} className="bottom-6"/></main>;
}
