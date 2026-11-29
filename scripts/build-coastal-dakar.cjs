const fs=require('node:fs'),path=require('node:path');
const load=require('./load-ts.cjs');
const {CITY_BASE_BUILDINGS}=load('lib/dakar-city-layout.ts');
const {parseEditorDocument,polygonBounds,containsEditorArea,smoothEditorRoad}=load('lib/dakar-editor-data.ts');
const project=path.resolve(__dirname,'..'),out=path.join(project,'artifacts/coastal-dakar');
const geo=(lat,lon)=>({x:Math.round((lon+17.48)*8000*100)/100,z:Math.round((14.71-lat)*8000*100)/100});
const geographicCoast=[[14.650,-17.430],[14.654,-17.439],[14.661,-17.443],[14.670,-17.448],[14.678,-17.459],[14.684,-17.468],[14.688,-17.478],[14.695,-17.480],[14.704,-17.487],[14.710,-17.492],[14.717,-17.499],[14.723,-17.505],[14.729,-17.507],[14.735,-17.520],[14.740,-17.535],[14.744,-17.544],[14.749,-17.539],[14.752,-17.528],[14.753,-17.519],[14.752,-17.512],[14.756,-17.503],[14.761,-17.490],[14.765,-17.480],[14.763,-17.455],[14.746,-17.443],[14.723,-17.438],[14.705,-17.425],[14.680,-17.424],[14.661,-17.426],[14.654,-17.425]];
const specs=[['plateau','Plateau',14.670,-17.437,100,90,44],['fann','Fann / Point E / UCAD',14.696,-17.465,90,80,38],['ouakam','Ouakam',14.725,-17.488,100,85,40],['mamelles','Les Mamelles',14.728,-17.501,52,45,36],['ngor','Ngor',14.748,-17.514,60,24,30],['almadies','Pointe des Almadies',14.744,-17.530,72,30,45]];
const districts=specs.map(([id,name])=>({id,name}));
function distance(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
function nearest(p,points){let best=null,d=Infinity;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),q={x:a.x+t*dx,z:a.z+t*dz},v=Math.hypot(q.x-p.x,q.z-p.z);if(v<d){d=v;best=q;}}return best;}
function build(){
 let seed=74621;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const points=geographicCoast.map(p=>geo(...p));
 const land={id:'coastal-peninsula',name:'Cap-Vert coastal peninsula',kind:'blank',points,...polygonBounds(points),districtId:'plateau',surfaces:{ground:{color:'#d9c69d',textureUrl:'/materials/dakar-neighborhoods/sand-color.jpg',metres:5}}};
 const islandPoints=[[14.7549,-17.5177],[14.7568,-17.517],[14.7580,-17.513],[14.7568,-17.5095],[14.7553,-17.5105]].map(p=>geo(...p));
 const island={id:'ngor-island',name:'Île de Ngor',kind:'blank',points:islandPoints,...polygonBounds(islandPoints),districtId:'ngor',groundRole:'ground'};
 const doc={version:1,cityId:'dakar',environmentVersion:1,designVersion:1,riverVersion:1,frontageVersion:1,gardenCityVersion:1,areas:[land,island],districts,objects:[],roads:[],lots:[],prefabs:[]};
 const road=(id,pts,width,districtId,curve=false)=>{pts=pts.filter((p,i)=>!i||Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z)>.05);if(pts.length<2)return null;doc.roads.push({id,points:curve?smoothEditorRoad(pts):pts,width,sidewalkWidth:2.5,kind:width>=10?'arterial':'local',districtId});return doc.roads.at(-1);};
 const coastal=road('corniche-ouest',[[14.658,-17.434],[14.668,-17.440],[14.678,-17.451],[14.686,-17.465],[14.693,-17.474],[14.703,-17.480],[14.713,-17.488],[14.722,-17.497],[14.731,-17.501],[14.738,-17.517],[14.746,-17.518]].map(p=>geo(...p)),12,'fann',true);
 const almadies=road('route-des-almadies',[geo(14.738,-17.517),geo(14.742,-17.529),geo(14.744,-17.539)],10,'almadies');
 // Explicit endpoint on sampled centreline keeps the branching road connected.
 almadies.points[0]=nearest(almadies.points[0],coastal.points);
 const ngor=road('route-de-ngor',[nearest(geo(14.746,-17.518),coastal.points),geo(14.748,-17.514),geo(14.7495,-17.509)],9,'ngor');
 const districtCenters={};
 for(const [id,name,lat,lon,rx,rz,spacing] of specs){const c=geo(lat,lon);districtCenters[id]=c;const parent=id==='almadies'?almadies:id==='ngor'?ngor:coastal;const junction=nearest(c,parent.points);road(id+'-avenue',[junction,c],9,id);
   const skew=id==='ouakam'?.18:id==='fann'?-.12:id==='almadies'?.08:0;
   const p=(x,z)=>({x:c.x+x+z*skew,z:c.z+z});
   for(let z=-rz;z<=rz;z+=spacing){const a=p(-rx,z),b=p(rx,z);if(containsEditorArea(land,a.x,a.z)&&containsEditorArea(land,b.x,b.z))road(id+'-street-'+Math.round(z),[a,p(0,z),b],id==='plateau'?7:6,id);}
   for(let x=-rx;x<=rx;x+=spacing){const a=p(x,-rz),b=p(x,rz);if(containsEditorArea(land,a.x,a.z)&&containsEditorArea(land,b.x,b.z))road(id+'-lane-'+Math.round(x),[a,p(x,0),b],6,id);}
   road(id+'-spine',[p(0,-rz),c,p(0,rz)],7,id);
 }
 const occupied=[];
 const inside=(x,z,rx,rz)=>[-1,0,1].every(a=>[-1,0,1].every(b=>containsEditorArea(land,x+a*rx,z+b*rz)));
 const roadClear=(x,z,r)=>doc.roads.every(road=>road.points.slice(1).every((b,i)=>distance({x,z},road.points[i],b)>r+road.width/2+road.sidewalkWidth+1));
 const clear=(x,z,rx,rz)=>inside(x,z,rx+2,rz+2)&&roadClear(x,z,Math.hypot(rx,rz))&&!occupied.some(b=>Math.abs(x-b.x)<rx+b.rx+2&&Math.abs(z-b.z)<rz+b.rz+2);
 const object=(id,sourceId,x,z,districtId,scale=[1,1,1],yaw=0,color)=>({id,sourceId,position:[x,0,z],rotation:[0,yaw,0],scale,districtId,...(color?{color}:{})});
 const landmarks=[['mamelles-lighthouse','coastal-lighthouse',14.723806,-17.501833,'mamelles',6,6],['african-renaissance','coastal-renaissance',14.7221,-17.4948,'mamelles',9,9],['ucad-campus','coastal-campus',14.6898,-17.4647,'fann',14,9],['place-independance','coastal-square',14.66967,-17.43201,'plateau',12,12]];
 for(const [id,asset,lat,lon,dist,rx,rz] of landmarks){let p=geo(lat,lon);if(!clear(p.x,p.z,rx,rz)){outer:for(let radius=8;radius<=120;radius+=8)for(let k=0;k<16;k++){const q={x:p.x+Math.cos(k*Math.PI/8)*radius,z:p.z+Math.sin(k*Math.PI/8)*radius};if(clear(q.x,q.z,rx,rz)){p=q;break outer;}}}if(!clear(p.x,p.z,rx,rz))throw Error('No landmark site '+id);doc.objects.push({...object(id,'prop:'+asset,p.x,p.z,dist),landmark:true});occupied.push({...p,rx,rz,id});}
 const palette={plateau:['#ead9b8','#edc083','#f1e2cc','#cfb090'],fann:['#f0ce9e','#d9e4c0','#dfb49e'],ouakam:['#d7a886','#edc978','#d9c0a8'],mamelles:['#f0d7b5','#d2ae8b'],ngor:['#f4dfbc','#e4b27a','#9dc9d0'],almadies:['#f3ead7','#ded7bd','#e7c9a3']};
 const candidates=[];
 for(const r of doc.roads)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);for(let t=8;t<len-6;t+=15)for(const side of [-1,1])for(const offset of [21,38,55])candidates.push({x:a.x+dx*t/len-dz/len*offset*side,z:a.z+dz*t/len+dx/len*offset*side,yaw:Math.atan2(dx,dz)+(side===1?Math.PI/2:-Math.PI/2),districtId:r.districtId});}
 const bases=CITY_BASE_BUILDINGS.filter(b=>!b.outdoor),homes=bases.filter(b=>b.home);let used=0;
 const put=(base,id,preferred)=>{for(let tries=0;tries<2;tries++)for(let n=0;n<candidates.length;n++){const p=candidates[(n+used)%candidates.length];if(tries===0&&preferred&&p.districtId!==preferred)continue;const scale=base.home?.9:1, localW=base.facing%2?base.d:base.w,localD=base.facing%2?base.w:base.d;const yaw=p.yaw,co=Math.abs(Math.cos(yaw)),si=Math.abs(Math.sin(yaw)),rx=(co*localW+si*localD)*scale/2,rz=(si*localW+co*localD)*scale/2;if(!clear(p.x,p.z,rx,rz))continue;const colors=palette[p.districtId],color=colors[Math.floor(random()*colors.length)];doc.objects.push(object(id,base.id,p.x,p.z,p.districtId,[scale,base.home?(.85+random()*.35):1,scale],yaw,color));occupied.push({x:p.x,z:p.z,rx,rz,id});doc.lots.push({id:'lot-'+id,name:base.name+' plot',districtId:p.districtId,points:[{x:p.x-rx-1,z:p.z-rz-1},{x:p.x+rx+1,z:p.z-rz-1},{x:p.x+rx+1,z:p.z+rz+.7},{x:p.x-rx-.7,z:p.z+rz+1}]});used=(n+used+1)%candidates.length;return true;}return false;};
 for(const b of CITY_BASE_BUILDINGS){const preferred=/beach|surf|fishing|boat/.test(b.id)?'ngor':/pointe|club|ocean/.test(b.id)?'almadies':/university|book|school/.test(b.id)?'fann':/market|fashion|office|bank/.test(b.id)?'plateau':specs[used%6][0];if(!put(b,b.id,preferred))throw Error('No site for original '+b.id);}
 for(let i=0;i<320;i++){const base=(i%5===0?bases:homes)[Math.floor(random()*(i%5===0?bases:homes).length)];if(!put(base,'coastal-building-'+i,specs[i%6][0]))break;}
 for(let i=0;i<130;i++){const p=candidates[Math.floor(random()*candidates.length)];if(clear(p.x,p.z,2,2)){doc.objects.push(object('coastal-tree-'+i,i%3?'prop:fan-palm':'prop:coastal-tree',p.x,p.z,p.districtId,[.85,.85,.85]));occupied.push({...p,rx:2,rz:2,id:'tree-'+i});}}
 for(const r of doc.roads.filter(r=>r.id==='corniche-ouest'||r.id==='route-des-almadies'))for(let i=0;i<r.points.length;i+=4){const p=r.points[i],x=p.x+9,z=p.z+9;if(clear(x,z,.5,.5))doc.objects.push(object(r.id+'-lamp-'+i,'prop:lamp',x,z,r.districtId));}
 // Beach land strips stay flat and editable; island remains separated by real water.
 const beach=(id,name,lat,lon,rx,rz,dist)=>{const p=geo(lat,lon),pts=[{x:p.x-rx,z:p.z-rz},{x:p.x+rx,z:p.z-rz},{x:p.x+rx,z:p.z+rz},{x:p.x-rx,z:p.z+rz}];if(pts.every(q=>containsEditorArea(land,q.x,q.z)))doc.areas.push({id,name,kind:'blank',points:pts,...polygonBounds(pts),districtId:dist,surfaces:{ground:{color:'#f3daa0'}}});};
 // The warm peninsula material supplies beaches without coplanar overlays.
 const landing=geo(14.750,-17.514);if(clear(landing.x,landing.z,2,2))doc.objects.push({...object('ngor-ferry-landing','prop:bus-stop',landing.x,landing.z,'ngor'),landmark:true});
 const parsed=parseEditorDocument(doc);
 return {document:parsed,metadata:{projection:'x=(longitude+17.48)*8000; z=(14.71-latitude)*8000. North is -Z. Approx 1:14 real scale.',districtCenters,spawn:coastal.points[0],landmarkSites:landmarks,footprints:occupied,geographicCoast,attribution:'Coastline is a generalized hand-authored blockout, not an OSM coastline extraction.',sources:['https://mapcarta.com/N323150651','https://www.marineregions.org/gazetteer.php?id=29867&p=details','https://www.au-senegal.com/IMG/article_PDF/test-geoloc%2C2811.pdf','https://www.ipefdakar.org/IMG/pdf/Plan_de_Dakar_ecoles.pdf']}};
}
if(require.main===module){fs.mkdirSync(out,{recursive:true});const target=path.join(project,'public/maps/dakar-editor.json'),backup=path.join(out,'original-map.json');if(!fs.existsSync(backup))fs.copyFileSync(target,backup);const result=build();fs.writeFileSync(target,JSON.stringify(result.document,null,2)+'\n');fs.writeFileSync(path.join(out,'geography-and-validation.json'),JSON.stringify(result.metadata,null,2)+'\n');console.log(JSON.stringify({objects:result.document.objects.length,roads:result.document.roads.length,lots:result.document.lots.length,areas:result.document.areas.length,spawn:result.metadata.spawn}));}
module.exports={build,geo,distance};

