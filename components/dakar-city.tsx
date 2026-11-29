"use client";

import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {progressSandaga,sandagaPhase} from '@/lib/sandaga-first-day';
import {useResidence} from '@/lib/use-residence';
import {NPC_RESIDENTS} from '@/lib/npc-catalog';
import {streetStops, frontageWalk, advanceWalker, type StreetWalk, type Walker} from '@/lib/dakar-street-residents';
import {createWorld3DCharacterAvatar} from '@/lib/world-3d-avatar';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createPlayerCutaway,createCameraCollision,PLAYER_CAMERA_STORAGE,type PlayerCameraMode} from '@/lib/dakar-player-camera';
import type { CityPostProcessing } from '@/lib/city-post-processing';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {CITY_LAYOUT,applyCityEditorDocument,CITY_WALK_RADIUS,cityEntrance,cityWalkable,cityPath,type Point,type CityBuilding} from '@/lib/dakar-city-layout';
import {createDakarCityArt,type CityCar} from '@/lib/dakar-city-art';
import {CITY_PROFILES} from '@/lib/dakar-city-profiles';
import {mergedHomePlot} from '@/lib/home-addresses';
import {parseEditorDocument} from '@/lib/dakar-editor-data';
import {createDakarMaterials} from '@/lib/dakar-materials';
import {contacts,currentStep,jobs} from "@/lib/neighborhood-work";
import {SANDAGA_PARKING,CAFE_PARKING,DELIVERY_PAY,canTakeKeys,takeStarterKeys,parkStarter,atCafeCurb,starterEdition} from "@/lib/starter-trip";
import {besideVehicle,clearAt,initialDriveState,stepDriving,findSafeVehicleExit,type DriveState} from '@/lib/dakar-driving';
import {createWorld3DPlayerAvatar,poseWorld3DAvatar,syncWorld3DAvatar,triggerWorld3DAvatarAnimation,world3DAvatarLocked,world3DAvatarRunning,world3DAvatarState} from '@/lib/world-3d-avatar';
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
import {unlockAudio,footstep,coin} from '@/lib/sound';

const Home=dynamic(()=>import('./world-3d-home').then(m=>m.World3DHome),{ssr:false});
const Venue=dynamic(()=>import('./world-3d-venue').then(m=>m.World3DVenue),{ssr:false});
type View='street'|'overview'|'market'|'coast'|'monument'|'homes'|'vehicles';
type Quality='performance'|'balanced'|'high';
type Runtime={view:(v:View,instant?:boolean)=>void;go:(id:string)=>void;interact:()=>void;vehicle:()=>void;greet:()=>void;camera:()=>void;cameraMode:(mode:PlayerCameraMode)=>void;animate:(id:AvatarAnimationId)=>void;quality:(q:Quality)=>void;diagnostics:()=>Record<string,unknown>};
const VIEWS:Record<Exclude<View,'street'>,{target:[number,number,number];camera:[number,number,number]}>= {
  overview:{target:[0,0,0],camera:[113,134,160]},market:{target:[-60,2,8],camera:[-87,15,35]},
  coast:{target:[-88,1,-35],camera:[-118,14,-9]},monument:{target:[0,3,21],camera:[16,9,39]},
  homes:{target:[79,2,-24],camera:[60,15,-3]},vehicles:{target:[-35,1,-45],camera:[-44,5,-35]},
};
const DISTRICT_NAMES:Record<string,string>={'centre-ville':'Centre Ville',almadies:'Les Almadies',sandaga:'Sandaga',plateau:'Le Plateau',yoff:'Yoff','grand-theatre':'Quartier des artistes'};
const TOOL='min-h-11 rounded-md border border-white/15 bg-[#23332c]/90 px-3 text-xs text-[#f0e8d6] hover:bg-[#3b5143] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4b47d]';
const busPosition={x:-35,z:-45};

function CityMap({position,full=false,onChoose,onClose,homeId,delivery}:{delivery?:boolean;position:Point;full?:boolean;onChoose?:(id:string)=>void;onClose?:()=>void;homeId?:string}){
  return <div className={full?'absolute inset-0 z-40 grid place-items-center bg-[#15261f]/95 p-4 backdrop-blur-md':'pointer-events-none h-[110px] w-[166px] overflow-hidden rounded-md border border-[#d4c8ab]/40 bg-[#c2beac]/90 sm:h-[126px] sm:w-[190px]'}>
    <div className={full?'relative w-full max-w-5xl':''}>
      {full&&<div className="mb-4 flex items-end justify-between"><div><p className="text-xs uppercase tracking-[.22em] text-[#c1ad86]">Dakar Life</p><h2 className="mt-1 text-2xl text-[#eee5d2]">Choose your destination</h2></div><button onClick={onClose} className={TOOL}>Close · M</button></div>}
      <svg viewBox={`${CITY_LAYOUT.land.minX} ${CITY_LAYOUT.land.minZ} ${CITY_LAYOUT.land.maxX-CITY_LAYOUT.land.minX} ${CITY_LAYOUT.land.maxZ-CITY_LAYOUT.land.minZ}`} className={full?'max-h-[65dvh] w-full rounded-lg bg-[#b8b8a4]':'h-full w-full'} aria-label={full?'City map with all original destinations':'Minimap'}>
        <rect x={CITY_LAYOUT.land.minX} y={CITY_LAYOUT.land.minZ} width={CITY_LAYOUT.land.maxX-CITY_LAYOUT.land.minX} height={CITY_LAYOUT.land.maxZ-CITY_LAYOUT.land.minZ} fill="#bfb9a5"/><rect x="-108" y="-72" width="8" height="144" fill="#6e9998"/>
        {CITY_LAYOUT.plazas.map(p=>p.radius?<circle key={p.id} cx={p.x} cy={p.z} r={p.radius} fill="#aaa58b"/>:<rect key={p.id} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d} fill={p.kind==='park'?'#84946b':'#b0aa91'}/>)}
        {CITY_LAYOUT.roads.map(r=><polyline key={r.id} points={r.points.map(p=>`${p.x},${p.z}`).join(' ')} fill="none" stroke="#636a5f" strokeWidth={r.width} strokeLinejoin="round" strokeLinecap="round"/>)}
        {CITY_LAYOUT.buildings.map(b=><g key={b.id} onClick={()=>onChoose?.(b.id)} role={full?'button':undefined} tabIndex={full?0:undefined} onKeyDown={e=>{if(e.key==='Enter')onChoose?.(b.id);}} className={full?'cursor-pointer outline-none hover:opacity-70 focus:opacity-60':''}><rect x={b.x-b.w/2} y={b.z-b.d/2} width={b.w} height={b.d} rx=".4" fill={b.id===homeId?'#efba48':b.home?'#92937f':b.outdoor?'#aca785':'#c0b291'} stroke="#77776a" strokeWidth=".35"/>{full&&!b.home&&<text x={b.x} y={b.z+.3} textAnchor="middle" fill="#293d32" fontSize="2.4" fontWeight="600">{b.name.length>20?b.name.slice(0,18)+'…':b.name}</text>}{b.id===homeId&&<text x={b.x} y={b.z-b.d/2-2} textAnchor="middle" fill="#153c38" fontSize={full?4:5} fontWeight="800">My home</text>}<title>{b.id===homeId?'My home - ':''}{b.name}</title></g>)}
        {delivery&&<circle cx={CAFE_PARKING.x} cy={CAFE_PARKING.z} r={3.5} fill="#59d992" stroke="#143d2d"><title>Café Teranga delivery bay</title></circle>}
        <circle cx={position.x} cy={position.z} r={full?1.8:2.4} fill="#f5e9b7" stroke="#314a3a" strokeWidth=".8"/>
      </svg>
      {full&&<p className="mt-3 text-xs text-[#c5c2aa]">Your home is marked in gold. Select a building to walk to its entrance.</p>}
    </div>
  </div>;
}

export default function DakarCity(){
  const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const profile=CITY_PROFILES.merged;
      for(const url of [profile.projectUrl,profile.defaultUrl]){
        try {
          const response=await fetch(url,{cache:'no-store',signal:controller.signal});
          if(!response.ok)continue;
          const document=parseEditorDocument(await response.json());
          if(controller.signal.aborted)return;
          if(document.cityId!==profile.key)continue;
          applyCityEditorDocument(document);
          setState('ready');
          return;
        } catch { if(controller.signal.aborted)return; }
      }
      if(!controller.signal.aborted)setState('error');
    }
    void load();
    return ()=>controller.abort();
  },[attempt]);
  if(state==='ready')return <DakarCityRuntime/>;
  return <div className="grid h-full place-content-center gap-3" role="status">
    {state==='loading'?'Loading Dakar…':'The city map could not load.'}
    {state==='error'&&<button className={TOOL} onClick={()=>{setState('loading');setAttempt(n=>n+1);}}>Retry</button>}
  </div>;
}
function DakarCityRuntime(){
  const useLocalNpcAssets=['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
  const residence=useResidence(),residenceRef=useRef(residence);residenceRef.current=residence;
  const myHomeId=residence.housing ? mergedHomePlot(residence.housing.home.houseId) : undefined;
  const game=useGame(),gameRef=useRef(game);gameRef.current=game;const {emit}=useWorld3DQuest(),emitRef=useRef(emit);emitRef.current=emit;
  const mount=useRef<HTMLDivElement>(null),runtime=useRef<Runtime|null>(null),touch=useRef<MovementInput>({x:0,y:0});
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[view,setView]=useState<View>('street'),[mapOpen,setMapOpen]=useState(false),[phone,setPhone]=useState(false),[placesOpen,setPlacesOpen]=useState(false);
  const [contextLost,setContextLost]=useState(false);
  const [quality,setQuality]=useState<Quality>('balanced');
  const [cameraMode,setCameraMode]=useState<PlayerCameraMode>('classic');
  const toolsButton=useRef<HTMLButtonElement>(null);
  const [nearResident,setNearResident]=useState<string|null>(null),[greeting,setGreeting]=useState('');
  const closeTools=()=>{setPlacesOpen(false);toolsButton.current?.focus();};
  const dayPhase=sandagaPhase(game.player.firstDay);
  const marketGoal = dayPhase === 'market' ? 'Meet Fatou at the Sandaga produce counter.'
    : dayPhase === 'order' ? 'Finish packing the lunch order at Sandaga.'
    : dayPhase === 'purchase' ? 'Choose your first purchase at Sandaga.' : '';
  const [arrivalNote,setArrivalNote]=useState('');
  const [inside,setInside]=useState<string|null>(()=>dayPhase==='home'?'home':null),[houseName,setHouseName]=useState<string|undefined>(),insideRef=useRef(inside);insideRef.current=inside;
  const startingAtHome=inside==='home'&&dayPhase==='home';
  const brake=useRef(false);
  const [near,setNear]=useState<string|null>(null),[driving,setDriving]=useState(false),[speed,setSpeed]=useState(0),[position,setPosition]=useState<Point>(CITY_LAYOUT.spawn);
  const [status,setStatus]=useState('WASD to walk · Drag to turn · E to enter · M for the map'),[mission,setMission]=useState('');
  const missionRef=useRef<{timer:ReturnType<typeof setTimeout>}|null>(null),paused=useRef(false);paused.current=contextLost||!!inside||mapOpen||phone||!!mission;
  const areaDocument=getActiveCityEditorDocument(),currentArea=areaDocument?neighborhoodArea(areaDocument,position.x,position.z):undefined;
  const counterStep=currentStep(game.player),activeWork=game.player.neighborhoodWork?.active;
  const starterTrip=game.player.starterTrip,parked=starterTrip?.parked??SANDAGA_PARKING;
  const byCar=Math.hypot(position.x-parked.x,position.z-parked.z)<4;
  const carAction=driving?(starterTrip?.stage==='carrying'&&atCafeCurb(position)?'Park & deliver':'Park & exit'):byCar?(starterTrip?'Drive Sunu 504':'Take free Sunu & lunch order'):'Find Sunu 504';
  const nearBuilding=CITY_LAYOUT.buildings.find(b=>b.id===near),currentDistrict=CITY_LAYOUT.buildings.reduce((best,b)=>Math.hypot(b.x-position.x,b.z-position.z)<Math.hypot(best.x-position.x,best.z-position.z)?b:best,CITY_LAYOUT.buildings[0]??{district:'centre-ville',x:0,z:0}).district;
  const startActivity=(b:CityBuilding)=>{
    if(missionRef.current)return;const activity=activitiesAt(b.id)[0];if(!activity)return;
    const quote=quoteCityActivity(gameRef.current.player,activity,Date.now());if(!quote.allowed){gameRef.current.notify(quote.reason??'Activity unavailable');return;}
    setMission(activity.title);const timer=setTimeout(()=>{gameRef.current.update(p=>finishCityActivity(p,quote,Date.now()));emitRef.current({type:'worked',placeId:b.id});coin();gameRef.current.notify(`${activity.title} · +${quote.money} FCFA`);missionRef.current=null;setMission('');},quote.duration);missionRef.current={timer};
  };
  const startActivityRef=useRef(startActivity);startActivityRef.current=startActivity;
  const choose=(id:string)=>{setMapOpen(false);setPlacesOpen(false);runtime.current?.go(id);};
  const chooseView=(next:View)=>{setView(next);runtime.current?.view(next);};

  useEffect(()=>{
    const host=mount.current;if(!host||startingAtHome)return;let disposed=false,raf=0;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{setError('The 3D world could not start. Enable hardware acceleration and reload.');return;}
    const mobile=host.clientWidth<700;renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.setSize(host.clientWidth,host.clientHeight);
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
    renderer.domElement.style.touchAction='none';renderer.domElement.setAttribute('aria-label','Explore Dakar. WASD moves, drag turns the camera, E enters buildings, M opens the map.');host.appendChild(renderer.domElement);
    const scene=new THREE.Scene();scene.background=new THREE.Color('#c1c9c5');scene.fog=new THREE.Fog('#c1c9c5',100,180);
    const makeEnvironment=()=>{
      const generator=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
      try{return generator.fromScene(room,.08);}finally{room.dispose();generator.dispose();}
    };
    let env=makeEnvironment(),graphicsLost=false;
    scene.environment=env.texture;scene.environmentIntensity=.3;
    scene.add(new THREE.HemisphereLight('#ece8db','#827f6e',1.15));
    const sun=new THREE.DirectionalLight('#fff0d7',2.8);sun.position.set(-32,54,24);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:160});sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
    const camera=new THREE.PerspectiveCamera(48,host.clientWidth/host.clientHeight,.15,180),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.1;controls.enablePan=false;controls.minDistance=3;controls.maxDistance=34;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.485;controls.rotateSpeed=.65;controls.zoomSpeed=.75;
    const materials=createDakarMaterials({streamTextures:true}),city=createDakarCityArt(materials,{streetAssets:true});scene.add(city.root);
    const ground=city.root.getObjectByName('Textured roads, pavements and ground');
    const groundRay=new THREE.Raycaster(), groundOrigin=new THREE.Vector3(), down=new THREE.Vector3(0,-1,0);
    let groundX=Infinity,groundZ=Infinity,groundY=.19;
    const playerGround=(x:number,z:number)=>{
      if(!ground||Math.hypot(x-groundX,z-groundZ)<.2)return groundY;
      groundX=x;groundZ=z;groundOrigin.set(x,3,z);groundRay.set(groundOrigin,down);groundRay.far=4;
      const hit=groundRay.intersectObject(ground,true)[0];
      groundY=hit?hit.point.y+.05:.19;
      return groundY;
    };
    const cutaway=createPlayerCutaway(),cameraCollision=createCameraCollision(city.root);
    const actor=createWorld3DPlayerAvatar(gameRef.current.player,()=>{if(!disposed)setError('The supplied character could not load; refresh to retry.');});scene.add(actor);
    let pos={...CITY_LAYOUT.spawn};try{const saved=JSON.parse(localStorage.getItem('dakarlife-merged-city-position-v1')??'null');if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)&&cityWalkable(saved,.4))pos=saved;}catch{}
    actor.position.set(pos.x,.19,pos.z);controls.target.set(pos.x,1.35,pos.z);camera.position.set(pos.x+10,10,pos.z+15);controls.update();
    const pickingCamera=camera.clone();
    let activeView:View='street',drive:DriveState|null=null,playerCar:CityCar|null=null,route:Point[]=[],nearId:string|null=null,loaded=false,time=0,last=performance.now(),lastHud=0,lastSave=0,lastFoot=0;
    let frames=0,frameTime=0,freeze=false,transitioning=false,qualityMode:Quality='balanced',lastSample=performance.now(),cpuFrame=0,renderSubmit=0,resolutionAt=0;
    let shadowAt=0;const shadowCenter=new THREE.Vector3(Infinity,0,Infinity),shadowPosition=new THREE.Vector3(),sunOffset=new THREE.Vector3(-32,54,24),followTarget=new THREE.Vector3(),desiredMotion=new THREE.Vector2();
    const targetCamera=new THREE.Vector3(),targetLook=new THREE.Vector3();
    let playerCameraMode:PlayerCameraMode='classic',lastCameraInput=-Infinity,cameraHeld=false,collisionDistance=Infinity,renderDistance=0;
    const cameraBufferSize=new THREE.Vector2(),orbitPosition=new THREE.Vector3(),boom=new THREE.Vector3();
    const classicOffset=new THREE.Vector3(10,8.65,15),thirdOffset=new THREE.Vector3(0,1.55,-5.5);
    const configurePlayerCamera=()=>{
      const third=playerCameraMode==='third-person';
      controls.minDistance=third?2.5:3;controls.maxDistance=third?10:34;
      controls.minPolarAngle=third?.38:.12;controls.maxPolarAngle=third?Math.PI*.54:Math.PI*.485;
      camera.fov=third?60:48;camera.updateProjectionMatrix();
    };
    const keys=new Set<string>(),forward=new THREE.Vector3(),right=new THREE.Vector3(),offset=new THREE.Vector3(),v=new THREE.Vector2();
    let post:CityPostProcessing|null=null,postLoading:Promise<void>|null=null;
    const ensurePost=()=>{
      if(post||postLoading||mobile)return;
      postLoading=import('@/lib/city-post-processing').then(({createCityPostProcessing})=>{
        if(disposed||qualityMode!=='high')return;
        post=createCityPostProcessing(renderer,scene,camera,host.clientWidth,host.clientHeight);
      }).catch(()=>{if(!disposed)setStatus('High-detail effects could not load. Standard rendering is active.');}).finally(()=>{postLoading=null;});
    };
    const updateViewRange=()=>{
      const street=activeView==='street',far=qualityMode==='high'?330:qualityMode==='performance'?75:180;
      const expandedOverview=activeView==='overview'&&getActiveCityEditorDocument()?.designVersion===1,span=Math.max(CITY_LAYOUT.width,CITY_LAYOUT.depth);
      camera.near=expandedOverview?2:.03;camera.far=street?far:activeView==='overview'?(expandedOverview?Math.max(600,span*3.5):600):500;camera.updateProjectionMatrix();
      (scene.fog as THREE.Fog).near=street?(qualityMode==='high'?135:qualityMode==='performance'?48:100):activeView==='overview'?(expandedOverview?span*2.2:300):135;
      (scene.fog as THREE.Fog).far=street?far:activeView==='overview'?(expandedOverview?span*3.3:480):330;
    };
    let residentsSettled=false;
    const pedestrians: { actor: THREE.Group; walk: StreetWalk; walker: Walker; stop: typeof streetStops[number]; name: string; greetings: number }[]=[];
    let neighbor: typeof pedestrians[number] | undefined;
    const traffic:Array<{car:CityCar;path:Point[];at:number;t:number;speed:number}>=[];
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
      if(next==='street'){const p=drive??pos;configurePlayerCamera();targetLook.set(p.x,drive?1.1:1.35,p.z);targetCamera.copy(targetLook).add(playerCameraMode==='classic'?classicOffset:thirdOffset.clone().applyAxisAngle(camera.up,(drive?.yaw??actor.rotation.y)));controls.enablePan=false;collisionDistance=Infinity;}
      else {camera.fov=48;camera.updateProjectionMatrix();controls.minDistance=3;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.485;targetLook.set(...VIEWS[next].target);targetCamera.set(...VIEWS[next].camera);controls.maxDistance=300;controls.enablePan=true;}
      if(next==='overview'&&getActiveCityEditorDocument()?.designVersion===1){const b=CITY_LAYOUT.land,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,size=Math.max(b.maxX-b.minX,b.maxZ-b.minZ);targetLook.set(cx,0,cz);targetCamera.set(cx+size*.65,size*.9,cz+size*.8);controls.maxDistance=Math.max(300,size*2);}
      city.setOverview(next==='overview');
      updateViewRange();shadowAt=0;
      if(instant){camera.position.copy(targetCamera);controls.target.copy(targetLook);controls.update();transitioning=false;}
    };
    const applyCameraMode=(mode:PlayerCameraMode)=>{
      if(mode!=='classic'&&mode!=='third-person')return;
      if(playerCameraMode==='classic'&&activeView==='street')classicOffset.subVectors(camera.position,controls.target);
      playerCameraMode=mode;setCameraMode(mode);setCamera('street');
      setStatus(mode==='classic'?'Classic camera · Drag to turn · Scenery clears around your player':'Third-person camera · Drag to look · Scroll to zoom · C switches camera');
      try{localStorage.setItem(PLAYER_CAMERA_STORAGE,mode);}catch{}
    };
    const go=(id:string)=>{
      const b=CITY_LAYOUT.buildings.find(q=>q.id===id);if(!b)return;if(drive){setStatus('Park and leave your car before choosing a walking route.');return;}
      const path=cityPath(pos,cityEntrance(b));if(!path?.length){setStatus('No clear route from here. Choose a nearby pavement.');return;}route=path;setCamera('street');setStatus(loaded ? `Walking to ${b.name}` : `Route to ${b.name} selected. Walking starts when the city loads.`);
    };
    const interact=()=>{
      if(paused.current||drive||!nearId)return;const b=CITY_LAYOUT.buildings.find(q=>q.id===nearId);if(!b)return;route=[];keys.clear();touch.current={x:0,y:0};
      if(b.home){const mine=residenceRef.current.housing?.home;if(!mine||mergedHomePlot(mine.houseId)!==b.id){gameRef.current.notify(mine?'This is another residence. Your address is '+mine.address:residenceRef.current.error||'Loading your home assignment...');return;}const returning=sandagaPhase(gameRef.current.player.firstDay)==='return';
        setArrivalNote(returning?(gameRef.current.player.firstDay?.sandaga?.choice==='save'?'First day complete. Your market earnings are in your wallet.':'First day complete. Open the furniture editor to place your purchase.'):'');
        gameRef.current.update(p=>({...progressSandaga(p,{type:'arrive'}),homeVisited:true}));setHouseName('My home - '+mine.address);setInside('home');}
      else if(venueForPlace(b.id)){localStorage.setItem('dakarlife-merged-city-position-v1',JSON.stringify(pos));setInside(b.id);}else startActivityRef.current(b);
    };
    const savedParking=gameRef.current.player.starterTrip?.parked;
    const parking=savedParking&&[savedParking.x,savedParking.z,savedParking.yaw].every(Number.isFinite)&&clearAt(savedParking.x,savedParking.z,savedParking.yaw)?savedParking:SANDAGA_PARKING;
    let loadingCar:Promise<CityCar|null>|null=null,boarding=false;
    let otherCars:CityCar[]=[];
    const loadStarterCar=()=>{
      if(!loadingCar){
        const p=gameRef.current.player,item=starterEdition(p);
        loadingCar=city.addStarterSedan(parking,parking.yaw,p.vehicleColors?.[item.id]??item.color)
          .then(car=>{if(car&&!disposed){playerCar=car;otherCars=city.cars.filter(c=>c!==car);contact(car.root,2.5,5);}return car;})
          .catch(()=>{loadingCar=null;return null;});
      }
      return loadingCar;
    };
    const bay=new THREE.Mesh(new THREE.RingGeometry(2.7,3.1,32),new THREE.MeshBasicMaterial({color:0x67db93,depthWrite:false}));
    bay.rotation.x=-Math.PI/2;bay.position.set(CAFE_PARKING.x,.22,CAFE_PARKING.z);bay.visible=false;scene.add(bay);
    const vehicle=async()=>{
      if(paused.current||!loaded||boarding)return;
      if(drive&&playerCar){
        const exit=findSafeVehicleExit(drive,otherCars);
        if(!exit){gameRef.current.notify('Brake to a stop with space beside the car.');return;}
        const parked={x:drive.x,z:drive.z,yaw:drive.yaw};
        const delivered=gameRef.current.player.starterTrip?.stage==='carrying'&&atCafeCurb(parked);
        gameRef.current.update(p=>parkStarter(p,parked));
        pos=exit;localStorage.setItem('dakarlife-merged-city-position-v1',JSON.stringify(exit));
        actor.position.set(pos.x,.19,pos.z);actor.visible=true;drive=null;setDriving(false);
        keys.clear();touch.current={x:0,y:0};brake.current=false;setSpeed(0);setCamera('street');
        const message=delivered?`Delivered to Café Teranga. +${DELIVERY_PAY.toLocaleString('en-US')} VCFA. Your Sunu 504 is yours to keep.`:'Sunu 504 parked here.';
        if(delivered){coin();gameRef.current.notify(message);}setStatus(message);
        return;
      }
      boarding=true;
      try{
        const car=playerCar??await loadStarterCar();
        if(disposed||paused.current)return;
        if(!car){gameRef.current.notify('The Sunu could not load. Select Find Sunu 504 to retry.');return;}
        const parked=initialDriveState(car.position.x,car.position.z,car.yaw);
        if(Math.hypot(pos.x-car.position.x,pos.z-car.position.z)>=4){
          const door=findSafeVehicleExit(parked,otherCars),path=door&&cityPath(pos,door);
          if(!path){gameRef.current.notify('No walking route to the car from here.');return;}
          route=path;setCamera('street');setStatus('Walking to the Sunu 504. Press F or select the car button beside the door.');return;
        }
        const game=gameRef.current;
        if(!game.player.starterTrip&&!canTakeKeys(game.player)){game.notify('Finish your pending Sunu purchase at the garage first.');return;}
        const exit=findSafeVehicleExit(parked,otherCars);
        if(exit)localStorage.setItem('dakarlife-merged-city-position-v1',JSON.stringify(exit));
        game.update(takeStarterKeys);drive=parked;actor.visible=false;route=[];keys.clear();touch.current={x:0,y:0};brake.current=false;
        setDriving(true);setCamera('street');setStatus('W / S accelerate or reverse · A / D steer · Space brake · F park');
      }finally{boarding=false;}
    };
    const applyQuality=(q:Quality)=>{qualityMode=q;frames=0;frameTime=0;resolutionAt=performance.now();setQuality(q);renderer.shadowMap.enabled=q!=='performance';renderer.setPixelRatio(Math.min(devicePixelRatio,q==='performance'?.75:q==='high'?1.5:1));renderer.setSize(host.clientWidth,host.clientHeight);if(q==='high')ensurePost();else{post?.dispose();post=null;}post?.composer.setPixelRatio(renderer.getPixelRatio());post?.composer.setSize(host.clientWidth,host.clientHeight);updateViewRange();sun.shadow.mapSize.set(q==='high'?2048:1024,q==='high'?2048:1024);sun.shadow.map?.dispose();sun.shadow.map=null;shadowAt=0;try{localStorage.setItem('dakarlife-graphics-quality',q);}catch{}};
    const diagnostics=()=>({cityId:areaDocument?.cityId,ready:loaded,view:activeView,cameraMode:playerCameraMode,cameraDistance:renderDistance,cameraFov:camera.fov,cameraTransition:transitioning,cameraPosition:{x:pickingCamera.position.x,y:pickingCamera.position.y,z:pickingCamera.position.z},cutawayMaterials:cutaway.materialCount,cutawayActive:cutaway.active,quality:qualityMode,driving:!!drive,speed:drive?.speed??0,position:{...(drive??pos)},near:nearId,route:route.length,buildings:CITY_LAYOUT.buildings.length,businesses:40,foliage:city.foliageCount,cars:city.cars.length,npcs:pedestrians.length,residentsSettled,render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},frameMs:frames?frameTime/frames:0,cpuFrameMs:cpuFrame,renderSubmitMs:renderSubmit,materials:materials.materialCount,textureFailures:materials.failures,dpr:renderer.getPixelRatio(),ao:qualityMode==='high'&&!!post,postProcessingLoaded:!!post,farClip:camera.far,antialias:qualityMode==='high'&&post?'4x MSAA render target':'native browser MSAA'});
    const emote=(id:AvatarAnimationId)=>{if(paused.current||drive)return;keys.clear();route=[];v.set(0,0);touch.current={x:0,y:0};triggerWorld3DAvatarAnimation(actor,id);};
    const greet=()=>{
      if(!neighbor||paused.current||drive)return;
      const {actor:npc,walker,stop,name}=neighbor;
      if(Math.hypot(npc.position.x-pos.x,npc.position.z-pos.z)>4)return;
      walker.wait=Math.max(4,walker.wait);
      npc.rotation.y=Math.atan2(pos.x-npc.position.x,pos.z-npc.position.z);
      setGreeting(name+' · '+stop.lines[neighbor.greetings++ % stop.lines.length]);
    };
    runtime.current={view:setCamera,go,interact,greet,vehicle,animate:emote,quality:applyQuality,cameraMode:applyCameraMode,camera:()=>setCamera(activeView==='overview'?'street':'overview'),diagnostics};
    try{if(localStorage.getItem(PLAYER_CAMERA_STORAGE)==='third-person')applyCameraMode('third-person');}catch{}
    try{const savedQuality=localStorage.getItem('dakarlife-graphics-quality');if(savedQuality==='performance'||savedQuality==='balanced'||savedQuality==='high')applyQuality(savedQuality);}catch{}
    const release=()=>{brake.current=false;keys.clear();v.set(0,0);touch.current={x:0,y:0};};
    const keydown=(e:KeyboardEvent)=>{
      if(e.key==='Escape'&&toolsButton.current?.getAttribute('aria-expanded')==='true'){closeTools();return;}
      if((e.target as HTMLElement)?.closest('input,select,textarea,[contenteditable="true"]'))return;
      const key=e.key.toLowerCase();
      if(toolsButton.current?.getAttribute('aria-expanded')==='true')return;
      if(paused.current){if(key==='m'&&!e.repeat)setMapOpen(false);return;}
      if(key===' '&&(e.target as HTMLElement)?.closest('button,summary'))return;
      if(!e.repeat&&key==='v'){emote('victory');return;}
      if(!e.repeat&&key==='c'){applyCameraMode(playerCameraMode==='classic'?'third-person':'classic');return;}
      if(!e.repeat&&/^[0-9]$/.test(key)){emote(AVATAR_EMOTES[key==='0'?9:Number(key)-1]);return;}
      if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright',' '].includes(key)){e.preventDefault();keys.add(key);route=[];}
      if(e.repeat)return;if(key==='e')interact();if(key==='f')vehicle();if(key==='m')setMapOpen(open=>!open);if(key==='o')setCamera(activeView==='overview'?'street':'overview');
    };
    const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',release);
    const loseGraphics=(event:Event)=>{
      event.preventDefault();graphicsLost=true;release();setContextLost(true);
      if(loaded&&!drive)localStorage.setItem('dakarlife-merged-city-position-v1',JSON.stringify(pos));
    };
    const restoreGraphics=()=>{
      if(disposed)return;
      try{
        env.dispose();env=makeEnvironment();scene.environment=env.texture;
        shadowAt=0;renderer.shadowMap.needsUpdate=true;
        last=lastSample=performance.now();frames=0;frameTime=0;graphicsLost=false;
      }catch{setError('The city graphics could not be restored.');}
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost',loseGraphics);
    renderer.domElement.addEventListener('webglcontextrestored',restoreGraphics);
    const visibility=()=>{if(document.hidden)release();};document.addEventListener('visibilitychange',visibility);
    let pointerStart:Point|null=null;const raycaster=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.19),hit=new THREE.Vector3();
    const pointerdown=(e:PointerEvent)=>{if(e.button===0)pointerStart={x:e.clientX,z:e.clientY};transitioning=false;unlockAudio();};
    const pointerup=(e:PointerEvent)=>{if(!pointerStart||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.z)>5){pointerStart=null;return;}pointerStart=null;if(drive||paused.current)return;const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),pickingCamera);if(raycaster.ray.intersectPlane(groundPlane,hit)){const path=cityPath(pos,{x:hit.x,z:hit.z});if(path){route=path;setCamera('street');}}};
    renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',pointerup);
    const cameraStart=()=>{cameraHeld=true;lastCameraInput=performance.now();};
    const cameraEnd=()=>{cameraHeld=false;lastCameraInput=performance.now();};
    controls.addEventListener('start',cameraStart);controls.addEventListener('end',cameraEnd);
    const resize=()=>{const w=host.clientWidth,h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);post?.composer.setSize(w,h);};const observer=new ResizeObserver(resize);observer.observe(host);
    const animate=(now:number)=>{
      raf=requestAnimationFrame(animate);const sample=performance.now(),rawMs=Math.max(0,sample-lastSample);lastSample=sample;const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(!loaded||graphicsLost||document.hidden||insideRef.current||paused.current&&!freeze)return;const cpuStart=performance.now();
      const running=!paused.current&&!freeze;if(running)time+=dt;let moving=false;
      if(transitioning){const a=1-Math.exp(-dt*6);camera.position.lerp(targetCamera,a);controls.target.lerp(targetLook,a);if(camera.position.distanceTo(targetCamera)<.05)transitioning=false;}
      bay.visible=!!drive&&gameRef.current.player.starterTrip?.stage==='carrying';
      if(running&&loaded){
        syncWorld3DAvatar(actor,gameRef.current.player);
        const locked=!drive&&world3DAvatarLocked(actor);if(locked){keys.clear();route=[];v.set(0,0);touch.current={x:0,y:0};}
        const ix=locked?0:(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+touch.current.x;
        const iz=locked?0:(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-touch.current.y;
        if(drive&&playerCar){
          drive=stepDriving(drive,{throttle:iz,steer:ix,brake:brake.current||keys.has(' ')},dt,otherCars);playerCar.position={x:drive.x,z:drive.z};playerCar.yaw=drive.yaw;playerCar.root.position.set(drive.x,.15,drive.z);playerCar.root.rotation.y=drive.yaw;pos={x:drive.x,z:drive.z};
        }else{
          let dx=0,dz=0;if(ix||iz){const length=Math.max(1,Math.hypot(ix,iz));camera.getWorldDirection(forward);forward.y=0;forward.normalize();right.crossVectors(forward,camera.up).normalize();dx=(right.x*ix+forward.x*iz)/length;dz=(right.z*ix+forward.z*iz)/length;route=[];}
          else if(route.length){const p=route[0],dist=Math.hypot(p.x-pos.x,p.z-pos.z);if(dist<.13)route.shift();else{dx=(p.x-pos.x)/dist;dz=(p.z-pos.z)/dist;}}
          v.lerp(desiredMotion.set(dx,dz).multiplyScalar(keys.has('shift')||world3DAvatarRunning(actor)?4.6:2.9),Math.min(1,dt*13));
          const steps=Math.max(1,Math.ceil(v.length()*dt/.09)),before={...pos};
          const walkable=(p:Point)=>cityWalkable(p,CITY_WALK_RADIUS)&&!city.cars.some(c=>besideVehicle(p,c,.2));
          for(let i=0;i<steps;i++){const x=pos.x+v.x*dt/steps,z=pos.z+v.y*dt/steps;if(walkable({x,z:pos.z}))pos.x=x;if(walkable({x:pos.x,z}))pos.z=z;}
          moving=Math.hypot(pos.x-before.x,pos.z-before.z)>.001;actor.position.set(pos.x,playerGround(pos.x,pos.z),pos.z);
          if(moving){const targetYaw=Math.atan2(v.x,v.y),delta=THREE.MathUtils.euclideanModulo(targetYaw-actor.rotation.y+Math.PI,Math.PI*2)-Math.PI;actor.rotation.y+=delta*Math.min(1,dt*14);if(now-lastFoot>410){footstep();lastFoot=now;}}
        }
        // Traffic follows its connected street polyline; it yields to the player/controlled car.
        for(const t of traffic){const a=t.path[t.at],b=t.path[(t.at+1)%t.path.length],len=Math.hypot(b.x-a.x,b.z-a.z);if(Math.hypot(t.car.position.x-pos.x,t.car.position.z-pos.z)<5)continue;t.t+=dt*t.speed/Math.max(len,.01);if(t.t>=1){t.t-=1;t.at=(t.at+1)%t.path.length;}const aa=t.path[t.at],bb=t.path[(t.at+1)%t.path.length];t.car.position={x:THREE.MathUtils.lerp(aa.x,bb.x,t.t),z:THREE.MathUtils.lerp(aa.z,bb.z,t.t)};t.car.root.position.set(t.car.position.x,.15,t.car.position.z);t.car.yaw=Math.atan2(bb.x-aa.x,bb.z-aa.z);t.car.root.rotation.y=t.car.yaw;}
        for(const person of pedestrians){
          const {actor:npc,walk,walker,stop}=person;
          const walking=advanceWalker(walker,walk,stop.pause,dt);
          const fraction=walk.length ? walker.along/walk.length : 0;
          npc.position.set(THREE.MathUtils.lerp(walk.start.x,walk.end.x,fraction),.19,THREE.MathUtils.lerp(walk.start.z,walk.end.z,fraction));
          if(walking)npc.rotation.y=Math.atan2((walk.end.x-walk.start.x)*walker.direction,(walk.end.z-walk.start.z)*walker.direction);
          if(Math.hypot(npc.position.x-pos.x,npc.position.z-pos.z)<32)poseWorld3DAvatar(npc,walking,null,time);
        }
      }
      poseWorld3DAvatar(actor,moving,null,time);
      if(activeView==='street'&&!transitioning){
        offset.subVectors(camera.position,controls.target);controls.target.lerp(followTarget.set(pos.x,drive?1.1:1.35,pos.z),1-Math.exp(-dt*9));
        if(playerCameraMode==='third-person'&&(moving||drive&&Math.abs(drive.speed)>.5)&&!cameraHeld&&now-lastCameraInput>1600){
          const yaw=Math.atan2(offset.x,offset.z),behind=(drive?.yaw??actor.rotation.y)+Math.PI;
          const delta=THREE.MathUtils.euclideanModulo(behind-yaw+Math.PI,Math.PI*2)-Math.PI;
          offset.applyAxisAngle(camera.up,delta*(1-Math.exp(-dt*2)));
        }
        camera.position.copy(controls.target).add(offset);
      }
      shadowPosition.set(activeView==='overview'?0:Math.round(controls.target.x/4)*4,0,activeView==='overview'?0:Math.round(controls.target.z/4)*4);
      for(const item of contacts){
        const rig=item.subject.userData.playerRig;
        if(item.rig!==rig||item.mode!==qualityMode){item.subject.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=qualityMode==='high';});item.rig=rig;item.mode=qualityMode;}
        item.mesh.visible=qualityMode!=='high'&&item.subject.visible;item.mesh.position.set(item.subject.position.x,.208,item.subject.position.z);item.mesh.rotation.z=-item.subject.rotation.y;
      }
      if(renderer.shadowMap.enabled&&(shadowAt===0||shadowPosition.distanceToSquared(shadowCenter)>9||qualityMode==='high')){
        shadowCenter.copy(shadowPosition);sun.target.position.copy(shadowPosition);sun.position.copy(shadowPosition).add(sunOffset);const range=activeView==='overview'?125:30;Object.assign(sun.shadow.camera,{left:-range,right:range,top:range,bottom:-range});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;shadowAt=now;
      }
      controls.update();orbitPosition.copy(camera.position);
      if(activeView==='street'&&!transitioning){
        followTarget.set(pos.x,drive?1.1:1.35,pos.z);
        const safe=cameraCollision.distance(followTarget,camera.position);
        collisionDistance=Math.min(safe,Number.isFinite(collisionDistance)?THREE.MathUtils.lerp(collisionDistance,safe,1-Math.exp(-dt*5)):safe);
        boom.subVectors(camera.position,followTarget).normalize();camera.position.copy(followTarget).addScaledVector(boom,collisionDistance);camera.lookAt(followTarget);
      }
      renderDistance=camera.position.distanceTo(controls.target);pickingCamera.copy(camera);pickingCamera.updateMatrixWorld();
      renderer.getDrawingBufferSize(cameraBufferSize);
      cutaway.update(camera,actor.position,cameraBufferSize.x,cameraBufferSize.y,false);
      renderer.info.autoReset=false;renderer.info.reset();const renderStart=performance.now();if(qualityMode==='high'&&post)post.composer.render();else renderer.render(scene,camera);renderSubmit=performance.now()-renderStart;cpuFrame=performance.now()-cpuStart;
      camera.position.copy(orbitPosition);camera.lookAt(controls.target);camera.updateMatrixWorld();
      if(loaded&&rawMs>0&&rawMs<1000){frames++;frameTime+=rawMs;if(frames>180){frames=90;frameTime/=2;}}
      if(qualityMode==='balanced'&&frames>=90&&now-resolutionAt>5000){
        const mean=frameTime/frames,dpr=renderer.getPixelRatio(),cap=Math.min(devicePixelRatio,1);
        const next=mean>38?Math.max(.7,dpr-.1):mean<24?Math.min(cap,dpr+.05):dpr;
        if(Math.abs(next-dpr)>.001){renderer.setPixelRatio(next);renderer.setSize(host.clientWidth,host.clientHeight);post?.composer.setPixelRatio(next);post?.composer.setSize(host.clientWidth,host.clientHeight);frames=0;frameTime=0;}
        resolutionAt=now;
      }
      if(now-lastHud>250){let n:string|null=null,best=3.0;for(const b of CITY_LAYOUT.buildings){const e=cityEntrance(b),distance=Math.hypot(e.x-pos.x,e.z-pos.z);if(distance<best){best=distance;n=b.id;}}nearId=n;setNear(n);setPosition(old=>old.x===pos.x&&old.z===pos.z?old:{...pos});setSpeed(Math.round(Math.abs(drive?.speed??0)*3.6));
        let closest: typeof neighbor, range=4;
        if(!drive)for(const person of pedestrians){const distance=Math.hypot(pos.x-person.actor.position.x,pos.z-person.actor.position.z);if(distance<range){closest=person;range=distance;}}
        if(closest!==neighbor){neighbor=closest;setNearResident(closest?.name??null);setGreeting('');}
        lastHud=now;}
      if(now-lastSave>5000&&loaded&&!drive){localStorage.setItem('dakarlife-merged-city-position-v1',JSON.stringify(pos));lastSave=now;}
    };
    raf=requestAnimationFrame(animate);
    const load=city.ready.then(async()=>{
      if(disposed)return;
      const ring=CITY_LAYOUT.roads.find(r=>r.id==='rond-point-independance')?.points;
      if(ring&&ring.length>15)for(let i=0;i<2;i++){const at=i*15,car=city.addCar('rapide',ring[at],0,true);traffic.push({car,path:ring,at,t:0,speed:3.1+i*.4});contact(car.root,3.2,6.4);}
      contact(city.addCar('rapide',busPosition,0).root,3.2,6.4);
      const cast=NPC_RESIDENTS.filter(n=>n.assetStatus!=='male-integration-pending');
      for(const [i,stop] of streetStops.entries()){
        const building=CITY_LAYOUT.buildings.find(b=>b.id===stop.place),profile=cast[i];
        const walk=building&&frontageWalk(building);
        if(!walk||!profile)continue;
        const npc=createWorld3DCharacterAvatar(profile.appearance,profile.id,undefined,undefined,useLocalNpcAssets);
        npc.position.set(walk.start.x,.19,walk.start.z);scene.add(npc);contact(npc,1.1,.85);
        pedestrians.push({actor:npc,walk,walker:{along:0,direction:1,wait:i+1},stop,name:profile.name,greetings:0});
      }
      // Pedestrians stream into their routes independently of the player's movement controls.
      void Promise.allSettled([materials.ready,...pedestrians.map(p=>p.actor.userData.ready)]).then(()=>{residentsSettled=true;});
      await actor.userData.ready;
      if(disposed)return;
      cameraCollision.refresh(city.cars.map(car=>car.root));
      void loadStarterCar();
      loaded=true;frames=0;frameTime=0;lastSample=performance.now();shadowAt=0;setReady(true);
    }).catch((reason:unknown)=>{if(!disposed)setError('An environment asset failed to load: '+(reason instanceof Error?reason.message:String(reason)));});
    const pulse=()=>{if(gameRef.current.isDemo||!gameRef.current.supabaseId||insideRef.current)return;void heartbeat(gameRef.current.supabaseId,DISTRICT_NAMES[currentDistrict]??'Dakar',[pos.x,pos.z],'dakar-merged-v1');};const heartbeatTimer=setInterval(pulse,2000);
    const debugWindow=window as unknown as {__dakarCity?:unknown;__THREE_GAME_DIAGNOSTICS__?:unknown;__THREE_GAME_TEST_HOOKS__?:unknown};
    if(new URLSearchParams(location.search).get('inspect')==='1'){
      debugWindow.__dakarCity={diagnostics:()=>({...diagnostics(),characterState:world3DAvatarState(actor)}),ready:load,cameraMode:applyCameraMode,view:async(v:View)=>{await load;setCamera(v,true);},go,vehicle,interact};
      debugWindow.__THREE_GAME_DIAGNOSTICS__={renderer:renderer.info,geometryBudget:()=>scene.children.map(root=>{let triangles=0,meshes=0;root.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3*(o instanceof THREE.InstancedMesh?o.count:1);}});return{name:root.name||root.type,triangles,meshes};}),get state(){return diagnostics();}};
      debugWindow.__THREE_GAME_TEST_HOOKS__={async setState(name:string){if(!(name in VIEWS)&&name!=='street')throw new Error('Unknown state');await load;setCamera(name as View,true);return{state:name};},setPausedForScreenshot(on:boolean){freeze=on;}};
    }
    return()=>{disposed=true;runtime.current=null;delete debugWindow.__dakarCity;delete debugWindow.__THREE_GAME_DIAGNOSTICS__;delete debugWindow.__THREE_GAME_TEST_HOOKS__;cancelAnimationFrame(raf);clearInterval(heartbeatTimer);observer.disconnect();renderer.domElement.removeEventListener('webglcontextlost',loseGraphics);renderer.domElement.removeEventListener('webglcontextrestored',restoreGraphics);release();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',release);document.removeEventListener('visibilitychange',visibility);renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointerup',pointerup);controls.removeEventListener('start',cameraStart);controls.removeEventListener('end',cameraEnd);cutaway.dispose();controls.dispose();pedestrians.forEach(p=>disposeStudy(p.actor));bay.geometry.dispose();bay.material.dispose();city.dispose();materials.dispose();disposeStudy(actor);contacts.forEach(c=>c.mesh.removeFromParent());contactGeometry.dispose();contactMaterial.dispose();contactTexture.dispose();env.dispose();post?.dispose();renderer.dispose();renderer.domElement.remove();if(missionRef.current){clearTimeout(missionRef.current.timer);missionRef.current=null;}};
  },[startingAtHome]);
  return <>
    <div ref={mount} className="absolute inset-0 bg-[#a9b5ae]"/>
    {!inside&&<div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <header className="min-w-0 border-l-2 border-[#ddae68] bg-[#20372f]/95 px-3 py-2 text-[#fff1d9]">
          <h1 className="truncate text-sm font-semibold sm:text-lg">{currentArea?.name??DISTRICT_NAMES[currentDistrict]}</h1>
          <p className="text-xs tabular-nums text-[#e8d2af]">{game.player.balance.toLocaleString('fr-FR')} VCFA · {game.player.xp} XP</p>
        </header>
        <nav aria-label="City tools" className="pointer-events-auto flex shrink-0 gap-1">
          <button className={TOOL} onClick={()=>{setPlacesOpen(false);setMapOpen(true);}}>Map</button>
          <button className={TOOL} onClick={()=>{setPlacesOpen(false);setPhone(true);}}>Phone</button>
          <button className={TOOL} ref={toolsButton} aria-controls="street-tools" aria-expanded={placesOpen} onClick={()=>setPlacesOpen(!placesOpen)}>Tools</button>
        </nav>
      </div>
      {(counterStep&&activeWork||marketGoal||dayPhase==='return'||starterTrip?.stage==='carrying'||!starterTrip&&byCar||starterTrip?.stage==='paid'&&!game.player.neighborhoodWork?.serial)&&
        <aside aria-label="Current errand" className="pointer-events-auto mt-2 w-fit max-w-[min(17rem,75vw)] rounded-md border-l-2 border-[#d9ad66] bg-[#213e38]/95 px-3 py-1.5 text-xs text-[#fff0d3]">
          {counterStep&&activeWork ? <><p className="font-semibold">{jobs[activeWork.job].title}</p><p>Speak to {contacts[counterStep.at].name} at {contacts[counterStep.at].place}.</p>
            {!driving&&<button className="min-h-11 underline" onClick={()=>choose(counterStep.at)}>Walk to {contacts[counterStep.at].name}</button>}</>
          : starterTrip?.stage==='carrying' ? <p>Drive Fatou’s lunch to Café Teranga and park at the green ring.</p>
          : marketGoal ? <><p>{marketGoal}</p><button className="min-h-11 underline" onClick={()=>choose('sandaga-market')}>Walk to Sandaga</button></>
          : dayPhase==='return' ? <><p>Enter your home to finish the day.</p>{myHomeId&&<button className="min-h-11 underline" onClick={()=>choose(myHomeId)}>Walk home</button>}</>
          : !starterTrip ? <p>Take Fatou’s Sunu 504 and deliver lunch for {DELIVERY_PAY.toLocaleString('en-US')} VCFA.</p>
          : <button className="min-h-11 underline" onClick={()=>choose('cafe')}>Ask Awa about café work</button>}
        </aside>}
      {placesOpen&&<section id="street-tools" aria-label="Street tools" className="pointer-events-auto absolute right-2 top-14 max-h-[calc(100dvh-5rem)] w-72 max-w-[95vw] space-y-3 overflow-y-auto rounded-lg border border-[#c5a471]/50 bg-[#20372f] p-3 text-sm text-[#fff1d9] shadow-xl sm:right-4 sm:top-16">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Street tools</h2><button className={TOOL} onClick={closeTools}>Close</button></div>
        <div aria-label="Your home address">{residence.housing&&myHomeId ? <><p>My home · {residence.housing.home.address}</p><button className="min-h-11 underline" onClick={()=>choose(myHomeId)}>Walk home</button></> :
          <>{residence.error||'Finding your home…'} {residence.error&&<button className={TOOL} onClick={residence.retry}>Retry</button>}</>}</div>
        <label className="grid gap-1">Destinations<select id="city-destination" className={TOOL} value="" onChange={e=>choose(e.target.value)}><option value="">Choose a destination</option>{CITY_LAYOUT.buildings.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-2"><label className="grid gap-1">Camera<select id="player-camera" aria-label="Player camera" value={cameraMode} onChange={e=>runtime.current?.cameraMode(e.target.value as PlayerCameraMode)} className={TOOL}><option value="classic">Classic</option><option value="third-person">Third person</option></select></label>
          <label className="grid gap-1">Graphics<select id="graphics-quality" aria-label="Graphics quality" value={quality} onChange={e=>runtime.current?.quality(e.target.value as Quality)} className={TOOL}><option value="performance">Battery saver</option><option value="balanced">Balanced</option><option value="high">High detail</option></select></label></div>
        <div className="flex flex-wrap gap-2"><button className={TOOL} onClick={()=>{closeTools();chooseView(view==='overview'?'street':'overview');}}>{view==='overview'?'Street view':'City view'}</button>
          {!byCar&&!driving&&<button className={TOOL} disabled={!ready} onClick={()=>{closeTools();runtime.current?.vehicle();}}>{carAction}</button>}</div>
        <details><summary className="cursor-pointer py-3">City viewpoints</summary><div className="grid grid-cols-2 gap-2">{(['market','coast','monument','homes','vehicles'] as View[]).map(v=><button key={v} className={TOOL} onClick={()=>{closeTools();chooseView(v);}}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div></details>
        <details><summary className="cursor-pointer py-3">Emotes · 1–0</summary><div className="grid grid-cols-2 gap-2">{AVATAR_EMOTES.map(id=><button key={id} className={TOOL} onClick={()=>{closeTools();runtime.current?.animate(id);}}>{AVATAR_ANIMATION_LABELS[id]??id}</button>)}</div></details>
      </section>}
    </div>}
    {!startingAtHome&&!ready&&!error&&<div role="status" className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-[#283b31]/65"><div className="border-b border-[#cbb892] px-8 py-5 text-center text-[#e9dfca]"><p className="text-sm uppercase tracking-[.2em]">Opening Dakar</p><p className="mt-3 text-xs opacity-70">Preparing the city, materials and vehicles…</p></div></div>}
    {(contextLost||error)&&<div role="alert" className="absolute inset-x-4 top-40 z-30 mx-auto max-w-xl rounded border border-[#d1b196] bg-[#6d4537]/95 p-4 text-sm text-white">{contextLost?'Graphics paused. Waiting for the browser to restore the city.':error} <button className="ml-2 min-h-10 underline" onClick={()=>window.location.reload()}>Reload game</button></div>}
    <div className="absolute bottom-[96px] left-3 z-10 max-sm:hidden [@media(pointer:coarse)]:hidden sm:left-6"><CityMap position={position} homeId={myHomeId} delivery={starterTrip?.stage==='carrying'}/></div>
    <World3DControls input={touch} disabled={!!inside||mapOpen||phone||!!mission} className="bottom-28"/>
    {driving&&<div className="absolute bottom-28 right-3 z-10 max-w-[52vw] rounded-lg bg-[#26382e]/95 p-3 text-right text-[#f2ead6]">
      {starterTrip?.stage==='carrying'&&<p className="mb-1 text-xs">Fatou’s lunch order · Café Teranga · {Math.round(Math.hypot(position.x-CAFE_PARKING.x,position.z-CAFE_PARKING.z))} m<br/>Park in the green ring for {DELIVERY_PAY.toLocaleString('en-US')} VCFA.</p>}
      <button className={TOOL+" touch-none"} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);brake.current=true;}} onPointerUp={()=>brake.current=false} onLostPointerCapture={()=>brake.current=false} onPointerCancel={()=>brake.current=false}>Hold brake</button><p className="text-4xl font-light tabular-nums">{speed}</p><p className="mt-1 text-[10px] uppercase tracking-[.2em]">km/h</p></div>}
    {mission&&<div role="status" className="absolute left-1/2 top-1/3 z-20 -translate-x-1/2 rounded-lg bg-[#304334]/95 px-7 py-5 text-center text-[#eee4cc]"><p className="text-sm">{mission}</p><p className="mt-2 text-xs opacity-60">Activity in progress…</p></div>}
    {!inside&&<footer aria-label="Street actions" className="absolute inset-x-2 bottom-[max(.5rem,env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center gap-1.5 rounded-md text-xs text-[#f7ead4] sm:inset-x-4 sm:bottom-4">
      {greeting&&nearResident&&!driving&&<p role="status" className="w-fit max-w-sm rounded-md border-l-2 border-[#dfb56f] bg-[#213e38]/95 px-3 py-2 max-sm:basis-full">{greeting}</p>}
      {!greeting&&<p className="mr-auto hidden max-w-md rounded bg-[#23332c]/90 px-3 py-2 sm:block">{status}</p>}
      {nearBuilding&&!driving&&<button className={TOOL} onClick={()=>runtime.current?.interact()}><kbd className="mr-2 hidden text-[#e3be85] sm:inline">E</kbd>{nearBuilding.home?(nearBuilding.id===myHomeId?'Enter my home':'Private residence'):nearBuilding.outdoor?'Start activity':'Enter '+nearBuilding.name}</button>}
      {(driving||byCar)&&<button className={TOOL} disabled={!ready} onClick={()=>runtime.current?.vehicle()}>{carAction}</button>}
      {nearResident&&!driving&&<button className={TOOL} onClick={()=>runtime.current?.greet()}>Greet {nearResident}</button>}
    </footer>}
    {mapOpen&&<CityMap position={position} homeId={myHomeId} delivery={starterTrip?.stage==='carrying'} full onChoose={choose} onClose={()=>setMapOpen(false)}/>}
    {phone&&<World3DPhone onClose={()=>setPhone(false)}/>}
    {inside==='home'&&(startingAtHome||ready)&&myHomeId&&<div className="absolute inset-0 z-50"><Home houseName={houseName??('My home - '+residence.housing?.home.address)} dayNote={dayPhase==='home'?'Fatou has a paid order for you at Sandaga. Return to the street to meet her.':arrivalNote} onLeave={()=>{
      if(dayPhase==='home'){
        const home=CITY_LAYOUT.buildings.find(b=>b.home&&b.id===myHomeId);
        if(!home){game.notify('Your assigned front door is missing from the city map.');return;}
        localStorage.setItem('dakarlife-merged-city-position-v1',JSON.stringify(cityEntrance(home)));
        game.update(p=>progressSandaga(p,{type:'leave'}));
      }
      setInside(null);
    }} onQuestEvent={emit}/></div>}
    {inside&&inside!=='home'&&<div className="absolute inset-0 z-50"><Venue guideSandaga={inside==='sandaga-market'&&(!!marketGoal||dayPhase==='return')} vertexMarieme={useLocalNpcAssets} placeId={inside} onLeave={()=>setInside(null)} onGoHome={()=>{setInside(null);if(myHomeId)choose(myHomeId);}} onQuestEvent={emit}/></div>}
  </>;
}
