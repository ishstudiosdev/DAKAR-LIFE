"use client";
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MALE_REVIEW_MODEL_URL,maleClipInPlace,prepareMalePreviewMaterials,type MaleReviewMotion} from '@/lib/male-model';

export function MaleModelPreview(){
  const mount=useRef<HTMLDivElement>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
  const [motion,setMotion]=useState<MaleReviewMotion>('rest');
  const choose=useRef<(motion:MaleReviewMotion)=>void>(()=>{});
  const frameView=useRef<(view:'front'|'side'|'back'|'face')=>void>(()=>{});
  useEffect(()=>{
    const host=mount.current;if(!host)return;
    let disposed=false,frame=0,mixer:THREE.AnimationMixer|undefined,source:THREE.Group|undefined;
    const release=(root:THREE.Object3D)=>{
      const textures=new Set<THREE.Texture>();root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);m.dispose();}}});
      for(const texture of textures)texture.dispose();
    };
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{setStatus('error');return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    renderer.domElement.setAttribute('aria-label','Modèle masculin Meshy en trois dimensions');host.appendChild(renderer.domElement);
    const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xffffff,0x403c38,1.5));
    const key=new THREE.DirectionalLight(0xfff4e8,2.2);key.position.set(-3,4,4);scene.add(key);
    const fill=new THREE.DirectionalLight(0xffffff,.9);fill.position.set(3,2,3);scene.add(fill);
    const camera=new THREE.PerspectiveCamera(38,1,.01,30);camera.position.set(0,1.1,3.6);
    const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.92,0);controls.enableDamping=true;
    controls.minDistance=.45;controls.maxDistance=6;controls.maxPolarAngle=Math.PI*.95;controls.update();
    const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    frameView.current=view=>{
      const target=view==='face'?new THREE.Vector3(0,1.58,0):new THREE.Vector3(0,.92,0);
      controls.target.copy(target);const offsets={front:[0,.18,3.6],side:[3.6,.18,0],back:[0,.18,-3.6],face:[0,.02,.8]};
      camera.position.copy(target).add(new THREE.Vector3(...offsets[view]));controls.update();
    };
    new GLTFLoader().load(MALE_REVIEW_MODEL_URL,gltf=>{
      if(disposed){release(gltf.scene);return;}source=gltf.scene;prepareMalePreviewMaterials(source);
      source.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(source),height=box.max.y-box.min.y;
      if(!Number.isFinite(height)||height<=0){release(source);source=undefined;setStatus('error');return;}
      const pivot=new THREE.Group(),factor=1.8/height;pivot.scale.setScalar(factor);
      pivot.position.set(-(box.min.x+box.max.x)*factor/2,-box.min.y*factor,-(box.min.z+box.max.z)*factor/2);
      pivot.add(source);scene.add(pivot);mixer=new THREE.AnimationMixer(source);
      let hips:THREE.Object3D|undefined;source.traverse(o=>{if(/^mixamorig:?Hips$/.test(o.name))hips=o;});
      const actions=new Map(gltf.animations.map(clip=>[clip.name,mixer!.clipAction(maleClipInPlace(clip,hips?.position??new THREE.Vector3()))]));
      choose.current=mode=>{
        mixer?.stopAllAction();
        if(mode!=='rest')actions.get(mode)?.reset().setLoop(THREE.LoopRepeat,Infinity).play();
        setMotion(mode);
      };
      setStatus('ready');
    },undefined,error=>{if(!disposed){console.error('Male preview load failed',error);setStatus('error');}});
    const clock=new THREE.Clock();
    const draw=()=>{frame=requestAnimationFrame(draw);mixer?.update(Math.min(clock.getDelta(),.1));controls.update();renderer.render(scene,camera);};draw();
    return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();choose.current=()=>{};frameView.current=()=>{};
      mixer?.stopAllAction();if(source){mixer?.uncacheRoot(source);release(source);}controls.dispose();renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <section aria-label="Test du modèle masculin" className="space-y-3">
    <div ref={mount} aria-busy={status==='loading'} className="relative h-[520px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#32291f] sm:h-[680px]">
      {status!=='ready'&&<p role="status" className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-[#32291f] p-5 text-center text-white/70">{status==='loading'?'Chargement du modèle masculin…':'Le modèle 3D n’a pas pu être chargé.'}</p>}
    </div>
    <p role="status" className="text-sm text-white/70">{status==='ready'?`Modèle masculin prêt · ${{rest:'Pose de référence',Walking:'Marche',Running:'Course'}[motion]}`:'Import en cours'}</p>
    <div className="flex flex-wrap gap-2" aria-label="Animation du modèle masculin">{(['rest','Walking','Running'] as const).map(mode=><button type="button" key={mode} disabled={status!=='ready'} aria-pressed={motion===mode} onClick={()=>choose.current(mode)} className={`min-h-11 rounded-xl px-4 py-3 text-sm disabled:opacity-40 ${motion===mode?'bg-[#dfb36e] text-black':'bg-white/10 text-white'}`}>{{rest:'Pose de référence',Walking:'Marche',Running:'Course'}[mode]}</button>)}</div>
    <div className="flex flex-wrap gap-2" aria-label="Cadrage masculin">{(['front','side','back','face'] as const).map(view=><button type="button" key={view} onClick={()=>frameView.current(view)} className="min-h-11 rounded-xl border border-white/20 px-4 py-3 text-sm">{{front:'Face',side:'Profil',back:'Dos',face:'Visage'}[view]}</button>)}</div>
    <p className="text-xs text-white/55">Glisse pour tourner · pince ou défile pour zoomer. Les animations restent sur place pour l’inspection.</p>
  </section>;
}
