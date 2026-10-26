import * as THREE from 'three';
import { attachModularTop, type ModularTopData } from './modular-top';
import { prepareFacialCustomization } from './facial-customization';
import { prepareMariemeHair } from './marieme-character';
import type { NpcProfile } from './npc-catalog';

type Panel=ModularTopData['panels'][number] & {slot?:'cloth'|'base'|'trim'};
let wardrobe:Promise<{variants:Record<string,Panel[]>}>|undefined;
let wraps:Promise<{panels:Panel[]}>|undefined;
const loadWardrobe=()=>wardrobe??=fetch('/avatars/customization/npc-wardrobe.json?v=1').then(async r=>{
  if(!r.ok)throw new Error('NPC wardrobe unavailable');return r.json() as Promise<{variants:Record<string,Panel[]>}>;
}).catch(error=>{wardrobe=undefined;throw error;});
const loadWrap=()=>wraps??=fetch('/avatars/customization/fatou-outfit.json?v=1').then(async r=>{
  if(!r.ok)throw new Error('NPC headwrap unavailable');return r.json() as Promise<{panels:Panel[]}>;
}).catch(error=>{wraps=undefined;throw error;});

export async function prepareNpcWardrobe(model:THREE.Group,profile:NpcProfile):Promise<void> {
  if(profile.gender!=='female')throw new Error('A separate male mesh is required');
  const [data,headwrap]=await Promise.all([loadWardrobe(),profile.hair==='wrap'?loadWrap():Promise.resolve(null)]);
  const panels=[...(data.variants[profile.wardrobe]??data.variants.tailor)];
  if(headwrap)panels.push(...headwrap.panels.filter(p=>p.name?.startsWith('Fatou_Headwrap')||p.name?.startsWith('Fatou_Wrap')).map(p=>({...p,slot:'cloth' as const})));
  const body=model.getObjectByName('Ch03');
  if(!(body instanceof THREE.SkinnedMesh)||!body.parent)throw new Error('NPC clothing rig unavailable');
  const before=new Set(body.parent.children);
  attachModularTop(body,{id:'npc-workwear',panels,coveredPolygons:[],expectedCoveredTriangles:0});
  body.parent.children.filter(part=>!before.has(part)).forEach((part,index)=>{
    part.name=panels[index].name??`NPC_Garment_${index}`;
    delete part.userData.modularTop;
    part.userData.npcColorSlot=panels[index].slot??'cloth';part.visible=true;
  });
  if(profile.hair==='bun')await prepareMariemeHair(model);
  else {delete model.userData.faceRig;prepareFacialCustomization(model,body);}
}

export function styleNpcWardrobe(model:THREE.Group,profile:NpcProfile):void {
  const underlayer=['tailor','office','garden','service','workshop'].includes(profile.wardrobe)?'#e7ddc7':profile.colors.cloth;
  model.traverse(part=>{
    if(!(part instanceof THREE.Mesh))return;
    const color=part.userData.npcColorSlot==='trim'?profile.colors.trim
      :part.userData.npcColorSlot==='base'?underlayer
      :part.userData.npcColorSlot==='cloth'?profile.colors.cloth
      :part.name==='modular-indigo-top'?underlayer
      :part.name==='modular-dakar-pants'?profile.colors.trousers
      :part.name==='modular-indigo-trim'||part.name==='modular-dakar-pants-trim'?profile.colors.trim:null;
    if(!color)return;
    for(const material of Array.isArray(part.material)?part.material:[part.material]){
      if(!(material instanceof THREE.MeshStandardMaterial))continue;
      material.color.set(color);material.roughness=.9;
      if(material.map){material.map.dispose();material.map=null;material.needsUpdate=true;}
    }
    if(part.userData.npcColorSlot)part.visible=true;
  });
}
