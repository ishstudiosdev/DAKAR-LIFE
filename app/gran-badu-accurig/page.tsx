'use client';
import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {disposeStudy} from '@/lib/city-study-kit';

export default function GranBadouAccurigPreview() {
  const host = useRef<HTMLDivElement>(null);
  const motion = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('Chargement…');
  useEffect(() => {
    const el = host.current; if (!el) return;
    let alive = true, frame = 0;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#292b29');
    scene.add(new THREE.HemisphereLight('#fff4e3', '#77716a', 2));
    const light = new THREE.DirectionalLight('#ffffff', 2); light.position.set(3, 5, 4); scene.add(light);
    const camera = new THREE.PerspectiveCamera(35, 1, .01, 30); camera.position.set(0, 1.1, 4.1);
    const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; el.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, .88, 0); controls.enableDamping = true; controls.minDistance = 1; controls.maxDistance = 7; controls.update();
    const resize = () => {camera.aspect = el.clientWidth / Math.max(1, el.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(el.clientWidth, el.clientHeight);};
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    let mixer: THREE.AnimationMixer | undefined, action: THREE.AnimationAction | undefined, last = performance.now(), active = false;
    void new GLTFLoader().loadAsync('/api/gran-badu-accurig').then(({scene: model}) => {
      if (!alive) {disposeStudy(model); return;}
      const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      const scale = 1.7 / size.y; model.scale.setScalar(scale); model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale); scene.add(model);
      setStatus('Texture originale · nouveau rig AccuRIG · animation expérimentale');
      mixer = new THREE.AnimationMixer(model);
      void fetch('/api/gran-badu-accurig-idle').then(r => {if(!r.ok) throw Error('animation'); return r.json();}).then(json => {if(alive && mixer) action = mixer.clipAction(THREE.AnimationClip.parse(json));}).catch(() => {if(alive) setStatus('Animation indisponible');});
    }).catch(() => {if (alive) setStatus('Impossible de charger le modèle local.');});
    const draw = () => {frame = requestAnimationFrame(draw); const now=performance.now(), delta=Math.min(.05,(now-last)/1000); last=now; if(action && motion.current!==active){if(motion.current) action.reset().fadeIn(.2).play(); else action.fadeOut(.2); active=motion.current;} mixer?.update(delta); controls.update(); renderer.render(scene, camera);}; draw();
    return () => {alive = false; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose(); disposeStudy(scene); renderer.dispose(); renderer.domElement.remove();};
  }, []);
  return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-5xl"><h1 className="text-2xl font-bold">Gran Badou · AccuRIG et texture</h1><p className="my-3 text-sm text-amber-200">Aperçu local : glisse pour tourner · pince ou défile pour zoomer.</p><div ref={host} className="h-[75dvh] min-h-[400px] overflow-hidden rounded-xl touch-none"/><p role="status" className="mt-3 text-sm">{status}</p><div className="mt-3 flex gap-2"><button className="rounded bg-white/15 px-4 py-2" onClick={()=>{motion.current=false;setPlaying(false);}} aria-pressed={!playing}>Pose</button><button className="rounded bg-white/15 px-4 py-2" onClick={()=>{motion.current=true;setPlaying(true);}} aria-pressed={playing}>Regarder autour · essai</button></div></div></main>;
}
