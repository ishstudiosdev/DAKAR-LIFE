import {isOriginalDakarMap,type EditorDocument,type EditorObject} from './dakar-editor-data';
export const RIVER_SOURCE='prop:river-channel', BRIDGE_SOURCE='prop:river-bridge';
export const RIVER_WIDTH=12, RIVER_LENGTH=216, BRIDGE_WIDTH=18.5, BRIDGE_LENGTH=18;
const navigationSources=new WeakMap<EditorDocument,{channels:EditorObject[];bridges:EditorObject[]}>();
function local(o:EditorObject,x:number,z:number){const dx=x-o.position[0],dz=z-o.position[2],c=Math.cos(o.rotation[1]),s=Math.sin(o.rotation[1]);return {x:(c*dx-s*dz)/o.scale[0],z:(s*dx+c*dz)/o.scale[2]};}
/** Shared by the game and editor; bridges remain walkable after authoring transforms. */
export function dakarRiverBlocked(doc:EditorDocument|null,x:number,z:number,radius=0):boolean {
 if(!doc||!isOriginalDakarMap(doc.cityId))return false;
 let sources=navigationSources.get(doc);if(!sources){sources={channels:doc.objects.filter(o=>!o.hidden&&o.sourceId.replace(/^(partner|merged):/,'')===RIVER_SOURCE),bridges:doc.objects.filter(o=>!o.hidden&&o.sourceId.replace(/^(partner|merged):/,'')===BRIDGE_SOURCE)};navigationSources.set(doc,sources);}
 const {channels,bridges}=sources;
 if(!channels.length)return false;
 for(const bridge of bridges){const p=local(bridge,x,z),rx=radius/bridge.scale[0],rz=radius/bridge.scale[2];if(Math.abs(p.z)<BRIDGE_LENGTH/2+rz&&Math.abs(p.x)+rx>8.85&&Math.abs(p.x)-rx<9.25)return true;}
 for(const dx of [-radius,0,radius])for(const dz of [-radius,0,radius]){
  const wet=channels.some(o=>{const p=local(o,x+dx,z+dz);return Math.abs(p.x)<=RIVER_LENGTH/2&&Math.abs(p.z)<RIVER_WIDTH/2;});
  if(wet&&!bridges.some(o=>{const p=local(o,x+dx,z+dz);return Math.abs(p.x)<8.85&&Math.abs(p.z)<=BRIDGE_LENGTH/2;}))return true;
 }
 return false;
}
/** Upgrade existing local drafts once, preserving every unrelated placement and finish. */
export function applyDakarRiver(input:EditorDocument):EditorDocument {
 if(input.riverVersion===1||input.cityId&&input.cityId!=='dakar'||input.designVersion!==1)return input;
 const boulevard=input.roads?.find(r=>r.id==='downtown-boulevard-0');if(!boulevard)return input;
 const asset=(id:string,sourceId:string,x:number,z:number):EditorObject=>({id,sourceId,position:[x,0,z],rotation:[0,0,0],scale:[1,1,1]});
 const additions=[asset('dakar-river',RIVER_SOURCE,0,76),asset('teranga-river-bridge',BRIDGE_SOURCE,-36,76),asset('sandaga-river-bridge',BRIDGE_SOURCE,36,76)];
 return {...input,riverVersion:1,roads:input.roads?.filter(r=>r.id!==boulevard.id).map(r=>({...r,points:r.points.map((p,i)=>{if(Math.abs(p.x-36)<9||Math.abs(p.x+36)<9||p.z<70||p.z>82)return p;const neighbor=r.points[i===0?1:i-1];return {...p,z:neighbor.z<76?70-r.width/2-(r.sidewalkWidth??2.2)-.15:82+r.width/2+(r.sidewalkWidth??2.2)+.15};})})),objects:[...input.objects.map(o=>o.sourceId==='prop:lamp'&&Math.abs(o.position[0])<108&&o.position[2]>70&&o.position[2]<82&&Math.min(Math.abs(o.position[0]-36),Math.abs(o.position[0]+36))>9?{...o,position:[o.position[0],o.position[1],o.position[2]<76?68.55:83.45] as [number,number,number]}:o),...additions.filter(o=>!input.objects.some(p=>p.id===o.id))]};
}
