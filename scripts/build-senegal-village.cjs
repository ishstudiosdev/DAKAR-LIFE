/* Applies an authored village to the explicitly requested live Partner Dakar land. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const load=require('./load-ts.cjs');
const {parseEditorDocument,containsEditorArea,polygonBounds}=load('lib/dakar-editor-data.ts');
const LAND='land-mw2h1k4b-dqez',PREFIX='village-',DISTRICT='village-coast';
function buildVillage(input){
 const doc=parseEditorDocument(input);assert.equal(doc.cityId,'partner');
 const land=doc.areas.find(a=>a.id===LAND);assert.ok(land?.points,'The user-drawn coastal land must exist.');
 assert.ok(!doc.objects.some(o=>o.id.startsWith(PREFIX)),'Village already exists; do not overwrite edits.');
 const boundary=[{x:-111,z:-110.5},{x:-116,z:-295},{x:89.5,z:-261},{x:108,z:-110.5}];
 assert.deepEqual(land.points,boundary,'Boundary changed; revise the layout before applying it.');
 doc.districts??=[];doc.districts.push({id:DISTRICT,name:'Village des pêcheurs'});
 land.name='Village des pêcheurs · coastal village';land.districtId=DISTRICT;
 land.surfaces={ground:{color:'#dfc59a',textureUrl:'/materials/dakar-neighborhoods/sand-color.jpg',metres:6}};
 const added=[];
 function object(key,kind,x,z,yaw=0,scale=1,y=0){const o={id:PREFIX+key,sourceId:'village:'+kind,position:[x,y,z],rotation:[0,yaw,0],scale:Array.isArray(scale)?scale:[scale,scale,scale],districtId:DISTRICT};doc.objects.push(o);added.push(o);return o;}
 function area(key,name,points,color,texture){doc.areas.push({id:PREFIX+key,name,points,...polygonBounds(points),kind:'blank',districtId:DISTRICT,groundRole:color==='#b4bb85'?'grass':'ground',surfaces:{ground:{color,...(texture?{textureUrl:texture,metres:7}:{})},grass:{color,...(texture?{textureUrl:texture,metres:7}:{})}}});}
 function road(key,points,width=3.4){doc.roads.push({id:PREFIX+key,points:points.map(([x,z])=>({x,z})),kind:'local',surface:'dirt',width,districtId:DISTRICT});}
 road('main-lane',[[0,-82],[0,-112],[-8,-130],[-10,-157],[-13,-176],[-10,-204],[-12,-236],[-17,-267]],5.5);
 road('market-to-beach',[[-104,-162],[-63,-164],[-30,-162],[-10,-157],[18,-153],[53,-151],[87,-148]],4.8);
 road('courtyard-lane',[[-104,-203],[-62,-204],[-27,-204],[-10,-204],[10,-204],[48,-205],[86,-207]],3.6);
 road('farm-lane',[[-102,-240],[-66,-242],[-29,-242],[-12,-236],[14,-239],[60,-239]],3.5);
 road('west-lane',[[-104,-124],[-104,-162],[-104,-203],[-102,-240],[-99,-274]],3);
 road('coastal-path',[[72,-120],[73,-150],[73,-178],[71,-207],[69,-235],[66,-253]],3);
 road('north-fields',[[-99,-274],[-68,-274],[-68,-247]],3);
 // Eight small compounds, open courtyard entries facing the public lanes.
 const compounds=[[-82,-139],[-45,-139],[-81,-185],[-44,-185],[-80,-222],[-43,-222],[26,-129],[30,-222]];
 const offsets=[[-10,-10],[0,-11],[10,-10],[-10,0],[10,0],[-10,10],[10,10]];
 let homes=0;
 compounds.forEach(([cx,cz],i)=>{
  object('compound-'+i,'fence',cx,cz);object('courtyard-'+i,'courtyard',cx,cz);
  offsets.forEach(([dx,dz],j)=>{const kind=(i+j)%5===0?'home-tin':['hut-sand','hut-clay','hut-lime'][(i+j)%3];object('home-'+String(++homes).padStart(2,'0'),kind,cx+dx,cz+dz,Math.atan2(-dx,-dz),.87+((i*3+j)%4)*.04);});
  object('shade-'+i,'acacia',cx+3,cz-2,0,.7);
 });
 // Smaller fisher households beside the beach access.
 [[52,-128],[61,-137],[53,-163],[60,-171],[56,-211],[57,-224],[10,-182],[10,-194]].forEach(([x,z],i)=>object('home-'+String(++homes).padStart(2,'0'),i%3?'hut-sand':'home-tin',x,z,-Math.PI/2,.88));
 [[0,-145],[10,-142],[22,-141],[34,-143],[0,-168],[12,-167]].forEach(([x,z],i)=>object('shop-'+i,i%3===0?'produce-stall':'shop',x,z,i<4?0:Math.PI,.92));
 object('market-well','well',-25,-153);object('north-well','well',-26,-234);
 object('football-main','pitch',42,-182,0,1);object('football-north','pitch',-85,-260,0,.65);
 object('garden-west','farm',-52,-261,0,[1.12,1,1]);object('garden-north','farm',-24,-273,0,[.7,1,.4]);object('garden-east','farm',6,-250,0,[.8,1,.6]);
 area('pasture','Grazing common',[{x:21,z:-259},{x:61,z:-250},{x:66,z:-234},{x:22,z:-235}],'#b4bb85','/materials/dakar-neighborhoods/garden-lawn-color.jpg');
 area('west-scrub','Grassland beside the farms',[{x:-110,z:-286},{x:-72,z:-281},{x:-73,z:-277},{x:-108,z:-276}],'#b4bb85','/materials/dakar-neighborhoods/garden-lawn-color.jpg');
 [[29,-248],[35,-243],[44,-249],[53,-240],[59,-246],[25,-240],[-100,-282],[-83,-280],[16,-244],[65,-230]].forEach(([x,z],i)=>object('cattle-'+i,i===2||i===7?'bull':'cow',x,z,i*1.8,i%3===0?1.1:1));
 for(let i=0;i<13;i++)object('grass-'+i,'grass',27+(i%5)*7,-255+Math.floor(i/5)*7,0,.7);
 const edge=z=>89.5+(z+261)*18.5/150.5;
 const zs=[-254,-235,-211,-185,-160,-135,-116];
 area('beach','Fishing beach · eastern shore',[...zs.map(z=>({x:edge(z)-12-(z===-185?3:0),z})),...zs.slice().reverse().map(z=>({x:edge(z),z}))],'#f0d9ac','/materials/dakar-neighborhoods/sand-color.jpg');
 for(let i=0;i<9;i++){const z=-245+i*15;object('surf-'+i,'surf',edge(z)+.65,z,.122);}
 [[-238,10],[-217,18],[-193,12],[-169,28],[-144,16],[-122,32]].forEach(([z,d],i)=>object('fishing-boat-'+i,i%2?'pirogue-red':'pirogue-blue',edge(z)+d,z,Math.PI*.28+i*.32,1,-.44));
 [-229,-199,-156,-133].forEach((z,i)=>{object('beached-boat-'+i,i%2?'pirogue-blue':'pirogue-red',edge(z)-6,z,Math.PI/2+.18*i,1,.08);object('fish-rack-'+i,'fish-rack',edge(z)-15,z+3,.1);});
 [[-7,-134],[-11,-173],[-9,-209],[-60,-164],[40,-151],[-61,-204],[-69,-242],[72,-181]].forEach(([x,z],i)=>object('mud-'+i,'mud',x,z,i===3||i===4||i===5||i===6?Math.PI/2:0,1,.11));
 [[-106,-116],[-103,-231],[-60,-120],[-61,-181],[-60,-219],[-25,-125],[50,-244],[64,-253],[65,-193],[80,-120],[68,-161],[8,-228],[18,-173]].forEach(([x,z],i)=>object('tree-'+i,'acacia',x,z,i*.7,.75+(i%3)*.12));
 for(const o of added){if(!o.id.includes('fishing-boat')&&!o.id.includes('surf-'))assert.ok(containsEditorArea(land,o.position[0],o.position[2]),'Outside drawn land: '+o.id);}
 return parseEditorDocument(doc);
}
module.exports={buildVillage,LAND};
if(require.main===module)(async()=>{
 const base='http://127.0.0.1:3000',url=base+'/api/dev/map/sync?city=partner';
 const res=await fetch(url);assert.equal(res.status,200);const {shared}=await res.json();assert.ok(shared);
 const document=buildVillage(shared.document),dir=path.join('.local-data','checkpoints','village-'+Date.now());fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'partner-before.json'),JSON.stringify(shared,null,2));fs.copyFileSync('public/maps/partner-editor.json',path.join(dir,'partner-project-before.json'));
 fs.mkdirSync('output/village',{recursive:true});fs.writeFileSync('output/village/proposed.json',JSON.stringify(document,null,2));
 if(process.argv.includes('--preview')){console.log(JSON.stringify({preview:true,objects:document.objects.length,checkpoint:dir}));return;}
 const put=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({baseRevision:shared.revision,document,selectedId:null,history:[...shared.history,{role:'assistant',content:'Built Village des pêcheurs in the drawn northern polygon: courtyard homes, dirt lanes, modest shops, cattle pasture, market gardens, two football pitches and an eastern fishing beach with painted pirogues. Original town preserved. Local checkpoint: '+dir}]})});
 assert.equal(put.status,200,'Live draft changed; reread before applying. '+await put.text());
 const saved=await fetch(base+'/api/dev/map?city=partner',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(document)});assert.equal(saved.status,200,await saved.text());
 console.log(JSON.stringify({saved:true,objects:document.objects.length,roads:document.roads.length,areas:document.areas.length,checkpoint:dir}));
})().catch(error=>{console.error(error);process.exitCode=1;});
