import { Container, Graphics, Text } from 'pixi.js';
import { CharacterRig, type CharacterPose } from './character-rig';
import type { Player } from '../game-provider';
import { carMesh } from '@/lib/vehicle-mesh';
import type { Vehicle } from '@/lib/garage';
import { footprint, DECOR, type FurniturePlacement } from '@/lib/home-layout';
import { HOME_OBJECTS } from '@/lib/home-objects';
import { homeTheme } from '@/lib/home-theme';
import { CITY_W, CITY_H, DISTRICTS, cityPlaces, isRoad, isWater, type CityMap, type Point } from '@/lib/isometric-world';
import { followCamera, cameraVertex, projectPerspective, projectPolygon, groundFromScreen, homeHeading, screenFacing, smoothYaw, type WorldVertex, type PerspectiveCamera } from '@/lib/immersive-camera';

type Face={points:WorldVertex[];color:string;alpha?:number;outline?:boolean};
type Hit={id:string;kind:'home'|'decor'|'exit';points:number[];depth:number};
export type ImmersiveHomeFrame={player:Partial<Player>;position:Point;facing:Point;angle:number;layout:FurniturePlacement[];pose:CharacterPose;time:number;dt:number;activeFurniture?:string|null};
export type ImmersiveDriveFrame={city:CityMap;car:Vehicle;position:Point;heading:Point;route:Point[];trail:Point[];time:number;dt:number;moving:boolean;reducedMotion:boolean};
const V=(x:number,y:number,z=0):WorldVertex=>({x,y,z});
const tint=(hex:string,f:number)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('');
function box(faces:Face[],x:number,y:number,w:number,d:number,height:number,color:string,base=0,alpha=1){
  faces.push({points:[V(x,y,base+height),V(x+w,y,base+height),V(x+w,y+d,base+height),V(x,y+d,base+height)],color:tint(color,1.08),alpha});
  for(const [a,b,c,e,shade] of [[V(x,y,base),V(x+w,y,base),V(x+w,y,base+height),V(x,y,base+height),.86],[V(x+w,y,base),V(x+w,y+d,base),V(x+w,y+d,base+height),V(x+w,y,base+height),.72],[V(x+w,y+d,base),V(x,y+d,base),V(x,y+d,base+height),V(x+w,y+d,base+height),.92],[V(x,y+d,base),V(x,y,base),V(x,y,base+height),V(x,y+d,base+height),.78]] as [WorldVertex,WorldVertex,WorldVertex,WorldVertex,number][]){
    faces.push({points:[a,b,c,e],color:tint(color,shade),alpha});
  }
}
function contains(points:number[],p:Point){let inside=false;for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){const xi=points[i],yi=points[i+1],xj=points[j],yj=points[j+1];if((yi>p.y)!==(yj>p.y)&&p.x<(xj-xi)*(p.y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}

/** Perspective polygons and sprite billboards, rendered entirely by the existing 2D Pixi engine. */
export class ImmersiveRenderer extends Container {
  private backdrop=new Graphics();
  private floor=new Graphics();
  private shapes=new Container();
  private labels=new Container();
  private actor=new CharacterRig();
  private graphics=new Map<string,Graphics>();
  private tags=new Map<string,Text>();
  private hits:Hit[]=[];
  private camera:PerspectiveCamera|null=null;
  private yaw=0;
  private mode:'home'|'drive'|null=null;
  private places=cityPlaces('plateau');
  private homeHood='plateau';
  constructor(){super();this.shapes.sortableChildren=true;this.addChild(this.backdrop,this.floor,this.shapes,this.labels);this.shapes.addChild(this.actor);}
  private begin(mode:'home'|'drive',target:Point,heading:Point,width:number,height:number,dt:number){
    const desired=Math.atan2(heading.y,heading.x);
    this.yaw=this.mode===mode?smoothYaw(this.yaw,desired,dt):desired;this.mode=mode;
    this.camera=followCamera(target,{x:Math.cos(this.yaw),y:Math.sin(this.yaw)},width,height,mode);
    this.hits=[];this.floor.clear();this.backdrop.clear();
    for(const g of this.graphics.values()){g.visible=false;g.clear();}
    for(const t of this.tags.values())t.visible=false;
    this.actor.visible=mode==='home';
    return this.camera;
  }
  private ink(id:string){let g=this.graphics.get(id);if(!g){g=new Graphics();this.graphics.set(id,g);this.shapes.addChild(g);}g.visible=true;return g;}
  private paint(g:Graphics,faces:Face[],camera:PerspectiveCamera){
    const visible=faces.map(face=>({face,depth:face.points.reduce((n,p)=>n+cameraVertex(camera,p).depth,0)/face.points.length})).sort((a,b)=>b.depth-a.depth);
    for(const {face} of visible){const points=projectPolygon(camera,face.points);if(points.length){g.poly(points).fill({color:face.color,alpha:face.alpha??1});if(face.outline)g.stroke({color:'#263b36',width:.7,alpha:.24});}}
  }
  private tag(id:string,name:string,p:WorldVertex,camera:PerspectiveCamera){
    const q=projectPerspective(camera,p);if(!q||q.x<65||q.x>camera.width-65||q.y<115||q.y>camera.screenHeight-120)return;
    let t=this.tags.get(id);if(!t){t=new Text({text:name,style:{fontFamily:'Arial',fontSize:13,fontWeight:'600',fill:'#ffffff',stroke:{color:'#283f37',width:4}}});t.anchor.set(.5);this.tags.set(id,t);this.labels.addChild(t);}
    t.text=name;t.visible=true;t.position.set(q.x,q.y);t.scale.set(Math.max(.8,Math.min(1.1,6/q.depth)));
  }
  private hit(id:string,kind:Hit['kind'],faces:Face[],camera:PerspectiveCamera){
    for(const face of faces){const points=projectPolygon(camera,face.points);if(points.length)this.hits.push({id,kind,points,depth:face.points.reduce((n,p)=>n+cameraVertex(camera,p).depth,0)/face.points.length});}
  }
  pick(screen:Point){return [...this.hits].sort((a,b)=>a.depth-b.depth).find(hit=>contains(hit.points,screen))??null;}
  floorPoint(screen:Point){return this.camera?groundFromScreen(this.camera,screen):null;}
  home(frame:ImmersiveHomeFrame,width:number,height:number){
    const theme=homeTheme(frame.player.home??'Studio');
    const camera=this.begin('home',frame.position,homeHeading(frame.angle),width,height,frame.dt);
    this.backdrop.rect(0,0,width,height).fill(theme.wall[1]);
    const floorFaces:Face[]=[];
    for(let y=0;y<10;y++)for(let x=0;x<10;x++)floorFaces.push({points:[V(x,y),V(x+1,y),V(x+1,y+1),V(x,y+1)],color:theme.floorColors[(x+y)%theme.floorColors.length],outline:true});
    this.paint(this.floor,floorFaces,camera);
    const targetDepth=cameraVertex(camera,V(frame.position.x,frame.position.y)).depth;
    const walls=[{id:'north',p:[V(0,0),V(10,0),V(10,0,3.5),V(0,0,3.5)]},{id:'east',p:[V(10,0),V(10,10),V(10,10,3.5),V(10,0,3.5)]},{id:'south',p:[V(10,10),V(0,10),V(0,10,3.5),V(10,10,3.5)]},{id:'west',p:[V(0,10),V(0,0),V(0,0,3.5),V(0,10,3.5)]}];
    for(const wall of walls){
      const center=wall.p.reduce((p,v)=>({x:p.x+v.x/4,y:p.y+v.y/4}),{x:0,y:0}),depth=cameraVertex(camera,V(center.x,center.y)).depth;
      if(depth<=targetDepth+.5)continue; // cut away camera-side walls
      const g=this.ink('wall-'+wall.id),faces:Face[]=[{points:wall.p,color:theme.wall[wall.id==='north'||wall.id==='south'?1:2]}];
      const a=wall.p[0],b=wall.p[1],along=(t:number,z:number)=>V(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,z);
      faces.push({points:[along(0,0),along(1,0),along(1,.13),along(0,.13)],color:theme.skirting});
      if(wall.id==='south'){
        const door=[V(4.25,9.98),V(5.75,9.98),V(5.75,9.98,2.7),V(4.25,9.98,2.7)];faces.push({points:door,color:theme.door});this.hit('exit','exit',[{points:door,color:theme.door}],camera);this.tag('door','Sortir',V(5,9.95,2.9),camera);
      }else{
        const window=[along(.39,1.4),along(.65,1.4),along(.65,2.7),along(.39,2.7)];faces.push({points:window,color:'#76b8c3'});
        faces.push({points:[along(.39,1.4),along(.43,1.4),along(.43,2.7),along(.39,2.7)],color:'#f6ecce'});
        faces.push({points:[along(.61,1.4),along(.65,1.4),along(.65,2.7),along(.61,2.7)],color:'#f6ecce'});
        faces.push({points:[along(.39,2.04),along(.65,2.04),along(.65,2.12),along(.39,2.12)],color:'#f6ecce'});
      }
      this.paint(g,faces,camera);g.zIndex=-depth;
    }
    const rug:Face={points:[V(3.25,3.8,.012),V(6.75,3.8,.012),V(6.75,7.5,.012),V(3.25,7.5,.012)],color:theme.mat==='rug'?'#557c70':'#b49b63'};
    this.paint(this.floor,[rug],camera);
    for(let i=0;i<8;i++)this.paint(this.floor,[{points:[V(3.3,4+i*.43,.015),V(6.7,4+i*.43,.015),V(6.7,4.08+i*.43,.015),V(3.3,4.08+i*.43,.015)],color:'#d8c591'}],camera);
    for(const object of HOME_OBJECTS){
      const faces:Face[]=[],{x,y,w,d}=object;
      if(object.id==='bed'){
        box(faces,x+.15,y+.15,w-.3,d-.3,.42,'#79543e');box(faces,x+.14,y+.15,w-.28,d-.3,.20,'#f7efd9',.42);
        box(faces,x+.15,y+1.4,w-.3,d-1.6,.035,'#438173',.62);box(faces,x+.38,y+.42,.9,.65,.14,'#fff9e9',.63);box(faces,x+1.7,y+.42,.9,.65,.14,'#fff9e9',.63);box(faces,x+.1,y+.1,w-.2,.2,1.15,'#79543e');
      }else if(object.id==='fridge'){
        box(faces,x+.2,y+.2,w-.4,d-.4,2.25,'#dbe2dc');box(faces,x+.32,y+d-.13,w-.65,.08,.75,'#c2cdc6',1.45);box(faces,x+.32,y+d-.13,w-.65,.08,1.25,'#edf0e7',.12);box(faces,x+.53,y+d-.22,.09,.09,.55,'#485f58',.73);
      }else{
        box(faces,x+.1,y+.1,w-.2,d-.2,.12,'#8eaba9');box(faces,x+.15,y+.15,.12,d-.3,2.5,'#a2c5c6',0,.48);box(faces,x+.15,y+.15,w-.3,.12,2.5,'#99b8b7');box(faces,x+.5,y+.25,.08,.08,1.9,'#4c7676');box(faces,x+.46,y+.2,.4,.4,.06,'#d3ded9',2.05);
      }
      const g=this.ink('home-'+object.id);this.paint(g,faces,camera);this.hit(object.id,'home',faces,camera);g.zIndex=-cameraVertex(camera,V(x+w/2,y+d/2)).depth;
      this.tag(object.id,object.name,V(x+w/2,y+d/2,object.id==='bed'?1:2.6),camera);
    }
    for(const item of frame.layout){
      const {x,y,w,d}=footprint(item),faces:Face[]=[];
      const local=(u:number,v:number)=>{const rotation=item.rotation%4;return rotation===0?{x:x+u,y:y+v}:rotation===1?{x:x+w-v,y:y+u}:rotation===2?{x:x+w-u,y:y+d-v}:{x:x+v,y:y+d-u};};
      const localBox=(u:number,v:number,uw:number,vd:number,h:number,color:string,base=0)=>{const a=local(u,v),b=local(u+uw,v+vd);box(faces,Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(a.x-b.x),Math.abs(a.y-b.y),h,color,base);};
      const spec=DECOR.find(s=>s.id===item.id)!;
      if(item.id==='iso-sofa'){
        localBox(.05,.1,spec.w-.1,spec.d-.2,.4,'#815439');localBox(.12,.3,spec.w-.24,spec.d-.65,.24,spec.color,.4);
        localBox(.05,.05,spec.w-.1,.28,.9,spec.color);localBox(0,.15,.22,spec.d-.3,.8,spec.color);localBox(spec.w-.22,.15,.22,spec.d-.3,.8,spec.color);
        localBox(.32,.46,(spec.w-.7)/2,spec.d-.9,.03,'#e9bb81',.65);localBox(spec.w/2+.04,.46,(spec.w-.7)/2,spec.d-.9,.03,'#e9bb81',.65);
      }else if(item.id==='iso-table'){
        for(const u of [.15,spec.w-.3])for(const v of [.15,spec.d-.3])localBox(u,v,.15,.15,.75,'#725139');localBox(0,0,spec.w,spec.d,.12,spec.color,.75);localBox(.3,.3,spec.w-.6,spec.d-.6,.018,'#d5be79',.87);
      }else if(item.id==='iso-plant'){
        localBox(.15,.15,spec.w-.3,spec.d-.3,.55,'#b47750');localBox(.42,.42,.12,.12,1.4,'#6d6940',.5);
        for(let i=0;i<7;i++){const a=i*Math.PI*2/7,c=local(spec.w/2,spec.d/2),tip=local(spec.w/2+Math.cos(a)*.65,spec.d/2+Math.sin(a)*.65);faces.push({points:[V(c.x,c.y,1.85),V(tip.x,tip.y,1.25),V(tip.x+.12,tip.y+.12,1.5)],color:i%2?'#477b50':'#63985c'});}
      }else{localBox(.1,.1,spec.w-.2,spec.d-.2,.08,'#736442');localBox(.44,.44,.1,.1,1.3,'#64543a');localBox(.14,.14,spec.w-.28,spec.d-.28,.45,frame.player.homeLights?.[item.id]?'#f3d28a':'#c1a271',1.2);}
      const g=this.ink('decor-'+item.id);this.paint(g,faces,camera);g.zIndex=-cameraVertex(camera,V(x+w/2,y+d/2)).depth;this.hit(item.id,'decor',faces,camera);this.tag(item.id,spec.name,V(x+w/2,y+d/2,1.3),camera);
    }
    let actorPosition=frame.position;
    if(frame.pose==='sleep')actorPosition={x:1.45,y:2.7};
    if(frame.pose==='wash')actorPosition={x:1.5,y:8.3};
    const seat=frame.pose==='sit'&&frame.layout.find(item=>item.id===frame.activeFurniture);
    if(seat){const r=footprint(seat);actorPosition={x:r.x+r.w/2,y:r.y+r.d/2};}
    const q=projectPerspective(camera,V(actorPosition.x,actorPosition.y,frame.pose==='sit'?.5:frame.pose==='sleep'?.62:0));
    if(q){this.actor.update({x:0,y:0},0,frame.player,'',frame.time,frame.pose,false,screenFacing(camera.heading,frame.facing));this.actor.position.set(q.x,q.y);this.actor.scale.set(Math.min(4,camera.focal/q.depth*1.65/94));this.actor.zIndex=-q.depth+.03;}else this.actor.visible=false;
  }
  drive(frame:ImmersiveDriveFrame,width:number,height:number){
    const camera=this.begin('drive',{x:frame.position.x+.5,y:frame.position.y+.5},frame.heading,width,height,frame.dt);
    this.backdrop.rect(0,0,width,height).fill('#b5d6d7');
    this.backdrop.rect(0,height*.26,width,height*.10).fill('#dcd5b3');this.backdrop.rect(0,camera.horizon,width,height-camera.horizon).fill('#bd9b72');
    this.backdrop.circle(width*.79,height*.2,Math.min(width,height)*.043).fill({color:'#fff0bd',alpha:.9});
    // A calm Dakar skyline stays behind the actual road geometry.
    for(let i=0;i<14;i++){const h=20+(i*29)%68;this.backdrop.rect(i*width/13,camera.horizon-h,width/12,h).fill(i%2?'#9fa89a':'#b6b4a0');}
    const tiles:Face[]=[];
    for(let y=Math.max(0,Math.floor(frame.position.y)-23);y<Math.min(CITY_H,frame.position.y+24);y++)for(let x=Math.max(0,Math.floor(frame.position.x)-23);x<Math.min(CITY_W,frame.position.x+24);x++){
      const center=cameraVertex(camera,V(x+.5,y+.5));if(center.depth<-.5||center.depth>27||Math.abs(center.side)>14)continue;
      const road=isRoad(frame.city,x,y),water=isWater(x,y);
      tiles.push({points:[V(x,y),V(x+1,y),V(x+1,y+1),V(x,y+1)],color:road?'#586665':water?'#5a9fba':frame.city.solid[y*CITY_W+x]?'#c2aa83':'#bd9b72'});
      if(road&&((x+y)%3===0)){
        const horizontal=isRoad(frame.city,x-1,y)&&isRoad(frame.city,x+1,y);
        const points=horizontal?[V(x+.15,y+.96,.014),V(x+.65,y+.96,.014),V(x+.65,y+.985,.014),V(x+.15,y+.985,.014)]:[V(x+.96,y+.15,.014),V(x+.985,y+.15,.014),V(x+.985,y+.65,.014),V(x+.96,y+.65,.014)];
        tiles.push({points,color:'#e7d5a0'});
      }
    }
    this.paint(this.floor,tiles,camera);
    // Route ribbon follows the real map, including intersections and turns.
    let previous={x:frame.position.x+.5,y:frame.position.y+.5};
    const routeInk=this.ink('route');routeInk.zIndex=-100;
    for(const p of frame.route.slice(0,22)){
      const a=projectPerspective(camera,V(previous.x,previous.y,.025)),b=projectPerspective(camera,V(p.x+.5,p.y+.5,.025));
      if(a&&b)routeInk.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({color:'#e7c569',width:Math.max(1,7/b.depth),alpha:.72});previous={x:p.x+.5,y:p.y+.5};
    }
    if(this.homeHood!==frame.city.homeHood){this.homeHood=frame.city.homeHood;this.places=cityPlaces(frame.city.homeHood);}
    for(const place of this.places){
      const center=V(place.x+place.w/2,place.y+place.d/2),c=cameraVertex(camera,center);
      if(c.depth<5.8||c.depth>24||Math.abs(c.side)>13)continue;
      const faces:Face[]=[],h=Math.min(5,(place.h??80)/24);box(faces,place.x,place.y,place.w,place.d,h,place.color);
      for(let i=0;i<Math.min(5,place.w);i++)box(faces,place.x+.3+i,place.y+place.d+.02,.5,.035,.75,'#6b969a',1.4);
      const g=this.ink('building-'+place.id);this.paint(g,faces,camera);g.zIndex=-c.depth;
      this.tag('building-'+place.id,place.name,V(center.x,center.y,h+.3),camera);
    }
    for(const district of DISTRICTS)for(const [i,prop] of district.props.entries()){
      const c=cameraVertex(camera,V(prop.x+prop.w/2,prop.y+prop.d/2));if(c.depth<1||c.depth>23||Math.abs(c.side)>12)continue;
      const faces:Face[]=[];box(faces,prop.x,prop.y,prop.w,prop.d,prop.kind==='tower'?5:.9,prop.color??'#8b9a68');const g=this.ink(district.id+'-prop-'+i);this.paint(g,faces,camera);g.zIndex=-c.depth;
    }
    const carInk=this.ink('car'),faces:Face[]=[],heading=frame.heading,length=Math.hypot(heading.x,heading.y)||1,h={x:heading.x/length,y:heading.y/length};
    for(const face of carMesh(frame.car.body??'sedan',frame.car.color)){
      // The existing mesh stores height in artwork pixels; convert to map units.
      const worldPoints=face.points.map(p=>V(frame.position.x+.5+p.u*h.x-p.v*h.y,frame.position.y+.5+p.u*h.y+p.v*h.x,p.z/24));
      // Select the faces facing this camera. Roofs and decals remain visible.
      if(face.end!==undefined&&face.end>0)continue;
      faces.push({points:worldPoints,color:face.color,outline:!!face.outline});
    }
    this.paint(carInk,faces,camera);carInk.zIndex=-5.5;
    const fx=this.ink('car-effects');fx.zIndex=-5.8;
    if(frame.car.topTier&&frame.moving&&!frame.reducedMotion){
      const level=frame.car.effectLevel??1,color=level===5?'#c7b6ff':level===4?'#efffff':frame.car.color;
      for(let i=1;i<frame.trail.length;i++){
        const a=frame.trail[i-1],b=frame.trail[i];if(Math.hypot(a.x-b.x,a.y-b.y)>1.05)continue;
        const p=projectPerspective(camera,V(a.x+.5,a.y+.5,.018)),q=projectPerspective(camera,V(b.x+.5,b.y+.5,.018));
        if(p&&q){fx.moveTo(p.x,p.y).lineTo(q.x,q.y).stroke({color,width:Math.min(18,(3+level*2)*camera.focal/q.depth/32),alpha:.35});if(level>=3&&i%3===0)fx.circle(q.x,q.y,level*.6).fill({color:'#f9e6aa',alpha:.65});}
      }
    }
  }
}
