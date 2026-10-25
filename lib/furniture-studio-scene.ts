import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { createDakarMaterials } from './dakar-materials';
import { createDakarFurniture } from './dakar-furniture-art';
import { renderFurnitureThumbnail } from './furniture-thumbnail';
function disposeFurniture(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});root.removeFromParent();}

export type FurniturePlacement={id:string;sourceId:string;position:[number,number,number];rotation:number;scale:number;color?:string};
export type FurnitureRoom='living'|'bedroom'|'bathroom'|'empty';
const item=(sourceId:string,x:number,y:number,z:number,rotation=0):FurniturePlacement=>({id:sourceId+'-'+Math.random().toString(36).slice(2,7),sourceId,position:[x,y,z],rotation,scale:1});
export function furnitureRoomPreset(room:FurnitureRoom):FurniturePlacement[]{
 if(room==='empty')return [];
 if(room==='bathroom')return [item('coastal-basin-vanity',-.6,0,-2.9),item('coastal-timber-mirror',-.6,1.35,-3.38),item('coastal-globe-sconce',.15,1.6,-3.3),item('coastal-soap-dispenser',-.93,.81,-2.83),item('coastal-skincare-tray',-.14,.81,-2.86),item('heritage-footed-bathtub',-2.7,0,-.2,Math.PI/2),item('heritage-towel-stand',-1.7,0,.9),item('heritage-towel-side-table',-2.8,0,1.4),item('heritage-ceramic-toilet',1.5,0,-2.9),item('heritage-paper-stand',2,0,-2.65),item('heritage-shaded-sconce',1.5,1.65,-3.32),...[-1.2,0,1.2].flatMap(x=>[-1.2,0,1.2].map(z=>item('coastal-patterned-tiles',x,.004,z)))];
 if(room==='bedroom')return [item('apartment-storage-double-bed',-.6,0,-1),item('apartment-six-drawer-chest',2.6,0,-2.65),item('everyday-side-table',-1.8,0,-1.6),item('pebble-bedside-lamp',-1.8,.48,-1.6),item('apartment-standing-mirror',-3,0,-2.5,.3),item('apartment-open-wardrobe',1.45,0,-3.1),item('large-woven-apartment-rug',-.6,.005,.5),item('canvas-laundry-hamper',-2.7,0,.2),item('living-room-rubber-plant',2.8,0,2.3)];
 return [item('teranga-family-sofa',-.2,0,-2.25),item('timber-sling-lounge-chair',-2.45,0,-.2,.7),item('teranga-low-coffee-table',0,0,-.25),item('woven-sand-family-rug',0,.005,-.35),item('cotton-shade-floor-lamp',1.75,0,-2.4),item('living-room-rubber-plant',-3,0,-2.55),item('teranga-media-sideboard',2.8,0,.2,-Math.PI/2),item('side-table-leafy-plant',2.8,.54,-.3),item('reading-books-and-candle',.12,.42,-.23),item('woven-living-room-basket',-1.8,0,-2.4),item('dakar-abstract-wall-pair',-.2,1.52,-3.38),item('large-companion-cushion',1.6,0,1.5),item('stacking-ring-toy',1.65,0,.8),item('apartment-open-bookcase',-3.45,0,1.1,Math.PI/2)];
}
/** Isolated developer room: it never writes the city or the player's home layout. */
export function createFurnitureStudio(host:HTMLDivElement,onSelect:(id:string|null)=>void,onTransform:(item:FurniturePlacement)=>void){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#dddcd4');
 const camera=new THREE.PerspectiveCamera(37,1,.05,100);camera.position.set(9,8.2,10.5);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.25));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;host.appendChild(renderer.domElement);
 const library=createDakarMaterials({surfaces:['plaster'],grass:false}),room=new THREE.Group(),furnishings=new THREE.Group();scene.add(room,furnishings);
 scene.add(new THREE.HemisphereLight('#eee9df','#796f60',2.05));
 const sun=new THREE.DirectionalLight('#fff0d6',3.2);sun.position.set(3,8,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-6;sun.shadow.camera.right=6;sun.shadow.camera.top=6;sun.shadow.camera.bottom=-6;sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;sun.shadow.radius=3;scene.add(sun);
 const fill=new THREE.DirectionalLight('#c6d4df',.65);fill.position.set(-4,4,-2);scene.add(fill);
 const owned:THREE.Material[]=[];
 const mat=(role:Parameters<typeof library.material>[0],color:string)=>{const m=library.furnitureMaterial(role,'#ffffff').clone();m.color.set(color);owned.push(m);return m;};
 const timber=mat('wood','#b69a75'),wall=mat('plaster','#dfd9cb'),trim=mat('paint','#ece5d7'),dark=mat('metal','#665b4c');
 const box=(p:[number,number,number],s:[number,number,number],m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(...s),m);mesh.position.set(...p);mesh.castShadow=true;mesh.receiveShadow=true;room.add(mesh);return mesh;};
 // Individual floorboards expose physical scale; their albedo, normal and roughness maps remain shared.
 box([0,-.19,0],[8.2,.35,7.2],mat('paint','#655b50'));
 for(let row=0;row<24;row++)for(let segment=0;segment<4;segment++){const z=-3.35+row*.286,x=-3+segment*2;const board=box([x,-.008,z],[1.993,.032,.279],timber);const uv=board.geometry.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2,uv.getY(i)*.3);}
 box([0,1.4,-3.55],[8.2,2.8,.15],wall);box([-4.05,1.4,0],[.15,2.8,7.2],wall);
 box([0,.075,-3.44],[8,.15,.045],trim);box([-3.94,.075,0],[.045,.15,7],trim);
 // Window recess, glazing and softly layered curtains on the side wall.
 box([-3.953,1.65,-1.25],[.025,1.75,1.65],dark);
 const glass=mat('glass','#a5b7b9');box([-3.925,1.65,-1.25],[.025,1.58,1.48],glass);
 for(const y of [.81,1.65,2.49])box([-3.89,y,-1.25],[.07,.065,1.73],trim);
 for(const z of [-2.09,-1.25,-.41])box([-3.89,1.65,z],[.07,1.74,.065],trim);
 const curtain=mat('fabric','#d6cbb4');for(const side of [-2.27,-.23])for(let i=0;i<6;i++){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.047,.06,2.35,8,1),curtain);mesh.position.set(-3.79+(i%2)*.025,1.28,side+(i-2.5)*.065);mesh.castShadow=true;room.add(mesh);}
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,.65,0);orbit.enableDamping=true;orbit.minDistance=.65;orbit.maxDistance=22;orbit.maxPolarAngle=Math.PI*.49;orbit.update();
 const transform=new TransformControls(camera,renderer.domElement);transform.setSize(.75);transform.setTranslationSnap(.05);transform.setRotationSnap(Math.PI/12);transform.setScaleSnap(.05);scene.add(transform.getHelper());
 let selected:string|null=null,placements:FurniturePlacement[]=[],objects=new Map<string,THREE.Group>(),disposed=false,inspection=false,renderCount=0;
 const selectionBox=new THREE.Box3Helper(new THREE.Box3(),new THREE.Color('#bc8f56'));selectionBox.visible=false;scene.add(selectionBox);
 function select(id:string|null){selected=id;const o=id?objects.get(id):null;transform.detach();selectionBox.visible=!!o&&!inspection;if(o){selectionBox.box.setFromObject(o,true);if(!inspection)transform.attach(o);}onSelect(inspection?null:id);}
 transform.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;});
 transform.addEventListener('objectChange',()=>{const o=transform.object;if(!o)return;if(transform.mode==='scale'){const axis=transform.axis;const value=axis==='Y'?o.scale.y:axis==='Z'?o.scale.z:o.scale.x;o.scale.setScalar(Math.max(.05,Math.min(10,value)));}selectionBox.box.setFromObject(o,true);});
 transform.addEventListener('mouseUp',()=>{const o=transform.object,entry=placements.find(p=>p.id===selected);if(o&&entry)onTransform({...entry,position:o.position.toArray() as [number,number,number],rotation:o.rotation.y,scale:o.scale.x});});
 function replace(next:FurniturePlacement[]){const retain=next.find(p=>p.id===selected)?.id??null;transform.detach();for(const o of objects.values())disposeFurniture(o);objects=new Map();placements=next.map(p=>({...p,position:[...p.position]}));for(const p of placements){const o=createDakarFurniture(p.sourceId,library,p.color);o.position.fromArray(p.position);o.rotation.y=p.rotation;o.scale.setScalar(p.scale);o.userData.placementId=p.id;furnishings.add(o);objects.set(p.id,o);}select(retain);}
 function frame(id?:string){const o=id?objects.get(id):null;const bounds=o?new THREE.Box3().setFromObject(o,true):new THREE.Box3(new THREE.Vector3(-4,0,-3.5),new THREE.Vector3(4,2.8,3.5));const c=bounds.getCenter(new THREE.Vector3()),d=Math.max(.3,bounds.getSize(new THREE.Vector3()).length());orbit.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(.95,.68,1.25).multiplyScalar(d*.9));orbit.update();}
 function inspect(sourceId:string){inspection=true;room.visible=false;replace([item(sourceId,0,0,0)]);select(placements[0].id);frame(placements[0].id);}
 function showRoom(next:FurniturePlacement[]){inspection=false;room.visible=true;select(null);replace(next);frame();}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=[0,0];
 const pointerDown=(e:PointerEvent)=>{down=[e.clientX,e.clientY];};
 const pointerUp=(e:PointerEvent)=>{if(e.button!==0||transform.dragging||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4||transform.axis)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);let hit:THREE.Object3D|undefined=ray.intersectObjects(furnishings.children,true)[0]?.object;while(hit&&!hit.userData.placementId)hit=hit.parent??undefined;select(hit?.userData.placementId??null);};
 renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointerup',pointerUp);
 const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}});resize.observe(host);
 const visibility=()=>{if(document.hidden)renderer.setAnimationLoop(null);else if(!disposed)renderer.setAnimationLoop(draw);};
 function draw(){orbit.update();if(selected){const o=objects.get(selected);if(o)selectionBox.box.setFromObject(o,true);}renderer.render(scene,camera);renderCount++;}
 document.addEventListener('visibilitychange',visibility);renderer.setAnimationLoop(draw);
 return {thumbnail:(id:string)=>renderFurnitureThumbnail(renderer,library,id),ready:library.ready,replace,select,frame,inspect,showRoom,setMode(mode:'translate'|'rotate'|'scale'){transform.showX=mode!=='rotate';transform.showY=true;transform.showZ=mode!=='rotate';transform.showXY=mode!=='scale';transform.showYZ=mode!=='scale';transform.showXZ=mode!=='scale';transform.showXYZE=false;transform.setMode(mode);},diagnostics(){return {ready:renderCount>2,objects:objects.size,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,textures:renderer.info.memory.textures,textureFailures:library.failures,selected,inspection};},get placements(){return placements;},dispose(){disposed=true;renderer.setAnimationLoop(null);document.removeEventListener('visibilitychange',visibility);resize.disconnect();transform.detach();transform.dispose();orbit.dispose();selectionBox.geometry.dispose();(selectionBox.material as THREE.Material).dispose();for(const o of objects.values())disposeFurniture(o);room.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});owned.forEach(m=>m.dispose());library.dispose();renderer.dispose();renderer.domElement.remove();}};
}

