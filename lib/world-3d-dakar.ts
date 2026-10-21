import * as THREE from 'three';
import { CITY_W,CITY_H,DISTRICTS,RESIDENTIAL_LOTS,SUBURBS,districtAt,type Place,type CityMap,isRoad,isWater } from './isometric-world';
import { addWorldAssets } from './world-3d-assets';
import { fitBuildingToLot } from './world-3d-building-fit';

const stone=0xe5d5b5, timber=0x72513b, metal=0x354e4d;
export function cityBox(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,color:THREE.ColorRepresentation){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.88}));
 mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.cityStaticBox=true;parent.add(mesh);return mesh;
}
export function citySign(parent:THREE.Object3D,text:string,w:number,x:number,y:number,z:number,bg='#254f50',height=.55){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
 const ctx=canvas.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,1024,160);ctx.strokeStyle='#e9d6ad';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,136);
 ctx.fillStyle='#fff0cf';ctx.font='600 66px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,85,970);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,height),new THREE.MeshStandardMaterial({map:texture,roughness:.85,side:THREE.DoubleSide}));mesh.position.set(x,y,z);parent.add(mesh);
}
function column(g:THREE.Object3D,x:number,z:number,h:number,r=.13){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.13,h,10),new THREE.MeshStandardMaterial({color:stone}));mesh.position.set(x,h/2,z);mesh.castShadow=true;g.add(mesh);}
function streetArt(g:THREE.Object3D,w:number,x:number,y:number,z:number,title:string){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=512;const c=canvas.getContext('2d')!;
 c.fillStyle='#d8b57e';c.fillRect(0,0,768,512);
 for(let i=0;i<12;i++){c.fillStyle=['#b5513c','#2d777c','#d5a63c','#e9d3a9'][i%4];c.beginPath();c.moveTo(i*80-100,512);c.lineTo(i*80+80,0);c.lineTo(i*80+150,0);c.lineTo(i*80-30,512);c.fill();}
 c.fillStyle='#203d43';c.fillRect(45,160,678,190);c.fillStyle='#f3deb3';c.textAlign='center';c.font='bold 76px Arial';c.fillText(title,384,244,630);c.font='30px Arial';c.fillText('DAKAR • 221',384,306);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,w*2/3),new THREE.MeshStandardMaterial({map:texture,roughness:1}));panel.rotation.y=Math.PI/2;panel.position.set(x,y,z);g.add(panel);
}
const palettes:Record<string,[number,number,number]>={
 'centre-ville':[0xe1c49e,0x387a75,0x9f5d45],sandaga:[0xd6ab79,0xa54e39,0x347a7c],plateau:[0xe6dfc9,0x365d65,0xc5ad74],almadies:[0xf1e6cc,0x599e9d,0xaa7654],yoff:[0xd7c2a2,0x388fa0,0xc16a45],'grand-theatre':[0xe0bc9d,0x8e4e63,0x3c8786]};
/** Architecture uses 3.2m storeys and 2.35m doors, independent of legacy sprite heights. */
export function usesBuildingPack(p:Place){return !p.outdoor&&p.architecture!=='civic'&&p.architecture!=='arena';}
export function addDakarBuilding(scene:THREE.Scene,p:Place,forceProcedural=false){
 if(usesBuildingPack(p)&&!forceProcedural)return;
 const g=new THREE.Group();g.name='building:'+p.id;g.position.set(p.x+p.w/2-CITY_W/2,0,p.y+p.d/2-CITY_H/2);scene.add(g);
 const hood=districtAt(p).id,[wall,accent,trim]=palettes[hood],w=p.w-.6,d=p.d-.6;
 if(p.outdoor){
  for(const x of [-w*.3,w*.3])column(g,x,0,2.8,.09);
  cityBox(g,w*.8,.15,1.5,0,2.8,0,timber);citySign(g,p.name,Math.min(w,4),0,2.45,.12);
  for(let i=0;i<5;i++)cityBox(g,.12,.1,1.7,-w*.35+i*w*.175,2.94,0,timber);
  fitBuildingToLot(g,p.w,p.d);return;
 }
 const civic=p.architecture==='civic',glass=p.architecture==='glass',market=p.architecture==='market',coastal=hood==='almadies',performance=p.id==='grand-theatre';
 const floors=glass?Math.max(3,Math.round((p.h??100)/40)):performance?3:civic?2:market?1:Math.max(1,Math.min(3,Math.round((p.h??75)/45)));
 const h=floors*3.2,front=d/2-.65,back=-d/2;
 cityBox(g,w,.18,d,0,.04,0,0xa99a7f);
 cityBox(g,w,h,d-1.3,0,h/2,-.65,wall);
 cityBox(g,w+.15,.2,d-1.1,0,h+.1,-.65,stone);
 for(const x of [-w/2,w/2])cityBox(g,.14,.65,d-1.2,x,h+.45,-.65,wall);
 for(const z of [back,front])cityBox(g,w,.65,.14,0,h+.45,z,wall);
 // Shadowed ground-floor threshold and visible human-scale entrance.
 cityBox(g,1.5,2.35,.09,0,1.175,front+.06,0x254342);
 cityBox(g,.06,2.2,.04,0,1.15,front+.12,0xc2aa78);
 cityBox(g,.07,.28,.08,.5,1.12,front+.17,0xe5c76d);
 const bays=Math.max(2,Math.floor(w/2.5));
 for(let floor=0;floor<floors;floor++)for(let i=0;i<bays;i++){
  const x=-w/2+(i+.5)*w/bays;if(floor===0&&Math.abs(x)<1.6)continue;
  const y=floor*3.2+1.6;
  cityBox(g,1.35,1.6,.12,x,y,front+.07,stone);
  cityBox(g,1.1,1.35,.08,x,y,front+.15,glass?0x7da5a9:0x41666a);
  cityBox(g,.05,1.4,.06,x,y,front+.21,trim);
  if(!glass){for(const side of [-1,1]){cityBox(g,.22,1.55,.11,x+side*.78,y,front+.16,accent);for(let slat=0;slat<5;slat++)cityBox(g,.2,.045,.05,x+side*.78,y-.55+slat*.27,front+.23,trim);}}
  if(floor>0&&!glass){cityBox(g,1.9,.13,.75,x,y-.95,front+.35,stone);cityBox(g,1.9,.06,.06,x,y-.25,front+.7,metal);for(let bar=0;bar<6;bar++)cityBox(g,.035,.65,.035,x-.85+bar*.34,y-.6,front+.7,metal);}
 }
 // Side elevations matter when the orbit camera turns around a block.
 for(const side of [-1,1])for(let f=0;f<floors;f++)for(let j=0;j<Math.floor((d-1.5)/2.6);j++){
  const z=back+1.4+j*2.6;cityBox(g,.08,1.45,1.15,side*(w/2+.04),f*3.2+1.6,z,0x51777b);
  cityBox(g,.16,.12,1.4,side*(w/2+.08),f*3.2+.82,z,stone);
 }
 if(market){
  for(let i=0;i<Math.floor(w/.6);i++)cityBox(g,.59,.12,1.25,-w/2+.3+i*.6,2.65,front+.53,i%2?stone:accent);
  for(const side of [-1,1]){column(g,side*(w/2-.3),front+1,2.6,.07);cityBox(g,w*.27,.85,.65,side*w*.31,.425,front+.5,timber);for(let i=0;i<5;i++)cityBox(g,.24,.16,.35,side*w*.31-.55+i*.27,.94,front+.5,[0xd6ad4c,0x8caa53,0xa34f3e][i%3]);}
 }else if(civic){
  for(let i=0;i<Math.max(4,bays);i++)column(g,-w*.43+i*w*.86/(Math.max(4,bays)-1),front+.7,performance?5.6:3,.16);
  cityBox(g,w,.25,1.5,0,performance?5.7:3.1,front+.5,stone);
 }else{
  cityBox(g,w*.84,.13,1.2,0,2.7,front+.45,coastal?timber:accent);
  if(coastal)for(let i=0;i<8;i++)cityBox(g,.1,.13,1.5,-w*.4+i*w*.8/7,2.9,front+.45,timber);
 }
 citySign(g,p.name,Math.min(w*.75,6),0,market?3.05:2.9,front+1.04,hood==='grand-theatre'?'#713d53':hood==='sandaga'?'#8b4836':'#29565a');
 // Roof life: stair enclosure, water tank and solar hot-water/utility details.
 cityBox(g,1.6,1.5,1.5,-w*.27,h+.85,back+1.2,wall);
 const tank=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.05,12),new THREE.MeshStandardMaterial({color:0x3f5050,roughness:.8}));tank.position.set(w*.28,h+.72,back+1.2);tank.castShadow=true;g.add(tank);
 if(glass){for(let i=0;i<bays+1;i++)cityBox(g,.14,h-.4,.25,-w/2+i*w/bays,h/2,front+.25,stone);}
 if(performance){for(let i=0;i<9;i++)cityBox(g,.2,3.3,.4,-w*.42+i*w*.105,h-1.7,front+.35,i%2?trim:accent);citySign(g,'MBALAX · SABAR · HIP-HOP',6,0,4.4,front+.4,'#713d53');}
 if(['recording-studio','dance-school','art-gallery','record-shop','arcade','skate-park'].includes(p.id))streetArt(g,Math.min(4,d*.6),w/2+.09,1.8,-.6,p.id==='dance-school'?'SABAR':p.id==='recording-studio'?'MBALAX':p.id==='art-gallery'?'ART À DAKAR':p.id==='record-shop'?'HIP-HOP':'DAKAR 221');
 fitBuildingToLot(g,p.w,p.d);
}

export function addDakarHomes(scene:THREE.Scene){
 const homes=DISTRICTS.map((d,i)=>({name:['House','House2','Flat','House4','House3','Flat2'][i],x:d.home.x+d.home.w/2-CITY_W/2,z:d.home.y+d.home.d/2-CITY_H/2,height:d.id==='plateau'||d.id==='grand-theatre'?12:7.2,maxWidth:d.home.w-.8,maxDepth:d.home.d-.8}));
 const infill=RESIDENTIAL_LOTS.map(p=>{
  const shape=p.suburb?['House','House2','House3','House4','House5'][p.variant%5]:p.hood==='plateau'?'Flat':['House','House2','House3'][p.variant%3];
  const atlas=p.variant%4+1;
  return {name:shape+(atlas===1?'':'__HouseTexture'+atlas),x:p.x+p.w/2-CITY_W/2,z:p.y+p.d/2-CITY_H/2,height:!p.suburb&&p.hood==='plateau'?10:7.2,maxWidth:p.w-.8,maxDepth:p.d-.8};
 });
 return addWorldAssets(scene,'/models/houses/buildings.glb',[...homes,...infill]);
}

export function commercialAssetPlacements(){
 return DISTRICTS.flatMap(d=>d.places.filter(usesBuildingPack).map((p,index)=>{
  const models=p.architecture==='glass'?['4Story_Center','4Story_Wide_2Doors']:p.architecture==='market'?['1Story','2Story_Sidehouse']:['2Story_Balcony','2Story_Columns','2Story_Stairs','3Story_Small'];
  const model=models[index%models.length];
  const colors=d.id==='sandaga'?['Yellow','Red','Green','Light2']:d.id==='almadies'?['Light','Blue','Green','Light2']:d.id==='plateau'?['DarkBlue','Light','Green','Yellow']:d.id==='grand-theatre'?['DarkPurple','Red','Blue','Yellow']:['Blue','Green','Yellow','Red'];
  const color=colors[index%colors.length];
  return {name:model+'__Texture_'+color,x:p.x+p.w/2-CITY_W/2,z:p.y+p.d/2-CITY_H/2,height:Number(model[0])*3.2+.6,maxWidth:p.w-.8,maxDepth:p.d-.8,front:p.y+p.d-.35-CITY_H/2,
   decorate:(object:THREE.Object3D,scale:number,bounds:THREE.Box3)=>{
    citySign(object,p.name,Math.min(5,p.w*.7)/scale,0,2.65/scale,bounds.max.z+.04/scale,d.id==='sandaga'?'#86452f':'#2b5357',.48/scale);
   }};
 }));
}

export function addDakarCommercial(scene:THREE.Scene){
 // The shared map reserves each business plot. Visible courtyard boundaries
 // explain that footprint even when the imported facade is narrower than it.
 for(const district of DISTRICTS)for(const p of district.places.filter(usesBuildingPack)){
  const x=p.x+p.w/2-CITY_W/2,z=p.y+p.d/2-CITY_H/2;
  cityBox(scene,p.w-.12,.06,p.d-.12,x,-.035,z,0xcec0a5);
  const color=new THREE.Color(p.color).lerp(new THREE.Color(0xe2d4b7),.6);
  for(const side of [-1,1])cityBox(scene,.15,.65,p.d-.2,x+side*(p.w/2-.13),.325,z,color);
  cityBox(scene,p.w-.2,.65,.15,x,.325,z-p.d/2+.13,color);
 }
 const assets=addWorldAssets(scene,'/models/buildings/buildings.glb',commercialAssetPlacements());
 void assets.ready.then(()=>{if(assets.group.parent&&assets.group.userData.status==='error')for(const d of DISTRICTS)for(const p of d.places.filter(usesBuildingPack))addDakarBuilding(scene,p,true);});
 return assets;
}

export function addDakarStreets(scene:THREE.Scene,map:CityMap){
 const tiles=[];
 for(let y=0;y<CITY_H;y++)for(let x=0;x<CITY_W;x++)if(isRoad(map,x,y))tiles.push({x,y});
 const asphalt=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.04,1),new THREE.MeshStandardMaterial({color:0x535b5c,roughness:.96}),tiles.length);
 const transform=new THREE.Object3D();tiles.forEach((p,i)=>{transform.position.set(p.x+.5-CITY_W/2,-.025,p.y+.5-CITY_H/2);transform.updateMatrix();asphalt.setMatrixAt(i,transform.matrix);});asphalt.receiveShadow=true;asphalt.instanceMatrix.needsUpdate=true;scene.add(asphalt);
 // Road paint is raised clear of asphalt; intersections and water stay unpainted.
 for(const d of DISTRICTS)for(const r of d.roads){const vertical=r.d>r.w;const length=vertical?r.d:r.w;for(let n=2;n<length-2;n+=5){const x=vertical?r.x+r.w/2:r.x+n,z=vertical?r.y+n:r.y+r.d/2;if(isWater(Math.floor(x),Math.floor(z)))continue;if(!isRoad(map,Math.floor(x),Math.floor(z)))continue;cityBox(scene,vertical?.09:1.5,.012,vertical?1.5:.09,x-CITY_W/2,.012,z-CITY_H/2,0xd6ca9d);}}
 // Neighborhood gateways use existing solid landmark footprints, never a walking tile.
 for(const d of DISTRICTS){const p=d.places.find(p=>!p.outdoor)!;citySign(scene,d.name.toUpperCase(),Math.min(6,p.w*.75),p.x+p.w/2-CITY_W/2,4.1,p.y-.1-CITY_H/2,'#324d51',.7);}
 addDakarSuburbDetails(scene);
}

export function addDakarSuburbDetails(scene:THREE.Scene){
 for(const suburb of SUBURBS){
  const x=suburb.park.x+suburb.park.w/2-CITY_W/2,z=suburb.park.y-CITY_H/2;
  cityBox(scene,.1,2.7,.1,x-2,1.35,z,metal);cityBox(scene,.1,2.7,.1,x+2,1.35,z,metal);
  citySign(scene,suburb.name,4.5,x,2.35,z+.1,'#386950',.65);
  for(const side of [-1,1]){cityBox(scene,1.8,.1,.5,x+side*4,.46,z+3,timber);cityBox(scene,1.8,.45,.1,x+side*4,.7,z+2.8,timber);}
 }
 for(const lot of RESIDENTIAL_LOTS.filter(p=>p.suburb)){
  const x=lot.x+lot.w/2-CITY_W/2,z=lot.y+lot.d/2-CITY_H/2;
  cityBox(scene,lot.w-.2,.015,lot.d-.2,x,-.033,z,lot.variant%2?0x98ad7e:0x8ba577);
  cityBox(scene,1.2,.018,2,x,-.015,z+lot.d/2-1.1,0xd9c6a4);
  for(const side of [-1,1]){
   cityBox(scene,.09,.08,lot.d-.3,x+side*(lot.w/2-.15),.35,z,0xd5c6a9);
   for(let i=0;i<lot.d;i++)cityBox(scene,.09,.65,.09,x+side*(lot.w/2-.15),.325,z-lot.d/2+.3+i,0xe4d7bc);
  }
 }
}

export function addDakarCoast(scene:THREE.Scene){
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(CITY_W+500,CITY_H+500),new THREE.MeshStandardMaterial({color:0x408b9c,roughness:.55,metalness:.1}));sea.rotation.x=-Math.PI/2;sea.position.y=-.09;sea.receiveShadow=true;scene.add(sea);
 const rockGeometry=new THREE.IcosahedronGeometry(1,1),rockMaterial=new THREE.MeshStandardMaterial({color:0x666c62,roughness:1});
 for(let y=3;y<CITY_H-3;y+=4)for(let x=0;x<CITY_W;x++){
  if(!isWater(x,y)||isWater(x+1,y)&&isWater(x-1,y)&&isWater(x,y+1)&&isWater(x,y-1))continue;
  const rock=new THREE.Mesh(rockGeometry,rockMaterial);rock.scale.set(.5+(y%3)*.2,.3,.8);rock.position.set(x+.4-CITY_W/2,-.05,y+.4-CITY_H/2);rock.rotation.y=y;rock.castShadow=true;scene.add(rock);
 }
}

export function addPirogue(parent:THREE.Object3D,length:number,color:THREE.ColorRepresentation){
 const hull=new THREE.Mesh(new THREE.SphereGeometry(1,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.83}));hull.scale.set(.68,.6,length/2);hull.position.y=.6;hull.castShadow=true;parent.add(hull);
 for(let z=-length*.3;z<=length*.3;z+=.8)cityBox(parent,1.1,.09,.18,0,.5,z,0xd9b477);
 for(const side of [-1,1]){cityBox(parent,.06,.08,length*.7,side*.61,.61,0,0xe9bd50);cityBox(parent,.07,.07,length*.63,side*.57,.42,0,0xf4e1b3);}
 cityBox(parent,.1,.08,length*.7,.3,.73,0,timber);
}
