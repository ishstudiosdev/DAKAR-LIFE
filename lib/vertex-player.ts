import * as T from 'three';
import {loadGLTF} from './gltf-browser-loader';
import {installBraidMotion} from '@/components/vertex-braid-motion';
import {parseVertexAppearance,type VertexTestAppearance} from './vertex-test-appearance';
import type {VertexNpcDesign} from './vertex-npc-design';
export {loadVertexAnimation,loadFatouAnimation} from './vertex-npc-animation';

const DAKAR_DRESS_URLS=[
 '/models/player/dakar-dress-study.glb',
 '/api/vertex-preview?asset=beige-motion-candidate',
];

/** The complete fitted Meshy dress study uses the same Vertex skeleton and clips. */
export async function loadDakarDressTest(){
 let gltf: Awaited<ReturnType<typeof loadGLTF>>|undefined,last:unknown;
 for(const url of DAKAR_DRESS_URLS){
  try{gltf=await loadGLTF(url);break;}catch(error){last=error;}
 }
 if(!gltf)throw last??new Error('Dakar dress study unavailable');
 const model=gltf.scene;
 model.traverse(o=>{
  if(o.name==='StarterAfro')o.visible=false;
  if(o.name==='MeshyCornrows')o.visible=true;
  if(o instanceof T.Mesh){o.frustumCulled=false;o.castShadow=true;}
 });
 return {model,updateHair:installBraidMotion(model)};
}

/** A small repeating cloth print on the fitted garment, never on exposed skin. */
function applyFabricPrint(mesh:T.Mesh, pattern:'diamond'|'stripe'){
 const positions=mesh.geometry.getAttribute('position');if(!positions)return;
 const uv=new Float32Array(positions.count*2);
 for(let i=0;i<positions.count;i++){uv[2*i]=positions.getX(i)*4;uv[2*i+1]=positions.getY(i)*4;}
 mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#b9a58a';ctx.lineWidth=3;
 if(pattern==='diamond'){
  for(const x of [0,64,128])for(const y of [0,64,128]){ctx.beginPath();ctx.moveTo(x,y-20);ctx.lineTo(x+16,y);ctx.lineTo(x,y+20);ctx.lineTo(x-16,y);ctx.closePath();ctx.stroke();}
 }else for(let y=16;y<128;y+=32){ctx.fillStyle='#c0a78c';ctx.fillRect(0,y,128,4);ctx.fillStyle='#e3d6c3';ctx.fillRect(0,y+7,128,2);}
 const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;
 for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(material instanceof T.MeshStandardMaterial){material.map=texture;material.needsUpdate=true;}
}

export async function loadVertexPlayer(appearance:VertexTestAppearance,variant:'player'|'marieme'|'fatou'='player',design?:VertexNpcDesign){
 const options=parseVertexAppearance(JSON.stringify(appearance));
 const gltf=await loadGLTF(variant==='player'?'/api/vertex-preview':'/api/vertex-preview?asset='+(design?'npc-':'')+variant);const model=gltf.scene;model.scale.setScalar(options.height/1.6254);
 model.traverse(o=>{
  if(o.name==='StarterAfro')o.visible=design?design.hair==='puffs'||design.hair==='bun':variant==='marieme'||(variant==='player'&&options.hair==='afro');
  if(o.name==='NpcFullAfro')o.visible=design?.hair==='fullafro';
  if(o.name==='MeshyShortAfroStudy'||o.name==='ShortAfroUnderlay')o.visible=design?.hair==='shortafro';
  if(o.name==='MeshyStraightHairStudy')o.visible=design?.hair==='straight';
  // A wrap can be worn over braids. Afro styles never enable the wrap.
  if(o.name==='MeshyCornrows')o.visible=design?(design.hair==='cornrows'||design.hair==='wrap'):variant==='player'&&options.hair==='cornrows';
  if(o.name==='MariemeBun')o.visible=design?design.hair==='bun':variant==='marieme';
  if(o.name==='FatouHijab')o.visible=design?.hair==='hijab';
  if(o.name.startsWith('Fatou_Headwrap')||o.name.startsWith('Fatou_Wrap'))o.visible=design?design.hair==='wrap':variant==='fatou';
  if(o instanceof T.Mesh){o.frustumCulled=false;o.castShadow=true;for(const [name,i] of Object.entries(o.morphTargetDictionary||{}))if(o.morphTargetInfluences)o.morphTargetInfluences[i]=options.values[name]||0;
   if(o.name==='MariemeSalonTop'&&design?.fabric)applyFabricPrint(o,design.fabric);
   // Fatou's original multicolour fabric uses white as a sentinel to preserve
   // its authored texture. Other clothing colors must still apply independently.
   if(design)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof T.MeshStandardMaterial){
    if(o.name==='FatouHijab')mat.color.set(design.top);
    else if(o.name==='MariemeSalonTop'||(o.name==='FatouMarketTop'&&design.top!=='#ffffff'))mat.color.set(design.top);
    else if(o.name==='MariemeSalonTrousers')mat.color.set(design.bottom);
    else if(o.name==='FatouFittedBelt'&&design.trim!=='#ffffff')mat.color.set(design.trim);
    else if(o.name.startsWith('Fatou_')&&mat.map&&design.top!=='#ffffff')mat.color.set(design.top);
   }
  }
 });
 let gymApplied=false;
 const textures=await Promise.all(['Body','Head'].map(async part=>{let texture:T.Texture;
  if(part==='Body'&&design?.gym){try{const prefix=design.gymVariant==='sleeveless'?'gym-sleeveless-':'gym-';texture=await new T.TextureLoader().loadAsync('/api/vertex-preview?asset='+prefix+(design.gymPalette??'study')+'-Body-'+options.tone);gymApplied=true;}catch{texture=await new T.TextureLoader().loadAsync('/api/vertex-preview?asset=skin-Body-'+options.tone);}}
  else texture=await new T.TextureLoader().loadAsync('/api/vertex-preview?asset=skin-'+part+'-'+options.tone);
  texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;model.traverse(o=>{if(o instanceof T.Mesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof T.MeshStandardMaterial&&mat.name===part){mat.map=texture;mat.needsUpdate=true;}});return texture;}));
 if(gymApplied)model.traverse(o=>{if(o.name==='MariemeSalonTop'||o.name==='MariemeSalonTrousers')o.visible=false;});
 const updateHair=installBraidMotion(model);return {model,updateHair,textures,gymApplied};
}


