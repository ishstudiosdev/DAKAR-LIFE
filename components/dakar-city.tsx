"use client";

import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createBrowserGLTFLoader,loadGLTF} from '@/lib/gltf-browser-loader';
import type { CityPostProcessing } from '@/lib/city-post-processing';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {CITY_LAYOUT,applyCityEditorDocument,createDefaultEditorDocument,CITY_WALK_RADIUS,cityEntrance,cityWalkable,cityPath,cityGroundHeight,distanceToRoadSegment,type Point,type CityBuilding} from '@/lib/dakar-city-layout';
import {createDakarCityArt,CITY_PERSONAL_CARS_ENABLED,type CityCar} from '@/lib/dakar-city-art';
import {loadEditorDocument,parseEditorDocument} from '@/lib/dakar-editor-data';
import {createDakarMaterials} from '@/lib/dakar-materials';
import {initialDriveState,stepDriving,findSafeVehicleExit,type DriveState} from '@/lib/dakar-driving';
import {createDakarTestPlayerAvatar,createWorld3DCharacterAvatar,poseWorld3DAvatar,syncWorld3DAvatar,triggerWorld3DAvatarAnimation,world3DAvatarLocked,world3DAvatarRunning,world3DAvatarState} from '@/lib/world-3d-avatar';
import {dakarNpcRoute} from '@/lib/dakar-npc-route';
import {AVATAR_EMOTES,AVATAR_ANIMATION_LABELS,type AvatarAnimationId} from '@/lib/world-3d-animation-catalog';
import {disposeStudy} from '@/lib/city-study-kit';
import {activitiesAt,quoteCityActivity,finishCityActivity} from '@/lib/city-activities';
import {venueForPlace} from '@/lib/venues';
import {neighborhoodArea} from '@/lib/dakar-neighborhood-surfaces';
import {getActiveCityEditorDocument} from '@/lib/dakar-city-layout';
import {heartbeat} from '@/lib/multiplayer';
import {useGame} from './game-provider';
import {useWorld3DQuest} from './world-3d-quest';
import {World3DControls,type MovementInput} from './world-3d-controls';
import {World3DPhone} from './world-3d-phone';
import {unlockAudio,footstep,coin,isMuted,setMuted,onMuteChange} from '@/lib/sound';
import {NPC_RESIDENTS,npcForPlace} from '@/lib/npc-catalog';
import {PARK_CENTER,PARK_MARKER} from '@/lib/dakar-monument-park';
import {dakarCoastEdge} from '@/lib/dakar-yoff-shore';
import {ultraCoastHeight,ultraCoastGeometry} from '@/lib/dakar-ultra-coast';

const Home=dynamic(()=>import('./world-3d-home').then(m=>m.World3DHome),{ssr:false});
const Venue=dynamic(()=>import('./world-3d-venue').then(m=>m.World3DVenue),{ssr:false});
type View='street'|'overview'|'market'|'coast'|'monument'|'homes'|'vehicles';
type Quality='performance'|'balanced'|'high';
type Runtime={view:(v:View,instant?:boolean)=>void;go:(id:string)=>void;interact:()=>void;vehicle:()=>void;camera:()=>void;animate:(id:AvatarAnimationId)=>void;quality:(q:Quality)=>void;diagnostics:()=>Record<string,unknown>};
const VIEWS:Record<Exclude<View,'street'>,{target:[number,number,number];camera:[number,number,number]}>= {
  overview:{target:[0,0,0],camera:[113,134,160]},market:{target:[-60,2,8],camera:[-87,15,35]},
  coast:{target:[-88,1,-35],camera:[-118,14,-9]},monument:{target:[0,3,21],camera:[16,9,39]},
  homes:{target:[79,2,-24],camera:[60,15,-3]},vehicles:{target:[-35,1,-45],camera:[-44,5,-35]},
};
const DISTRICT_NAMES:Record<string,string>={'centre-ville':'Centre Ville',almadies:'Les Almadies',sandaga:'Sandaga',plateau:'Le Plateau',yoff:'Yoff','grand-theatre':'Quartier des artistes'};
const TOOL='min-h-11 rounded-md border border-white/15 bg-[#23332c]/90 px-3 text-xs text-[#f0e8d6] hover:bg-[#3b5143] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4b47d]';
const carPosition={x:-35,z:-45};
const villageDestination={x:-10,z:-157};
const mosqueDestination={x:74,z:34};

function CityMap({position,baduPosition,full=false,onChoose,onClose}:{position:Point;baduPosition?:Point|null;full?:boolean;onChoose?:(id:string)=>void;onClose?:()=>void}){
  return <div className={full?'absolute inset-0 z-40 grid place-items-center bg-[#15261f]/95 p-4 backdrop-blur-md':'pointer-events-none h-[110px] w-[166px] overflow-hidden rounded-md border border-[#d4c8ab]/40 bg-[#c2beac]/90 sm:h-[126px] sm:w-[190px]'}>
    <div className={full?'relative w-full max-w-5xl':''}>
      {full&&<div className="mb-4 flex items-end justify-between"><div><p className="text-xs uppercase tracking-[.22em] text-[#c1ad86]">Dakar Life</p><h2 className="mt-1 text-2xl text-[#eee5d2]">Choose your destination</h2></div><button onClick={onClose} className={TOOL}>Close · M</button></div>}
      <svg viewBox={`${CITY_LAYOUT.land.minX} ${CITY_LAYOUT.land.minZ} ${CITY_LAYOUT.land.maxX-CITY_LAYOUT.land.minX} ${CITY_LAYOUT.land.maxZ-CITY_LAYOUT.land.minZ}`} className={full?'max-h-[65dvh] w-full rounded-lg bg-[#b8b8a4]':'h-full w-full'} aria-label={full?'City map with all original destinations':'Minimap'}>
        <rect x={CITY_LAYOUT.land.minX} y={CITY_LAYOUT.land.minZ} width={CITY_LAYOUT.land.maxX-CITY_LAYOUT.land.minX} height={CITY_LAYOUT.land.maxZ-CITY_LAYOUT.land.minZ} fill="#bfb9a5"/><rect x="-108" y="-72" width="8" height="144" fill="#6e9998"/>
        {CITY_LAYOUT.plazas.map(p=>p.radius?<circle key={p.id} cx={p.x} cy={p.z} r={p.radius} fill="#aaa58b"/>:<rect key={p.id} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} fill={p.kind==='park'?'#84946b':'#b0aa91'}/>)}
        {CITY_LAYOUT.roads.map(r=><polyline key={r.id} points={r.points.map(p=>`${p.x},${p.z}`).join(' ')} fill="none" stroke="#636a5f" strokeWidth={r.width} strokeLinejoin="round" strokeLinecap="round"/>)}
        {CITY_LAYOUT.buildings.map(b=><g key={b.id} onClick={()=>onChoose?.(b.id)} role={full?'button':undefined} tabIndex={full?0:undefined} onKeyDown={e=>{if(e.key==='Enter')onChoose?.(b.id);}} className={full?'cursor-pointer outline-none hover:opacity-70 focus:opacity-60':''}><rect x={b.x-b.w/2} y={b.z-b.d/2} width={b.w} height={b.d} rx=".4" fill={b.home?'#92937f':b.outdoor?'#aca785':'#c0b291'} stroke="#77776a" strokeWidth=".35"/>{full&&!b.home&&<text x={b.x} y={b.z+.3} textAnchor="middle" fill="#293d32" fontSize="2.4" fontWeight="600">{b.name.length>20?b.name.slice(0,18)+'…':b.name}</text>}<title>{b.name}</title></g>)}
        {getActiveCityEditorDocument()?.objects.some(o=>o.id===PARK_MARKER&&!o.hidden)&&<g onClick={()=>onChoose?.('renaissance-park')} role={full?'button':undefined} tabIndex={full?0:undefined} onKeyDown={e=>{if(e.key==='Enter')onChoose?.('renaissance-park');}}><circle cx={PARK_CENTER.x} cy={PARK_CENTER.z} r="3" fill="#a67542" stroke="#fff0ce" strokeWidth=".7"/><title>Parc de la Renaissance</title>{full&&<text x={PARK_CENTER.x+4} y={PARK_CENTER.z} fontSize="2.5" fill="#293d32">Parc de la Renaissance</text>}</g>}
        {getActiveCityEditorDocument()?.objects.some(o=>o.id==='village-football-main')&&<g onClick={()=>onChoose?.('fishing-village')} role={full?'button':undefined} tabIndex={full?0:undefined} onKeyDown={e=>{if(e.key==='Enter')onChoose?.('fishing-village');}}><circle cx={villageDestination.x} cy={villageDestination.z} r="3" fill="#a67542" stroke="#fff0ce" strokeWidth=".7"/><title>Village des pêcheurs</title>{full&&<text x={villageDestination.x+4} y={villageDestination.z} fontSize="2.8" fill="#293d32">Village des pêcheurs</text>}</g>}
        {getActiveCityEditorDocument()?.objects.some(o=>o.id==='masalikul-jinaan')&&<g onClick={()=>onChoose?.('masalikul-jinaan')} role={full?'button':undefined} tabIndex={full?0:undefined} onKeyDown={e=>{if(e.key==='Enter')onChoose?.('masalikul-jinaan');}}><circle cx={mosqueDestination.x} cy={mosqueDestination.z} r="3" fill="#477b65" stroke="#fff0ce" strokeWidth=".7"/><title>Masalikul Jinaan</title>{full&&<text x={mosqueDestination.x+4} y={mosqueDestination.z} fontSize="2.8" fill="#293d32">Masalikul Jinaan</text>}</g>}
        {baduPosition&&<g onClick={()=>onChoose?.('gran-badu')} role={full?'button':undefined} tabIndex={full?0:undefined} onKeyDown={e=>{if(e.key==='Enter')onChoose?.('gran-badu');}}><circle cx={baduPosition.x} cy={baduPosition.z} r="2.1" fill="#c76e31" stroke="#fff0ce" strokeWidth=".7"/><title>Gran Badou</title>{full&&<text x={baduPosition.x+3} y={baduPosition.z} fontSize="2.6" fill="#293d32">Gran Badou</text>}</g>}
        <circle cx={position.x} cy={position.z} r={full?1.8:2.4} fill="#f5e9b7" stroke="#314a3a" strokeWidth=".8"/>
      </svg>
      {full&&<div className="mt-3 flex flex-wrap items-center gap-3">{getActiveCityEditorDocument()?.objects.some(o=>o.id==='village-football-main')&&<button className={TOOL} onClick={()=>onChoose?.('fishing-village')}>Walk to the village</button>}{getActiveCityEditorDocument()?.objects.some(o=>o.id==='masalikul-jinaan')&&<button className={TOOL} onClick={()=>onChoose?.('masalikul-jinaan')}>Walk to the mosque</button>}<p className="text-xs text-[#c5c2aa]">Select a destination to walk there.</p></div>}
    </div>
  </div>;
}

export default function DakarCity(){
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{let cancelled=false;void (async()=>{
    let document=loadEditorDocument();
    if(!document){try{const response=await fetch('/maps/dakar-editor.json',{cache:'no-store'});if(response.ok)document=parseEditorDocument(await response.json());}catch{}}
    if(cancelled)return;
    try{if(document)applyCityEditorDocument(document);}catch{applyCityEditorDocument(createDefaultEditorDocument());}
    setLoaded(true);
  })();return()=>{cancelled=true;};},[]);
  return loaded?<DakarCityRuntime/>:<div className="grid h-full place-items-center">Loading city layout?</div>;
}
function DakarCityRuntime(){
  const game=useGame(),gameRef=useRef(game);gameRef.current=game;const {emit}=useWorld3DQuest(),emitRef=useRef(emit);emitRef.current=emit;
  const mount=useRef<HTMLDivElement>(null),runtime=useRef<Runtime|null>(null),touch=useRef<MovementInput>({x:0,y:0});
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[view,setView]=useState<View>('street'),[mapOpen,setMapOpen]=useState(false),[phone,setPhone]=useState(false),[placesOpen,setPlacesOpen]=useState(false);
  const [quality,setQuality]=useState<Quality>('balanced');
  const [emotesOpen,setEmotesOpen]=useState(false);
  const [outdoorGreeting,setOutdoorGreeting]=useState(false);
  const [baduPosition,setBaduPosition]=useState<Point|null>(null),[baduOpen,setBaduOpen]=useState(false),[baduLanguage,setBaduLanguage]=useState<'fr'|'en'>('fr');
  const [inside,setInside]=useState<string|null>(null),[houseName,setHouseName]=useState<string|undefined>(),insideRef=useRef(inside);insideRef.current=inside;
  const [near,setNear]=useState<string|null>(null),[driving,setDriving]=useState(false),[speed,setSpeed]=useState(0),[position,setPosition]=useState<Point>(CITY_LAYOUT.spawn);
  const positionRef=useRef(position);positionRef.current=position;
  const [soundOff,setSoundOff]=useState(isMuted);
  const [selected,setSelected]=useState('sandaga-market'),[status,setStatus]=useState('WASD to walk · Drag to turn · E to enter · M for the map'),[mission,setMission]=useState('');
  const missionRef=useRef<{timer:ReturnType<typeof setTimeout>}|null>(null),paused=useRef(false);paused.current=!!inside||mapOpen||phone||!!mission||outdoorGreeting||baduOpen;
  const areaDocument=getActiveCityEditorDocument(),currentArea=areaDocument?neighborhoodArea(areaDocument,position.x,position.z):undefined;
  const nearBuilding=CITY_LAYOUT.buildings.find(b=>b.id===near),currentDistrict=CITY_LAYOUT.buildings.reduce((best,b)=>Math.hypot(b.x-position.x,b.z-position.z)<Math.hypot(best.x-position.x,best.z-position.z)?b:best,CITY_LAYOUT.buildings[0]??{district:'centre-ville',x:0,z:0}).district;
  const beachHost=npcForPlace('beach-sport'),beachBuilding=CITY_LAYOUT.buildings.find(b=>b.id==='beach-sport');
  const beachHostPosition=beachBuilding&&dakarNpcRoute(beachBuilding)?.[1];
  const nearBeachHost=!!beachHostPosition&&Math.hypot(position.x-beachHostPosition.x,position.z-beachHostPosition.z)<2.2;
  const nearBadu=!!baduPosition&&Math.hypot(position.x-baduPosition.x,position.z-baduPosition.z)<2.8;
  const startActivity=(b:CityBuilding)=>{
    if(missionRef.current)return;const activity=activitiesAt(b.id)[0];if(!activity)return;
    const quote=quoteCityActivity(gameRef.current.player,activity,Date.now());if(!quote.allowed){gameRef.current.notify(quote.reason??'Activity unavailable');return;}
    setMission(activity.title);const timer=setTimeout(()=>{gameRef.current.update(p=>finishCityActivity(p,quote,Date.now()));emitRef.current({type:'worked',placeId:b.id});coin();gameRef.current.notify(`${activity.title} · +${quote.money} FCFA`);missionRef.current=null;setMission('');},quote.duration);missionRef.current={timer};
  };
  const startActivityRef=useRef(startActivity);startActivityRef.current=startActivity;
  const choose=(id:string)=>{setSelected(id);setMapOpen(false);setPlacesOpen(false);runtime.current?.go(id);};
  const chooseView=(next:View)=>{setView(next);runtime.current?.view(next);};

  useEffect(()=>onMuteChange(setSoundOff),[]);
  useEffect(()=>{
    if(getActiveCityEditorDocument()?.cityId!=='dakar')return;
    const audio=new Audio('/audio/yoff-ocean-waves.mp3');audio.loop=true;audio.preload='none';audio.volume=0;
    let unlocked=false,attempting=false;
    const target=()=>{const p=positionRef.current;if(document.hidden||insideRef.current||isMuted()||p.z< -76||p.z>76)return 0;return .28*Math.max(0,Math.min(1,(-p.x-93)/24));};
    const start=()=>{if(!unlocked||target()<=0||!audio.paused||attempting)return;attempting=true;void audio.play().catch(()=>{}).finally(()=>{attempting=false;});};
    const gesture=()=>{unlocked=true;start();};
    window.addEventListener('pointerdown',gesture);window.addEventListener('keydown',gesture);
    const timer=window.setInterval(()=>{const level=target();if(level>0)start();audio.volume=Math.max(0,Math.min(1,audio.volume+(level-audio.volume)*.18));if(level===0&&audio.volume<.002&&!audio.paused)audio.pause();},200);
    return()=>{clearInterval(timer);window.removeEventListener('pointerdown',gesture);window.removeEventListener('keydown',gesture);audio.pause();audio.removeAttribute('src');audio.load();};
  },[]);

  useEffect(()=>{
    const host=mount.current;if(!host)return;let disposed=false,raf=0;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{setError('The 3D world could not start. Enable hardware acceleration and reload.');return;}
    const mobile=host.clientWidth<700;renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.setSize(host.clientWidth,host.clientHeight);
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
    renderer.domElement.style.touchAction='none';renderer.domElement.setAttribute('aria-label','Explore Dakar. WASD moves, drag turns the camera, E enters buildings, M opens the map.');host.appendChild(renderer.domElement);
    const scene=new THREE.Scene();scene.background=new THREE.Color('#c1c9c5');scene.fog=new THREE.Fog('#c1c9c5',100,180);
    const pmrem=new THREE.PMREMGenerator(renderer),envScene=new RoomEnvironment(),env=pmrem.fromScene(envScene,.08);scene.environment=env.texture;scene.environmentIntensity=.3;envScene.dispose();pmrem.dispose();
    scene.add(new THREE.HemisphereLight('#ece8db','#827f6e',1.15));
    const sun=new THREE.DirectionalLight('#fff0d7',2.8);sun.position.set(-32,54,24);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:160});sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
    const camera=new THREE.PerspectiveCamera(48,host.clientWidth/host.clientHeight,.15,180),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.1;controls.enablePan=false;controls.minDistance=3;controls.maxDistance=34;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.485;controls.rotateSpeed=.65;controls.zoomSpeed=.75;
    createBrowserGLTFLoader(renderer);
    const materials=createDakarMaterials(),city=createDakarCityArt(materials);scene.add(city.root);
    const loadStarted=performance.now();
    const actor=createDakarTestPlayerAvatar(gameRef.current.player,()=>{if(!disposed)setError('The supplied character could not load; refresh to retry.');});scene.add(actor);
    let pos={...CITY_LAYOUT.spawn};try{const saved=JSON.parse(localStorage.getItem('dakarlife-rebuilt-city-position-v1')??'null');if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)&&cityWalkable(saved,.4))pos=saved;}catch{}
    actor.position.set(pos.x,.19+cityGroundHeight(pos),pos.z);controls.target.set(pos.x,1.35+cityGroundHeight(pos),pos.z);camera.position.set(pos.x+10,10+cityGroundHeight(pos),pos.z+15);controls.update();
    let activeView:View='street',drive:DriveState|null=null,playerCar:CityCar|null=null,route:Point[]=[],nearId:string|null=null,loaded=false,time=0,last=performance.now(),lastHud=0,lastSave=0,lastFoot=0;
    let badu:THREE.Group|undefined,baduMixer:THREE.AnimationMixer|undefined,baduAnchor:Point|null=null;
    let frames=0,frameTime=0,freeze=false,transitioning=false,qualityMode:Quality='balanced',lastSample=performance.now(),cpuFrame=0,renderSubmit=0,resolutionAt=0;
    let shadowAt=0;const shadowCenter=new THREE.Vector3(Infinity,0,Infinity),shadowPosition=new THREE.Vector3(),sunOffset=new THREE.Vector3(-32,54,24),followTarget=new THREE.Vector3(),desiredMotion=new THREE.Vector2();
    const targetCamera=new THREE.Vector3(),targetLook=new THREE.Vector3();
    const cameraRay=new THREE.Raycaster(),cameraDirection=new THREE.Vector3(),savedCamera=new THREE.Vector3(),lastCameraOffset=new THREE.Vector3();
    let occlusionCheck=0,cpuOcclusion=0,lastHudPos={...pos},lastHudNear:string|null=nearId,lastHudSpeed=0;
    const keys=new Set<string>(),forward=new THREE.Vector3(),right=new THREE.Vector3(),offset=new THREE.Vector3(),v=new THREE.Vector2();
    let post:CityPostProcessing|null=null,postLoading:Promise<void>|null=null;
    let ultra:{render:(dt:number,quality:Quality)=>void;dispose:()=>void}|null=null;
    const ensurePost=()=>{
      if(post||postLoading||mobile)return;
      postLoading=import('@/lib/city-post-processing').then(({createCityPostProcessing})=>{
        if(disposed||qualityMode!=='high')return;
        post=createCityPostProcessing(renderer,scene,camera,host.clientWidth,host.clientHeight);
      }).catch(()=>{if(!disposed)setStatus('High-detail effects could not load. Standard rendering is active.');}).finally(()=>{postLoading=null;});
    };
    const updateViewRange=()=>{
      const street=activeView==='street',far=qualityMode==='high'?330:qualityMode==='performance'?110:180;
      const expandedOverview=activeView==='overview'&&getActiveCityEditorDocument()?.designVersion===1,span=Math.max(CITY_LAYOUT.width,CITY_LAYOUT.depth);
      camera.near=expandedOverview?2:.15;camera.far=street?far:activeView==='overview'?(expandedOverview?Math.max(600,span*3.5):600):500;camera.updateProjectionMatrix();
      (scene.fog as THREE.Fog).near=street?(qualityMode==='high'?135:qualityMode==='performance'?65:100):activeView==='overview'?(expandedOverview?span*2.2:300):135;
      (scene.fog as THREE.Fog).far=street?far:activeView==='overview'?(expandedOverview?span*3.3:480):330;
    };
    const npcActors:THREE.Group[]=[],npcRoutes:Point[][]=[],outdoorHosts:THREE.Group[]=[];const traffic:Array<{car:CityCar;path:Point[];at:number;t:number;speed:number}>=[];
    // Cache architectural shadows; moving subjects keep a soft contact shadow
    // in browser presets. High detail renders their full shadows every frame.
    const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
    const shadowContext=shadowCanvas.getContext('2d')!,gradient=shadowContext.createRadialGradient(32,32,4,32,32,32);
    gradient.addColorStop(0,'rgba(28,34,25,.4)');gradient.addColorStop(.5,'rgba(28,34,25,.24)');gradient.addColorStop(1,'rgba(28,34,25,0)');shadowContext.fillStyle=gradient;shadowContext.fillRect(0,0,64,64);
    const contactTexture=new THREE.CanvasTexture(shadowCanvas),contactGeometry=new THREE.PlaneGeometry(1,1),contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,toneMapped:false});
    const contacts:Array<{subject:THREE.Group;mesh:THREE.Mesh;rig:unknown;mode:Quality|null}>=[];
    const contact=(subject:THREE.Group,width:number,length:number)=>{const mesh=new THREE.Mesh(contactGeometry,contactMaterial);mesh.rotation.x=-Math.PI/2;mesh.scale.set(width,length,1);scene.add(mesh);contacts.push({subject,mesh,rig:null,mode:null});};
    contact(actor,1.1,.85);
    const setCamera=(next:View,instant=false)=>{
      activeView=next;setView(next);transitioning=true;frames=0;frameTime=0;
      if(next==='street'){const p=drive??pos;targetLook.set(p.x,1.35,p.z);targetCamera.set(p.x+10,9,p.z+15);controls.maxDistance=34;controls.enablePan=false;}
      else {targetLook.set(...VIEWS[next].target);targetCamera.set(...VIEWS[next].camera);controls.maxDistance=300;controls.enablePan=true;}
      if(next==='monument'&&getActiveCityEditorDocument()?.objects.some(o=>o.id===PARK_MARKER&&!o.hidden)){targetLook.set(PARK_CENTER.x,3,PARK_CENTER.z);targetCamera.set(PARK_CENTER.x+36,28,PARK_CENTER.z+47);}
      if(next==='overview'&&getActiveCityEditorDocument()?.designVersion===1){const b=CITY_LAYOUT.land,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,size=Math.max(b.maxX-b.minX,b.maxZ-b.minZ);targetLook.set(cx,0,cz);targetCamera.set(cx+size*.65,size*.9,cz+size*.8);controls.maxDistance=Math.max(300,size*2);}
      city.setOverview(next==='overview');
      updateViewRange();shadowAt=0;
      if(instant){camera.position.copy(targetCamera);controls.target.copy(targetLook);controls.update();transitioning=false;}
    };
    const go=(id:string)=>{
      if(id==='masalikul-jinaan'&&getActiveCityEditorDocument()?.objects.some(o=>o.id==='masalikul-jinaan')){if(drive){setStatus('Park and leave your car before choosing a walking route.');return;}const path=cityPath(pos,mosqueDestination);if(!path?.length&&Math.hypot(pos.x-mosqueDestination.x,pos.z-mosqueDestination.z)>2){setStatus('No clear walking route to the mosque from here.');return;}route=path??[];setCamera('street');setStatus('Walking to Masalikul Jinaan');return;}
      if(id==='fishing-village'&&getActiveCityEditorDocument()?.objects.some(o=>o.id==='village-football-main')){if(drive){setStatus('Park and leave your car before choosing a walking route.');return;}const path=cityPath(pos,villageDestination);if(!path?.length&&Math.hypot(pos.x-villageDestination.x,pos.z-villageDestination.z)>2){setStatus('No clear walking route to the village from here.');return;}route=path??[];setCamera('street');setStatus('Walking to Village des pêcheurs');return;}
      if(id==='renaissance-park'&&getActiveCityEditorDocument()?.objects.some(o=>o.id===PARK_MARKER&&!o.hidden)){if(drive){setStatus('Park and leave your car before choosing a walking route.');return;}const target={x:PARK_CENTER.x,z:PARK_CENTER.z+23},path=cityPath(pos,target);if(!path?.length&&Math.hypot(pos.x-target.x,pos.z-target.z)>2){setStatus('No clear walking route to the park from here.');return;}route=path??[];setCamera('street');setStatus('Walking to the Renaissance Park');return;}
      if(id==='gran-badu'&&baduAnchor){if(drive){setStatus('Park and leave your car before choosing a walking route.');return;}const path=cityPath(pos,baduAnchor);if(!path?.length&&Math.hypot(pos.x-baduAnchor.x,pos.z-baduAnchor.z)>2.8){setStatus('No clear walking route to Gran Badou from here.');return;}route=path??[];setCamera('street');setStatus('Walking to Gran Badou');return;}
      const b=CITY_LAYOUT.buildings.find(q=>q.id===id);if(!b)return;if(drive){setStatus('Park and leave your car before choosing a walking route.');return;}
      const path=cityPath(pos,cityEntrance(b));if(!path?.length){setStatus('No clear route from here. Choose a nearby pavement.');return;}route=path;setSelected(id);setCamera('street');setStatus(`Walking to ${b.name}`);
    };
    const interact=()=>{
      if(paused.current||drive)return;if(baduAnchor&&Math.hypot(pos.x-baduAnchor.x,pos.z-baduAnchor.z)<2.8){route=[];keys.clear();touch.current={x:0,y:0};setBaduOpen(true);return;}if(!nearId)return;const b=CITY_LAYOUT.buildings.find(q=>q.id===nearId);if(!b)return;route=[];keys.clear();touch.current={x:0,y:0};
      if(b.home){gameRef.current.update({homeVisited:true});setHouseName(b.name);setInside('home');}
      else if(venueForPlace(b.id))setInside(b.id);else startActivityRef.current(b);
    };
    const vehicle=()=>{
      if(!CITY_PERSONAL_CARS_ENABLED)return;
      if(paused.current||!loaded)return;
      if(drive&&playerCar){const exit=findSafeVehicleExit(drive);if(!exit){setStatus('Stop the car somewhere with space beside it before getting out.');return;}pos=exit;actor.position.set(pos.x,.19,pos.z);actor.visible=true;drive=null;setDriving(false);setSpeed(0);setCamera('street');setStatus('WASD to walk · E to enter · F for vehicles');return;}
      const car=city.cars.find(c=>!c.traffic&&c.kind==='sedan'&&Math.hypot(c.position.x-pos.x,c.position.z-pos.z)<4);
      if(!car){route=cityPath(pos,{x:carPosition.x+2,z:carPosition.z})??[];setStatus('Walk to the parked sea-green car on Avenue Sandaga, then press F.');return;}
      playerCar=car;drive=initialDriveState(car.position.x,car.position.z,car.yaw);actor.visible=false;route=[];keys.clear();setDriving(true);setCamera('street');setStatus('W / S accelerate & reverse · A / D steer · Space brake · F park & exit');
    };
    const applyQuality=(q:Quality)=>{qualityMode=q;frames=0;frameTime=0;resolutionAt=performance.now();setQuality(q);renderer.setPixelRatio(Math.min(devicePixelRatio,q==='performance'?.75:q==='high'?1.5:1));renderer.setSize(host.clientWidth,host.clientHeight);if(q==='high')ensurePost();else{post?.dispose();post=null;}post?.composer.setPixelRatio(renderer.getPixelRatio());post?.composer.setSize(host.clientWidth,host.clientHeight);updateViewRange();sun.shadow.mapSize.set(q==='high'?2048:1024,q==='high'?2048:1024);sun.shadow.map?.dispose();sun.shadow.map=null;shadowAt=0;try{localStorage.setItem('dakarlife-graphics-quality',q);}catch{}};
    let interactiveMs=0,worldCompleteMs=0,farCellsCompleteMs=0;
    let deferredTimedOut=false;
    const diagnostics=()=>({ready:loaded,interactiveMs,worldCompleteMs,farCellsCompleteMs:farCellsCompleteMs||undefined,coreLoadMs:{...city.coreLoadMs},deferredMs:{...city.deferredMs},deferredTimedOut,farCellsLoaded:city.farCellsLoaded,farCellsTotal:city.farCellsTotal,view:activeView,quality:qualityMode,driving:!!drive,speed:drive?.speed??0,position:{...(drive??pos)},near:nearId,route:route.length,buildings:CITY_LAYOUT.buildings.length,businesses:40,foliage:city.foliageCount,cars:city.cars.length,npcs:npcActors.length+outdoorHosts.length,render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},frameMs:frames?frameTime/frames:0,cpuFrameMs:cpuFrame,renderSubmitMs:renderSubmit,cpuOcclusionMs:cpuOcclusion,cameraOccluders:city.cameraOccluders.length,materials:materials.materialCount,textureFailures:materials.failures,dpr:renderer.getPixelRatio(),ao:qualityMode==='high'&&!!post,postProcessingLoaded:!!post,farClip:camera.far,antialias:qualityMode==='high'&&post?'4x MSAA render target':'native browser MSAA'});
    const waterStats=new URLSearchParams(location.search).get('waterstats')==='1'?document.createElement('output'):null;
    if(waterStats){waterStats.setAttribute('aria-label','Water performance');Object.assign(waterStats.style,{position:'absolute',left:'12px',top:'115px',padding:'5px 8px',background:'rgba(0,0,0,.75)',color:'#fff',zIndex:'20',font:'12px monospace',pointerEvents:'none'});host.appendChild(waterStats);}
    const emote=(id:AvatarAnimationId)=>{if(paused.current||drive)return;keys.clear();route=[];v.set(0,0);touch.current={x:0,y:0};triggerWorld3DAvatarAnimation(actor,id);setEmotesOpen(false);};
    runtime.current={view:setCamera,go,interact,vehicle,animate:emote,quality:applyQuality,camera:()=>setCamera(activeView==='overview'?'street':'overview'),diagnostics};
    try{const savedQuality=localStorage.getItem('dakarlife-graphics-quality');if(savedQuality==='performance'||savedQuality==='balanced'||savedQuality==='high')applyQuality(savedQuality);}catch{}
    const release=()=>{keys.clear();v.set(0,0);touch.current={x:0,y:0};};
    const keydown=(e:KeyboardEvent)=>{
      if((e.target as HTMLElement)?.closest('input,select,textarea,[contenteditable="true"]'))return;const key=e.key.toLowerCase();
      if(!e.repeat&&key==='v'){emote('victory');return;}
      if(!e.repeat&&/^[0-9]$/.test(key)){emote(AVATAR_EMOTES[key==='0'?9:Number(key)-1]);return;}
      if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright',' '].includes(key)){e.preventDefault();keys.add(key);route=[];}
      if(e.repeat)return;if(key==='e')interact();if(key==='f')vehicle();if(key==='m')setMapOpen(open=>!open);if(key==='o')setCamera(activeView==='overview'?'street':'overview');
    };
    const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',release);
    const visibility=()=>{if(document.hidden)release();};document.addEventListener('visibilitychange',visibility);
    let pointerStart:Point|null=null;const raycaster=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.19),hit=new THREE.Vector3();
    const pointerdown=(e:PointerEvent)=>{if(e.button===0)pointerStart={x:e.clientX,z:e.clientY};transitioning=false;unlockAudio();};
    const pointerup=(e:PointerEvent)=>{if(!pointerStart||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.z)>5){pointerStart=null;return;}pointerStart=null;if(drive||paused.current)return;const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);if(raycaster.ray.intersectPlane(groundPlane,hit)){const path=cityPath(pos,{x:hit.x,z:hit.z});if(path){route=path;setCamera('street');}}};
    renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',pointerup);
    const resize=()=>{const w=host.clientWidth,h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);post?.composer.setSize(w,h);};const observer=new ResizeObserver(resize);observer.observe(host);
    const animate=(now:number)=>{
      raf=requestAnimationFrame(animate);const sample=performance.now(),rawMs=Math.max(0,sample-lastSample);lastSample=sample;const dt=Math.max(0,Math.min(.05,(now-last)/1000)),waterDt=Math.min(.25,rawMs/1000);last=now;if(document.hidden||insideRef.current||paused.current&&!freeze)return;const cpuStart=performance.now();
      const running=!paused.current&&!freeze;if(running)time+=dt;let moving=false;
      if(transitioning){const a=1-Math.exp(-dt*6);camera.position.lerp(targetCamera,a);controls.target.lerp(targetLook,a);if(camera.position.distanceTo(targetCamera)<.05)transitioning=false;}
      if(running&&loaded){
        syncWorld3DAvatar(actor,gameRef.current.player);
        const locked=world3DAvatarLocked(actor);if(locked){keys.clear();route=[];v.set(0,0);touch.current={x:0,y:0};}
        const ix=locked?0:(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+touch.current.x;
        const iz=locked?0:(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-touch.current.y;
        if(drive&&playerCar){
          drive=stepDriving(drive,{throttle:iz,steer:ix,brake:keys.has(' ')},dt);playerCar.position={x:drive.x,z:drive.z};playerCar.yaw=drive.yaw;playerCar.root.position.set(drive.x,.15,drive.z);playerCar.root.rotation.y=drive.yaw;pos={x:drive.x,z:drive.z};
        }else{
          let dx=0,dz=0;if(ix||iz){const length=Math.max(1,Math.hypot(ix,iz));camera.getWorldDirection(forward);forward.y=0;forward.normalize();right.crossVectors(forward,camera.up).normalize();dx=(right.x*ix+forward.x*iz)/length;dz=(right.z*ix+forward.z*iz)/length;route=[];}
          else if(route.length){if(baduAnchor&&Math.hypot(route[route.length-1].x-baduAnchor.x,route[route.length-1].z-baduAnchor.z)<.4&&Math.hypot(pos.x-baduAnchor.x,pos.z-baduAnchor.z)<1.8)route=[];else{const p=route[0],dist=Math.hypot(p.x-pos.x,p.z-pos.z);if(dist<.13)route.shift();else{dx=(p.x-pos.x)/dist;dz=(p.z-pos.z)/dist;}}}
          v.lerp(desiredMotion.set(dx,dz).multiplyScalar(keys.has('shift')||world3DAvatarRunning(actor)?4.6:2.9),Math.min(1,dt*13));
          const steps=Math.max(1,Math.ceil(v.length()*dt/.09)),before={...pos};
          const walkable=(p:Point)=>cityWalkable(p,CITY_WALK_RADIUS)&&!city.cars.some(c=>{
            const halfX=(Math.abs(Math.sin(c.yaw))>.5?c.length/2:c.width/2)+.2,halfZ=(Math.abs(Math.sin(c.yaw))>.5?c.width/2:c.length/2)+.2;
            const inside=(q:Point)=>Math.abs(q.x-c.position.x)<halfX&&Math.abs(q.z-c.position.z)<halfZ;
            if(!inside(p))return false;
            // A saved position or a newly spawned vehicle can overlap the player.
            // Ignore that vehicle until the player has stepped clear of it.
            return !inside(pos);
          });
          for(let i=0;i<steps;i++){const x=pos.x+v.x*dt/steps,z=pos.z+v.y*dt/steps;if(walkable({x,z:pos.z}))pos.x=x;if(walkable({x:pos.x,z}))pos.z=z;}
          moving=Math.hypot(pos.x-before.x,pos.z-before.z)>.001;actor.position.set(pos.x,.19+cityGroundHeight(pos),pos.z);
          if(moving){const targetYaw=Math.atan2(v.x,v.y),delta=THREE.MathUtils.euclideanModulo(targetYaw-actor.rotation.y+Math.PI,Math.PI*2)-Math.PI;actor.rotation.y+=delta*Math.min(1,dt*14);if(now-lastFoot>410){footstep();lastFoot=now;}}
        }
        // Traffic follows its connected street polyline; it yields to the player/controlled car.
        for(const t of traffic){const a=t.path[t.at],b=t.path[(t.at+1)%t.path.length],len=Math.hypot(b.x-a.x,b.z-a.z);if(Math.hypot(t.car.position.x-pos.x,t.car.position.z-pos.z)<5)continue;t.t+=dt*t.speed/Math.max(len,.01);if(t.t>=1){t.t-=1;t.at=(t.at+1)%t.path.length;}const aa=t.path[t.at],bb=t.path[(t.at+1)%t.path.length];t.car.position={x:THREE.MathUtils.lerp(aa.x,bb.x,t.t),z:THREE.MathUtils.lerp(aa.z,bb.z,t.t)};t.car.root.position.set(t.car.position.x,.15,t.car.position.z);t.car.yaw=Math.atan2(bb.x-aa.x,bb.z-aa.z);t.car.root.rotation.y=t.car.yaw;}
        npcActors.forEach((npc,i)=>{const path=npcRoutes[i],phase=time*.22+i,p0=path[0],p1=path[1],t=(Math.sin(phase)+1)/2;npc.position.set(THREE.MathUtils.lerp(p0.x,p1.x,t),.19,THREE.MathUtils.lerp(p0.z,p1.z,t));npc.rotation.y=Math.atan2((p1.x-p0.x)*Math.cos(phase),(p1.z-p0.z)*Math.cos(phase));poseWorld3DAvatar(npc,true,null,time+i);});
      }
      outdoorHosts.forEach(host=>poseWorld3DAvatar(host,false,null,time));
      if(running)baduMixer?.update(dt);
      if(running){
        city.updateWater(waterDt,qualityMode,pos);
        city.updateEditorStream(drive??pos);
        const farDone=city.farCellsCompleteAt;
        if(farDone&&!farCellsCompleteMs)farCellsCompleteMs=Math.round(farDone-loadStarted);
      }
      poseWorld3DAvatar(actor,moving,null,time);
      if(activeView==='street'&&!transitioning){offset.subVectors(camera.position,controls.target);controls.target.lerp(followTarget.set(pos.x,drive?1.1:1.35+cityGroundHeight(pos),pos.z),Math.min(1,dt*7));camera.position.copy(controls.target).add(offset);}
      shadowPosition.set(activeView==='overview'?0:Math.round(controls.target.x/4)*4,0,activeView==='overview'?0:Math.round(controls.target.z/4)*4);
      for(const item of contacts){
        const rig=item.subject.userData.playerRig;
        if(item.rig!==rig||item.mode!==qualityMode){item.subject.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=qualityMode==='high';});item.rig=rig;item.mode=qualityMode;}
        item.mesh.visible=qualityMode!=='high'&&item.subject.visible;item.mesh.position.set(item.subject.position.x,.208+(item.subject===actor?cityGroundHeight(pos):0),item.subject.position.z);item.mesh.rotation.z=-item.subject.rotation.y;
      }
      if(shadowAt===0||shadowPosition.distanceToSquared(shadowCenter)>9||qualityMode==='high'){
        shadowCenter.copy(shadowPosition);sun.target.position.copy(shadowPosition);sun.position.copy(shadowPosition).add(sunOffset);const range=activeView==='overview'?125:30;Object.assign(sun.shadow.camera,{left:-range,right:range,top:range,bottom:-range});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;shadowAt=now;
      }
      controls.update();
      // Temporarily pull the rendered camera in front of buildings hiding the player.
      // Restore the orbit position afterwards so zoom and rotation remain under player control.
      let cameraClipped=false;
      cpuOcclusion=0;
      if(activeView==='street'&&(!getActiveCityEditorDocument()?.cityId||getActiveCityEditorDocument()?.cityId==='dakar')){
        offset.subVectors(camera.position,controls.target);
        const orbitMoved=offset.distanceToSquared(lastCameraOffset)>.02;lastCameraOffset.copy(offset);
        savedCamera.copy(camera.position);cameraDirection.copy(offset);const distance=cameraDirection.length();
        const checkOcclusion=orbitMoved||qualityMode!=='high'||occlusionCheck++%2===0;
        if(checkOcclusion&&distance>.5){
          cameraDirection.multiplyScalar(1/distance);cameraRay.set(controls.target,cameraDirection);cameraRay.near=.35;cameraRay.far=distance;
          const occlStart=performance.now();
          const hit=cameraRay.intersectObjects(city.cameraOccluders,true).find(h=>h.object.visible&&h.distance>.35);
          cpuOcclusion=performance.now()-occlStart;
          if(hit&&hit.distance<distance-.2){camera.position.copy(controls.target).addScaledVector(cameraDirection,Math.max(.4,hit.distance-.25));camera.updateMatrixWorld();cameraClipped=true;}
        }
      }
      renderer.info.autoReset=false;renderer.info.reset();const renderStart=performance.now();
      if(ultra){try{ultra.render(running?waterDt:0,qualityMode);}catch(error){console.error('UltraWater preview failed',error);ultra.dispose();ultra=null;setStatus('UltraWater unavailable; using the regular ocean.');renderer.render(scene,camera);}}
      else if(qualityMode==='high'&&post)post.composer.render();else renderer.render(scene,camera);
      if(cameraClipped){camera.position.copy(savedCamera);camera.updateMatrixWorld();}renderSubmit=performance.now()-renderStart;cpuFrame=performance.now()-cpuStart;
      if(loaded&&rawMs>0&&rawMs<1000){frames++;frameTime+=rawMs;if(frames>180){frames=90;frameTime/=2;}}
      if(qualityMode==='balanced'&&frames>=90&&now-resolutionAt>5000){
        const mean=frameTime/frames,dpr=renderer.getPixelRatio(),cap=Math.min(devicePixelRatio,1);
        const next=mean>38?Math.max(.7,dpr-.1):mean<24?Math.min(cap,dpr+.05):dpr;
        if(Math.abs(next-dpr)>.001){renderer.setPixelRatio(next);renderer.setSize(host.clientWidth,host.clientHeight);post?.composer.setPixelRatio(next);post?.composer.setSize(host.clientWidth,host.clientHeight);frames=0;frameTime=0;}
        resolutionAt=now;
      }
      if(now-lastHud>250){let n:string|null=null,best=3.0;for(const b of CITY_LAYOUT.buildings){const e=cityEntrance(b),distance=Math.hypot(e.x-pos.x,e.z-pos.z);if(distance<best){best=distance;n=b.id;}}nearId=n;if(n!==lastHudNear){lastHudNear=n;setNear(n);}if(mapOpen||placesOpen||Math.hypot(pos.x-lastHudPos.x,pos.z-lastHudPos.z)>.35){lastHudPos={...pos};setPosition(lastHudPos);}const spd=Math.round(Math.abs(drive?.speed??0)*3.6);if(spd!==lastHudSpeed){lastHudSpeed=spd;setSpeed(spd);}if(waterStats&&frames)waterStats.textContent=`${ultra?'UltraWater':'Regular water'} · ${(1000*frames/frameTime).toFixed(1)} FPS · ${(frameTime/frames).toFixed(1)} ms/frame · occlusion ${cpuOcclusion.toFixed(2)} ms`;lastHud=now;}
      if(now-lastSave>5000&&loaded&&!drive){localStorage.setItem('dakarlife-rebuilt-city-position-v1',JSON.stringify(pos));lastSave=now;}
    };
    raf=requestAnimationFrame(animate);
    const spawnBadu=async()=>{
      const doc=getActiveCityEditorDocument();
      if(!doc?.cityId||doc.cityId!=='dakar')return;
      const base=CITY_LAYOUT.spawn;
      for(const distance of [3,4,5,6,8,10,12,15]){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const candidate={x:base.x+dx*distance,z:base.z+dz*distance};const offRoad=CITY_LAYOUT.roads.every(road=>road.points.every((p,i)=>i===0||distanceToRoadSegment(candidate,road.points[i-1],p)>road.width/2+.6));if(candidate.x>=-108&&candidate.x<=108&&candidate.z>=-72&&candidate.z<=72&&offRoad&&cityWalkable(candidate,.5)&&cityPath(base,candidate)?.length){baduAnchor=candidate;break;}}if(baduAnchor)break;}
      if(!baduAnchor)return;
      try{
        const [{scene:model},clipResponse]=await Promise.all([loadGLTF('/api/gran-badu-accurig',renderer),fetch('/api/gran-badu-accurig-idle')]);
        if(disposed){disposeStudy(model);return;}
        const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),scale=1.7/size.y;
        model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
        badu=new THREE.Group();badu.add(model);badu.position.set(baduAnchor.x,.19,baduAnchor.z);scene.add(badu);contact(badu,1.1,.85);
        if(clipResponse.ok){const clip=THREE.AnimationClip.parse(await clipResponse.json());baduMixer=new THREE.AnimationMixer(model);baduMixer.clipAction(clip).play();}
        setBaduPosition(baduAnchor);
      }catch{baduAnchor=null;}
    };
    const spawnResidents=async()=>{
      for(const [i,id]of['cafe','fashion','recording-studio','furniture'].entries()){
        const b=CITY_LAYOUT.buildings.find(q=>q.id===id);if(!b)continue;const route=dakarNpcRoute(b);if(!route)continue;const [p,end]=route;
        const resident=NPC_RESIDENTS.filter(p=>p.gender==='female')[i];if(!resident)continue;const npc=createWorld3DCharacterAvatar(resident.appearance,resident.id,undefined,undefined,true);npc.position.set(p.x,.19,p.z);scene.add(npc);npcActors.push(npc);npcRoutes.push([p,end]);contact(npc,1.1,.85);
      }
      const beach=CITY_LAYOUT.buildings.find(b=>b.id==='beach-sport'),beachHost=npcForPlace('beach-sport');
      const beachRoute=beach&&dakarNpcRoute(beach);
      if(beachRoute&&beachHost&&beachHost.gender==='female'){
        const [entrance,position]=beachRoute;
        const host=createWorld3DCharacterAvatar(beachHost.appearance,beachHost.id,undefined,undefined,true);
        host.position.set(position.x,.19,position.z);
        host.rotation.y=Math.atan2(entrance.x-position.x,entrance.z-position.z);
        scene.add(host);outdoorHosts.push(host);contact(host,1.1,.85);
      }
      await Promise.all([...npcActors,...outdoorHosts].map(n=>n.userData.ready));
    };
    const loadInteractive=Promise.all([city.readyCore,actor.userData.ready]).then(()=>{
      if(disposed)return;
      interactiveMs=performance.now()-loadStarted;
      loaded=true;frames=0;frameTime=0;lastSample=performance.now();shadowAt=0;setReady(true);
    }).catch((reason:unknown)=>{if(!disposed)setError('The city could not start: '+(reason instanceof Error?reason.message:String(reason)));});
    const load=city.ready;
    void loadInteractive.then(()=>{
      if(disposed)return;
      const markWorldComplete=(timedOut=false)=>{if(worldCompleteMs)return;deferredTimedOut=timedOut;const end=city.deferredDoneAt||performance.now();worldCompleteMs=end-loadStarted;};
      const completeTimer=window.setTimeout(()=>markWorldComplete(true),180000);
      void city.readyDeferred.then(()=>{clearTimeout(completeTimer);markWorldComplete(false);},()=>{clearTimeout(completeTimer);markWorldComplete(false);});
      void city.readyDeferred.then(async()=>{
        if(disposed)return;
        if(CITY_PERSONAL_CARS_ENABLED){city.addCar('sedan',carPosition,0);city.addCar('sedan',{x:34,z:40},Math.PI);}
        const ring=CITY_LAYOUT.roads.find(r=>r.id==='rond-point-independance')?.points;
        if(ring&&ring.length>15)for(let i=0;i<2;i++){const at=i*15,car=city.addCar('rapide',ring[at],0,true);traffic.push({car,path:ring,at,t:0,speed:3.1+i*.4});contact(car.root,3.2,6.4);}
        try{contact(city.addCar('rapide',carPosition,0).root,3.2,6.4);}catch{}
        await Promise.all([spawnResidents(),spawnBadu()]);
        const doc=getActiveCityEditorDocument();
        if(doc?.cityId==='dakar'&&new URLSearchParams(location.search).get('water')==='ultra'){
          try{
            // @ts-expect-error UltraWater is vendored JavaScript with its upstream license.
            const {createUltraDakar}=await import('@/third-party/ultrawater/dakar-adapter.js');
            const sea=city.root.getObjectByName('DakarOcean');
            if(!sea)throw Error('Dakar ocean not found');
            ultra=createUltraDakar(renderer,scene,camera,sea,ultraCoastHeight,dakarCoastEdge,ultraCoastGeometry());
            if(disposed){ultra?.dispose();ultra=null;return;}
            setStatus('Experimental UltraWater enabled.');
          }catch(error){console.error('UltraWater setup failed',error);setStatus('UltraWater unavailable; using the regular ocean.');}
        }
      }).catch((reason:unknown)=>{if(!disposed)console.error('Deferred world load failed',reason);});
    });
    const pulse=()=>{if(gameRef.current.isDemo||!gameRef.current.supabaseId||insideRef.current)return;void heartbeat(gameRef.current.supabaseId,DISTRICT_NAMES[currentDistrict]??'Dakar',[pos.x,pos.z],'dakar-rebuilt-v1');};const heartbeatTimer=setInterval(pulse,2000);
    const debugWindow=window as unknown as {__dakarCity?:unknown;__THREE_GAME_DIAGNOSTICS__?:unknown;__THREE_GAME_TEST_HOOKS__?:unknown};
    if(new URLSearchParams(location.search).get('inspect')==='1'){
      debugWindow.__dakarCity={diagnostics:()=>({...diagnostics(),characterState:world3DAvatarState(actor)}),ready:load,readyInteractive:loadInteractive,view:async(v:View)=>{await load;setCamera(v,true);},go,vehicle,interact};
      debugWindow.__THREE_GAME_DIAGNOSTICS__={renderer:renderer.info,geometryBudget:()=>scene.children.map(root=>{let triangles=0,meshes=0;root.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3*(o instanceof THREE.InstancedMesh?o.count:1);}});return{name:root.name||root.type,triangles,meshes};}),get state(){return diagnostics();}};
      debugWindow.__THREE_GAME_TEST_HOOKS__={async setState(name:string){if(!(name in VIEWS)&&name!=='street')throw new Error('Unknown state');await load;setCamera(name as View,true);return{state:name};},setPausedForScreenshot(on:boolean){freeze=on;}};
    }
    return()=>{disposed=true;runtime.current=null;delete debugWindow.__dakarCity;delete debugWindow.__THREE_GAME_DIAGNOSTICS__;delete debugWindow.__THREE_GAME_TEST_HOOKS__;cancelAnimationFrame(raf);clearInterval(heartbeatTimer);observer.disconnect();release();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',release);document.removeEventListener('visibilitychange',visibility);renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointerup',pointerup);controls.dispose();npcActors.forEach(disposeStudy);outdoorHosts.forEach(disposeStudy);baduMixer?.stopAllAction();if(badu)disposeStudy(badu);ultra?.dispose();city.dispose();materials.dispose();disposeStudy(actor);contacts.forEach(c=>c.mesh.removeFromParent());contactGeometry.dispose();contactMaterial.dispose();contactTexture.dispose();env.dispose();post?.dispose();renderer.dispose();waterStats?.remove();renderer.domElement.remove();if(missionRef.current){clearTimeout(missionRef.current.timer);missionRef.current=null;}};
  },[]);
  return <>
    <div ref={mount} className="absolute inset-0 bg-[#a9b5ae]"/>
    <header className="pointer-events-none absolute left-4 top-4 z-10 border-l-2 border-[#bb9e70] bg-[#26372e]/85 px-4 py-3 backdrop-blur-md sm:left-6 sm:top-5"><p className="text-[10px] font-semibold uppercase tracking-[.25em] text-[#c5b18b]">Dakar Life</p><h1 className="mt-1 text-xl font-medium text-[#ede6d6]">{currentArea?.name??DISTRICT_NAMES[currentDistrict]}</h1><p className="mt-1 text-[11px] text-[#d8d2bf]">{game.player.balance.toLocaleString('fr-FR')} FCFA <span className="mx-2 text-white/30">/</span> {game.player.xp} XP</p></header>
    <nav aria-label="City tools" className="absolute right-3 top-28 z-10 flex gap-1.5 sm:right-6 sm:top-4"><button className={TOOL} onClick={()=>setMapOpen(true)}>Map <span className="ml-2 opacity-50">M</span></button><button className={TOOL} onClick={()=>setPhone(true)}>Phone</button><button className={`${TOOL} hidden sm:block`} onClick={()=>setPlacesOpen(!placesOpen)} aria-expanded={placesOpen}>Destinations</button><button className={TOOL} aria-label={soundOff?'Turn sound on':'Mute sound'} aria-pressed={soundOff} onClick={()=>setMuted(!soundOff)}>{soundOff?'🔇':'🔊'}</button><label className="sr-only" htmlFor="graphics-quality">Graphics quality</label><select id="graphics-quality" aria-label="Graphics quality" value={quality} onChange={e=>runtime.current?.quality(e.target.value as Quality)} className={`${TOOL} max-sm:max-w-24`}><option value="performance">Battery saver</option><option value="balanced">Balanced</option><option value="high">High detail</option></select></nav>
    <div className="absolute right-3 top-4 z-10 flex gap-1 sm:right-6 sm:top-20"><button className={TOOL} onClick={()=>chooseView(view==='overview'?'street':'overview')}>{view==='overview'?'Street view':'City view'}</button>{CITY_PERSONAL_CARS_ENABLED&&<button className={TOOL} onClick={()=>runtime.current?.vehicle()}>{driving?'Park & exit':'Find a car'}</button>}</div>
    {placesOpen&&<section aria-label="Destinations" className="absolute right-4 top-36 z-20 max-h-[60dvh] w-72 overflow-y-auto rounded-lg border border-white/20 bg-[#24362c]/95 p-3 text-[#e9e1ce]"><label className="text-xs" htmlFor="city-destination">Where would you like to go?</label><select id="city-destination" className="mt-2 min-h-11 w-full rounded bg-[#3c5042] px-2 text-sm" value={selected} onChange={e=>choose(e.target.value)}>{getActiveCityEditorDocument()?.objects.some(o=>o.id==='village-football-main')&&<option value="fishing-village">Village des pêcheurs</option>}{getActiveCityEditorDocument()?.objects.some(o=>o.id==='masalikul-jinaan')&&<option value="masalikul-jinaan">Masalikul Jinaan</option>}{CITY_LAYOUT.buildings.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select><div className="mt-3 grid grid-cols-2 gap-2">{(['market','coast','monument','homes','vehicles'] as View[]).map(v=><button key={v} className={TOOL} onClick={()=>chooseView(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div></section>}
    {!ready&&!error&&<div role="status" className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-[#283b31]/65"><div className="border-b border-[#cbb892] px-8 py-5 text-center text-[#e9dfca]"><p className="text-sm uppercase tracking-[.2em]">Opening Dakar</p><p className="mt-3 text-xs opacity-70">Preparing the city, materials and vehicles…</p></div></div>}
    {error&&<div role="alert" className="absolute inset-x-4 top-40 z-30 mx-auto max-w-xl rounded border border-[#d1b196] bg-[#6d4537]/95 p-4 text-sm text-white">{error}</div>}
    <div className="absolute bottom-[96px] left-3 z-10 max-sm:hidden sm:left-6"><CityMap position={position} baduPosition={baduPosition}/></div>
    <World3DControls input={touch} disabled={!!inside||mapOpen||phone||!!mission||outdoorGreeting||baduOpen} className="bottom-28"/>
    {!inside&&<div className="absolute right-3 top-40 z-20 sm:right-6 sm:top-36"><button className={TOOL} aria-expanded={emotesOpen} onClick={()=>{setPlacesOpen(false);setEmotesOpen(!emotesOpen);}}>Emotes · 1–0</button>{emotesOpen&&<section aria-label="Character animations" className="mt-2 grid max-h-[45dvh] w-64 grid-cols-2 gap-2 overflow-y-auto rounded-lg bg-[#24362c]/95 p-3">{AVATAR_EMOTES.map(id=><button key={id} className={TOOL} onClick={()=>runtime.current?.animate(id)}>{AVATAR_ANIMATION_LABELS[id]??id}</button>)}</section>}</div>}
    {driving&&<div className="pointer-events-none absolute bottom-28 right-6 z-10 text-right text-[#f2ead6]"><p className="text-4xl font-light tabular-nums">{speed}</p><p className="mt-1 text-[10px] uppercase tracking-[.2em]">km/h</p></div>}
    {nearBuilding&&!driving&&!inside&&<button onClick={()=>runtime.current?.interact()} className="absolute bottom-28 left-1/2 z-10 min-h-12 max-w-[calc(100%-160px)] -translate-x-1/2 rounded-md border border-[#d3c19b]/60 bg-[#314536]/95 px-5 py-3 text-sm text-[#f1e7d0] shadow-xl"><span className="mr-3 rounded border border-white/25 px-1.5 py-1 text-xs">E</span>{nearBuilding.home?'Enter home':nearBuilding.outdoor?'Start activity':'Enter '+nearBuilding.name}</button>}
    {nearBeachHost&&beachHost&&!driving&&!inside&&!outdoorGreeting&&<button onClick={()=>setOutdoorGreeting(true)} className="absolute bottom-44 left-1/2 z-10 min-h-11 -translate-x-1/2 rounded-md border border-white/25 bg-[#314536]/95 px-4 text-sm text-white">Parler à {beachHost.name}</button>}
    {nearBadu&&!driving&&!inside&&!baduOpen&&<button onClick={()=>setBaduOpen(true)} className="absolute bottom-44 left-1/2 z-10 min-h-11 -translate-x-1/2 rounded-md border border-white/25 bg-[#314536]/95 px-4 text-sm text-white">Parler à Gran Badou</button>}
    {baduOpen&&<div className="absolute inset-0 z-40 grid place-items-center bg-[#101a16]/75 p-4"><section role="dialog" aria-modal="true" aria-label="Gran Badou" className="w-[min(94vw,440px)] rounded-xl border border-white/15 bg-[#243b35] p-5 text-white"><h2 className="text-xl font-semibold">Gran Badou</h2><div className="mt-3 flex gap-2"><button onClick={()=>setBaduLanguage('fr')} aria-pressed={baduLanguage==='fr'} className={TOOL}>Français</button><button onClick={()=>setBaduLanguage('en')} aria-pressed={baduLanguage==='en'} className={TOOL}>English</button></div><p className="mt-4 text-sm leading-relaxed">{baduLanguage==='fr'?"Bienvenue à Dakar Life ! Ici, tu peux construire ta vie, rencontrer des amis et découvrir la ville. Qui sait ? Tu rencontreras peut-être même l’amour ! Pour commencer, cherche un premier travail et prends ton temps pour explorer.":"Welcome to Dakar Life! Here you can build your life, meet friends and discover the city. Who knows? You might even find love! To get started, look for your first job and take your time exploring."}</p><p className="mt-3 text-xs text-white/60">{baduLanguage==='fr'?'Voix wolof à venir.':'Wolof voice coming later.'}</p><button onClick={()=>setBaduOpen(false)} className="mt-5 min-h-11 rounded-lg bg-white/15 px-4">{baduLanguage==='fr'?'Fermer':'Close'}</button></section></div>}
    {outdoorGreeting&&beachHost&&<div className="absolute inset-0 z-40 grid place-items-center bg-[#101a16]/75 p-4"><section role="dialog" aria-modal="true" aria-label={`Parler avec ${beachHost.name}`} className="w-[min(94vw,440px)] rounded-xl border border-white/15 bg-[#243b35] p-5 text-white"><p className="text-xs text-white/65">{beachHost.place} · {beachHost.role}</p><h2 className="mt-2 text-xl font-semibold">{beachHost.name}</h2><p className="mt-3 text-sm">Bonjour, bienvenue à {beachHost.place} !</p><button onClick={()=>setOutdoorGreeting(false)} className="mt-5 min-h-11 rounded-lg bg-white/15 px-4">Fermer</button></section></div>}
    {mission&&<div role="status" className="absolute left-1/2 top-1/3 z-20 -translate-x-1/2 rounded-lg bg-[#304334]/95 px-7 py-5 text-center text-[#eee4cc]"><p className="text-sm">{mission}</p><p className="mt-2 text-xs opacity-60">Activity in progress…</p></div>}
    <footer className="absolute bottom-3 left-3 right-3 z-10 flex min-h-14 items-center gap-3 rounded-md border border-white/10 bg-[#26382e]/95 px-4 text-[#d8d2be] sm:bottom-5 sm:left-6 sm:right-6"><p className="hidden flex-1 text-xs sm:block">{status}</p><button className={`${TOOL} sm:hidden`} onClick={()=>setMapOpen(true)}>Destinations</button><button className={TOOL} onClick={()=>runtime.current?.interact()} disabled={!near||driving}>Interact</button><span className="ml-auto text-[10px] uppercase tracking-[.15em] text-[#b4a17b]">Dakar, Sénégal</span></footer>
    {mapOpen&&<CityMap position={position} baduPosition={baduPosition} full onChoose={choose} onClose={()=>setMapOpen(false)}/>}
    {phone&&<World3DPhone onClose={()=>setPhone(false)}/>}
    {inside==='home'&&<div className="absolute inset-0 z-50"><Home dakarTestPlayer houseName={houseName} onLeave={()=>{setInside(null);emit({type:'went-outside'});}} onQuestEvent={emit}/></div>}
    {inside&&inside!=='home'&&<div className="absolute inset-0 z-50"><Venue vertexMarieme placeId={inside} onLeave={()=>setInside(null)} onGoHome={()=>setInside('home')} onQuestEvent={emit}/></div>}
  </>;
}


