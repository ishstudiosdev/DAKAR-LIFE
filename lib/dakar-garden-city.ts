import type {EditorDocument,EditorObject} from './dakar-editor-data';
import {dakarDesignFootprint} from './dakar-district-design';
import {isFrontageBusiness,closestRoadPoint} from './dakar-business-frontages';
import {dakarRiverBlocked} from './dakar-river';
import {neighborhoodObstacles} from './dakar-neighborhood-props';
const tex=(name:string)=>'/materials/dakar-neighborhoods/'+name+'-color.jpg';
const north=['#d9836b','#60aaa4','#e1b85a','#9ab8a3','#dca57f','#819fbd'];
const south=['#318d93','#cf7959','#c6a54b','#6e83a7','#b76f81','#70a597'];
/** One-time, Original Dakar art/layout pass. Source IDs and business identities are retained. */
export function applyDakarGardenCity(input:EditorDocument):EditorDocument{
 if(input.gardenCityVersion===1||input.cityId&&input.cityId!=='dakar'||input.frontageVersion!==1)return input;
 const roads=(input.roads??[]).map(r=>({...r,sidewalkWidth:Math.max(2.7,r.sidewalkWidth??2.2),points:r.points.map(p=>Math.abs(p.x)===100&&p.z>63&&p.z<70?{...p,z:65.15}:{...p})}));
 roads.push({id:'downtown-merchants-lane',width:4,sidewalkWidth:2.7,kind:'local',points:[{x:-103,z:179},{x:-36,z:179}]});
 const businessIds=new Set(input.objects.filter(isFrontageBusiness).map(o=>o.id));
 const northBusinesses=input.objects.filter(o=>businessIds.has(o.id)&&o.position[2]<70);
 const objects:EditorObject[]=input.objects.filter(o=>!o.sourceId.startsWith('foliage:')&&!['prop:tree','prop:bush'].includes(o.sourceId)).map(o=>({...o,position:[...o.position],rotation:[...o.rotation],scale:[...o.scale]}));
 let h=0,b=0;
 for(const o of objects){
  if(o.sourceId.startsWith('home-')){
   const oldZ=o.position[2];o.position[2]=oldZ<-20?-48:oldZ<30?-4:48;
   o.scale[1]=.88+(h%3)*.06;o.color=north[h++%north.length];o.neighborhoodStyle='suburban';
  }else if(businessIds.has(o.id)){o.color=south[b++%south.length];o.neighborhoodStyle='downtown';if(o.position[2]>146)o.scale[1]=Math.min(1.45,o.scale[1]*1.12);}
  if(o.id==='residential-pocket-skate')o.position=[0,0,49];
 }
 for(const [i,old] of northBusinesses.entries()){
  const o=objects.find(o=>o.id===old.id)!;
  const unscaled=dakarDesignFootprint({...o,rotation:[0,0,0],scale:[1,1,1]})!;
  o.scale=[Math.min(o.scale[0],14/unscaled.w),Math.max(1,o.scale[1]),8/unscaled.d];o.position=[[-95,-74,-53][i%3],0,i<3?170:188];o.rotation=[0,i<3?0:Math.PI,0];
  objects.push({id:'garden-villa-'+old.id,sourceId:'home-centre-ville-1',position:[old.position[0],0,16],rotation:[0,0,0],scale:[1,.9+(i%2)*.08,1],color:north[i%north.length],neighborhoodStyle:'suburban'});
 }
 // Arts destinations face their own lane beside the cinema and gallery.
 roads.push({id:'downtown-arts-lane',width:4,sidewalkWidth:2.7,kind:'local',points:[{x:36,z:179},{x:103,z:179}]});
 for(const [id,x,z,yaw] of [['grand-theatre',53,170,0],['dance-school',74,188,Math.PI]] as const){const o=objects.find(o=>o.id===id);if(o){o.position=[x,0,z];o.rotation=[0,yaw,0];}}
 const add=(id:string,sourceId:string,x:number,z:number,sx=1,sz=1,yaw=0,sy=1)=>{const o:EditorObject={id:'garden-city-'+id,sourceId:'prop:'+sourceId,position:[x,0,z],rotation:[0,yaw,0],scale:[sx,sy,sz]};objects.push(o);return o;};
 const segments=roads.flatMap(r=>r.points.slice(1).map((p,i)=>({r,a:r.points[i],b:p})));
 for(const home of objects.filter(o=>o.sourceId.startsWith('home-'))){
  const [x,,z]=home.position;
  const nearest=segments.map(s=>({...s,p:closestRoadPoint({x,z},s.a,s.b)})).sort((a,b)=>Math.hypot(a.p.x-x,a.p.z-z)-Math.hypot(b.p.x-x,b.p.z-z))[0];
  const yaw=Math.atan2(nearest.p.x-x,nearest.p.z-z);home.rotation=[0,yaw,0];
  add(home.id+'-compound','garden-compound',x,z,1,1,yaw);
  const length=Math.max(.4,Math.hypot(nearest.p.x-x,nearest.p.z-z)-nearest.r.width/2-(nearest.r.sidewalkWidth??2.7)-8+.25);
  add(home.id+'-path','garden-path',x+Math.sin(yaw)*(8+length/2),z+Math.cos(yaw)*(8+length/2),1,length,yaw);
 }
 const surfaces=(suburb:boolean)=>({ground:{color:suburb?'#d3ddad':'#cbd7d7',textureUrl:tex(suburb?'garden-lawn':'paving-cool'),metres:suburb?8:5},paving:{color:suburb?'#fff0da':'#d7e0dc',textureUrl:tex(suburb?'terracotta-walk':'paving-cool'),metres:4},asphalt:{color:suburb?'#8c897b':'#526873',textureUrl:tex('asphalt'),metres:6},grass:{color:'#e1eac4',textureUrl:tex('garden-lawn'),metres:6}});
 const areas=(input.areas??[]).filter(a=>a.id!=='teranga-red-roof-district').map(a=>{const suburban=a.maxZ<=72;return{...a,theme:suburban?'residential' as const:'downtown' as const,groundRole:suburban?'grass' as const:a.groundRole,surfaces:surfaces(suburban),name:a.id==='dakar-original'?'Teranga - Garden suburbs':a.name};});
 for(const a of areas){if(a.id==='dakar-civic-garden'){a.name='Place du Plateau - Market and cafes';a.groundRole='ground';a.surfaces.ground={color:'#e3e5d9',textureUrl:tex('plaza-mosaic'),metres:5};}if(a.id==='dakar-arts-green'){a.groundRole='grass';a.name='Les Arts - Palm garden';a.surfaces.ground=a.surfaces.grass;}}
 areas.push({id:'teranga-linear-garden',name:'Teranga - Shaded neighborhood park',minX:-25,maxX:25,minZ:-39,maxZ:-25,kind:'blank',theme:'residential',groundRole:'grass',surfaces:surfaces(true)});
 // Shared river promenade and two generous civic pedestrian spaces.
 for(let x=-99;x<=99;x+=18){add('river-north-walk-'+(x+99),'garden-path',x,67.5,18/2.2,3.4);add('river-south-walk-'+(x+99),'garden-path',x,84.1,18/2.2,3.2);}
 add('plateau-plaza','city-plaza',0,180);
 add('plaza-west-link','garden-path',-25,180,6/2.2,12,Math.PI/2);
 add('plaza-east-link','garden-path',25,180,6/2.2,12,Math.PI/2);
 add('north-park-shade','shade-pergola',0,-32);
 add('north-garden-shade','shade-pergola',0,62);
 add('plateau-shade','shade-pergola',12,180);
 add('plateau-market','market-kiosk',-14,180);
 add('arts-market','market-kiosk',94,187);
 add('arts-shade','shade-pergola',94,169);
 const doc={...input,roads,areas,objects};
 const footprints=objects.filter(o=>!o.hidden).flatMap(o=>{const r=dakarDesignFootprint(o);return r?[r]:[];});
 const obstacles=objects.flatMap(neighborhoodObstacles);
 const clear=(x:number,z:number,radius:number)=>Math.abs(x)+radius<107&&z-radius>-71&&z+radius<215&&!dakarRiverBlocked(doc,x,z,radius)&&footprints.every(r=>Math.abs(x-r.x)>r.w/2+radius||Math.abs(z-r.z)>r.d/2+radius)&&obstacles.every(r=>x+radius<r.x||x-radius>r.x+r.w||z+radius<r.z||z-radius>r.z+r.d)&&segments.every(s=>{const p=closestRoadPoint({x,z},s.a,s.b);return Math.hypot(x-p.x,z-p.z)>s.r.width/2+(s.r.sidewalkWidth??2.7)+radius;});
 let n=0;
 for(const z of [-59,-32,8,56,65])for(const x of [-102,-75,-48,-22,0,22,48,75,102])if(clear(x,z,2.3))add('shade-tree-'+n++,'coastal-tree',x,z,.95,.95,0,.95);
 for(const z of [89,122,173,187,207])for(const x of [-103,-84,-63,-25,25,63,84,103])if(clear(x,z,2.1))add('palm-'+n++,'fan-palm',x,z,.85,.85,0,.95);
 for(const [x,z] of [[-20,-32],[20,-32],[-20,44],[20,44],[-20,62],[20,62],[-22,180],[22,180],[85,180],[102,180]])if(clear(x,z,1.8))add('park-tree-'+n++,'coastal-tree',x,z,.9,.9,0,1.05);
 for(const [x,z] of [[-10,-32],[10,-32],[-10,60],[10,60],[-8,174],[8,174],[-8,186],[8,186],[-72,83.6],[-4,83.6],[66,83.6]])if(clear(x,z,1.4))add('flowers-'+n++,'flower-planter',x,z);
 return {...doc,gardenCityVersion:1};
}
