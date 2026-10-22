import type { CityBuilding, CityRoad, CityPlaza } from './dakar-city-layout';
import type { EditorObject } from './dakar-editor-data';
/** Pure original scenery seed: no runtime layout dependency, stable IDs across reloads. */
export function createDefaultEnvironmentObjects(layout:{buildings:CityBuilding[];roads:CityRoad[];plazas:CityPlaza[]}):EditorObject[]{
  const result:EditorObject[]=[],counts=new Map<string,number>();
  const add=(sourceId:string,x:number,z:number,yaw=0,scale:[number,number,number]=[1,1,1],y=0)=>{const n=(counts.get(sourceId)??0)+1;counts.set(sourceId,n);result.push({id:`environment-${sourceId.replace(':','-')}-${n}`,sourceId,position:[x,y,z],rotation:[0,yaw,0],scale});};
  const walkable=(x:number,z:number,r=.3)=>x>=-108+r&&x<=108-r&&z>=-72+r&&z<=72-r&&!layout.buildings.some(b=>!b.outdoor&&x>=b.x-b.w/2-r&&x<=b.x+b.w/2+r&&z>=b.z-b.d/2-r&&z<=b.z+b.d/2+r)&&Math.hypot(x,z-21)>2.2+r;
  const entrance=(b:CityBuilding)=>({x:b.x+(b.facing===1?b.w/2+1.15:b.facing===3?-b.w/2-1.15:0),z:b.z+(b.facing===0?b.d/2+1.15:b.facing===2?-b.d/2-1.15:0)});
  const tree=(model:string,x:number,z:number,height:number)=>add(`foliage:${model}`,x,z,(Math.sin(x*37+z*17)*.5+.5)*Math.PI*2,[height,height,height],.18);
  for(const p of layout.plazas){
    if(p.statue)add('prop:plinth',p.x,p.z);
    if(p.kind==='park'||p.kind==='courtyard'){
      for(const side of [-1,1])add('prop:bench',p.x+side*p.w*.31,p.z,side>0?Math.PI/2:-Math.PI/2);
      for(const x of [-p.w*.35,p.w*.35])for(const z of [-p.d*.35,p.d*.35])add('prop:planter',p.x+x,p.z+z,0,[1.4,1.4,1.4]);
    }
  }
  add('prop:seawall',-102,0);
  for(let z=-64;z<69;z+=8){add('prop:rail',-101.6,z,Math.PI/2);if(z%16===0)add('prop:bench',-97.5,z,Math.PI/2);}
  for(let z=-60;z<=60;z+=12)tree('PalmTree_2',-94,z,6.3+(z%3)*.2);
  for(const road of layout.roads)for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let t=7;t<len-4;t+=15)for(const side of [-1,1]){
      const x=a.x+dx*t/len+nx*(road.width/2+1.55)*side,z=a.z+dz*t/len+nz*(road.width/2+1.55)*side;
      if(!walkable(x,z,1)||layout.buildings.some(q=>{const e=entrance(q);return Math.hypot(e.x-x,e.z-z)<2;}))continue;
      if(t%30<15)tree(road.id.includes('corniche')?'PalmTree_1':'NormalTree_3',x,z,road.kind==='arterial'?5.8:4.7);else add('prop:lamp',x,z);
    }
  }
  for(const b of layout.buildings){
    const fx=Math.sin(b.facing*Math.PI/2),fz=Math.cos(b.facing*Math.PI/2),rx=fz,rz=-fx,front=b.facing%2?b.d:b.w,depth=b.facing%2?b.w:b.d;
    for(const side of [-1,1]){const x=b.x+rx*front*.34*side+fx*(depth/2+.5),z=b.z+rz*front*.34*side+fz*(depth/2+.5);if(walkable(x,z))tree('Bush_Flowers',x,z,.6);}
    if(b.home)for(let n=0;n<5;n++){const x=b.x+rx*(n-2)*front*.17-fx*(depth/2+.8),z=b.z+rz*(n-2)*front*.17-fz*(depth/2+.8);if(walkable(x,z,.35))tree(n%3?'Bush':'Plant_1',x,z,n%3?1:1.3);}
  }
  for(const p of layout.plazas.filter(p=>p.kind==='park'||p.kind==='courtyard'))for(const side of [-1,1]){tree('NormalTree_5',p.x+side*p.w*.3,p.z-p.d*.28,5.5);for(let i=0;i<8;i++){const a=i*Math.PI/4;tree('Bush_Flowers',p.x+Math.cos(a)*p.w*.35,p.z+Math.sin(a)*p.d*.35,.7);}}
  for(const z of [-50,-17,54]){
    for(const x of [-32,0,32,64,96])if(walkable(x+4,z+6))add('prop:pole',x+4,z+6);
    for(const x of [-32,0,32,64])for(const offset of [-.7,.7])add('prop:cable',x+4+offset,z+6);
  }
  add('prop:bus-stop',-38,-51);add('prop:bus-stop',69,58,Math.PI);
  for(const [x,z]of[[-67,12.75],[17.5,-53.5],[70,13.2]]){add('prop:street-art',x,z);add('prop:bin',x+3,z);}
  for(const [x,z,yaw]of[[-33,-17,0],[33,-17,0],[-33,21,0],[33,21,0],[-61,54,Math.PI/2],[65,-50,Math.PI/2]])add('prop:crossing',x,z,yaw);
  for(const [x,z]of[[-20,-17],[20,21],[-61,54],[65,-50]])add('prop:manhole',x,z);
  return result;
}
