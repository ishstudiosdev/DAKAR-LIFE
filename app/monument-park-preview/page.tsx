'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeStudy} from '@/lib/city-study-kit';

export default function MonumentParkPreview(){
 const host=useRef<HTMLDivElement>(null);const [status,setStatus]=useState('Chargement des modèles…');
 useEffect(()=>{
  const el=host.current;if(!el)return;let disposed=false,frame=0;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#b5cfda');scene.fog=new THREE.Fog('#b5cfda',100,220);
  const camera=new THREE.PerspectiveCamera(42,1,.1,300);camera.position.set(30,24,40);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,4,0);controls.enableDamping=true;controls.minDistance=12;controls.maxDistance=110;controls.maxPolarAngle=Math.PI*.48;controls.update();
  scene.add(new THREE.HemisphereLight('#f7f1df','#7d7659',2));const sun=new THREE.DirectionalLight('#fff0cf',2.3);sun.position.set(-25,55,35);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:150});scene.add(sun);
  const material=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.9});
  const add=(mesh:THREE.Mesh,x:number,y:number,z:number)=>{mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;};
  add(new THREE.Mesh(new THREE.PlaneGeometry(180,180),material('#b9a886')),0,-.06,0).rotation.x=-Math.PI/2;
  const stone=material('#cbb696'), trim=material('#a88c6d'), grass=material('#6a7c42'),leaf=material('#577343'), wood=material('#855d3b');
  add(new THREE.Mesh(new THREE.CylinderGeometry(20,20,.12,96),stone),0,.02,0);
  for(let i=0;i<4;i++)add(new THREE.Mesh(new THREE.CylinderGeometry(7.2-i*.7,7.2-i*.7,.22,96),i%2?stone:trim),0,.15+i*.22,0);
  const vegetation=new THREE.Group();scene.add(vegetation);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=Math.cos(a)*16,z=Math.sin(a)*16;
   const island=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.22,32),trim);island.position.set(x,.16,z);vegetation.add(island);
   const bed=new THREE.Mesh(new THREE.CylinderGeometry(2.05,2.05,.08,32),grass);bed.position.set(x,.3,z);vegetation.add(bed);
   for(let j=0;j<5;j++){const bush=new THREE.Mesh(new THREE.SphereGeometry(.3+(j%2)*.12,9,7),leaf);bush.scale.y=.65;bush.position.set(x+Math.cos(j*1.26)*1.1,.65,z+Math.sin(j*1.26)*1.1);vegetation.add(bush);}
   if(i%2===0){const seat=new THREE.Mesh(new THREE.BoxGeometry(2.3,.16,.65),wood);seat.position.set(x+Math.cos(a)*3,.58,z+Math.sin(a)*3);seat.rotation.y=-a;vegetation.add(seat);for(const n of [-.8,.8]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.15,.5,.5),trim);leg.position.set(n,-.3,0);seat.add(leg);}}
  }
  for(const [x,z] of [[-19,15],[19,15],[-19,-3],[19,-3]]){
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,4,9),wood);trunk.position.set(x,2,z);vegetation.add(trunk);
   for(let j=0;j<7;j++){const frond=new THREE.Mesh(new THREE.ConeGeometry(.42,3.5,7),leaf);const angle=j*Math.PI*2/7;frond.position.set(x+Math.cos(angle)*1.2,4,z+Math.sin(angle)*1.2);frond.rotation.z=Math.cos(angle)*1.05;frond.rotation.x=-Math.sin(angle)*1.05;vegetation.add(frond);}
  }
  const normalize=(model:THREE.Group,width:number,height:number,depth:number,x:number,z:number,rot:number)=>{const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());const s=Math.min(width/size.x,height/size.y,depth/size.z);model.position.set(-center.x*s,-box.min.y*s,-center.z*s);model.scale.setScalar(s);const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=rot;root.add(model);scene.add(root);model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return root;};
  const loader=new GLTFLoader();Promise.all([loader.loadAsync('/models/dakar-city/renaissance-meshy.glb'),loader.loadAsync('/models/dakar-city/mamelles-hill.glb')]).then(([monument,hill])=>{if(disposed){disposeStudy(monument.scene);disposeStudy(hill.scene);return;}const secondHill=hill.scene.clone(true);const m=normalize(monument.scene,7,11,7,0,0,0);m.position.y=1.03;normalize(hill.scene,20,7,17,-23,-17,.45);normalize(secondHill,19,6.5,16,23,-17,2.4);setStatus('Étude de placement · modèles optimisés · glisse pour tourner');}).catch(()=>{if(!disposed)setStatus('Impossible de charger les modèles.');});
  const resize=()=>{camera.aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const draw=()=>{frame=requestAnimationFrame(draw);controls.update();renderer.render(scene,camera);};draw();
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();disposeStudy(scene);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <main className="min-h-dvh bg-stone-950 p-4 text-white"><div className="mx-auto max-w-6xl"><h1 className="text-2xl font-bold">Parc de la Renaissance · étude 3D</h1><p className="my-2 text-sm text-amber-200">Étude locale avant placement dans Dakar · glisse pour tourner · défile ou pince pour zoomer.</p><div ref={host} className="h-[76dvh] min-h-[420px] overflow-hidden rounded-xl touch-none"/><p role="status" className="mt-3 text-sm">{status}</p></div></main>;
}
