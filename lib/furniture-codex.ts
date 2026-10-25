import type { FurniturePlacement } from './furniture-studio-scene';
import { parseEditorDocument, type EditorDocument } from './dakar-editor-data';
import type { CodexMapRequest, CodexMapProposal } from './dakar-editor-codex';
import { getFurnitureDefinition } from './furniture-catalog';

export type CodexFurnitureRequest = CodexMapRequest & { inspectedSourceId: string | null };
export function furnitureDocument(items: FurniturePlacement[]): EditorDocument {
  return {version:1,objects:items.map(p=>({id:p.id,sourceId:'furniture:'+p.sourceId.replace(/^furniture:/,''),position:[...p.position],rotation:[0,p.rotation,0],scale:[p.scale,p.scale,p.scale],...(p.color?{color:p.color}:{})}))};
}
export function parseFurnitureDocument(raw: unknown): EditorDocument {
  const doc=parseEditorDocument(raw);
  if(doc.objects.length>150||doc.cityId||doc.areas||doc.roads||doc.environmentVersion)throw Error('Furniture proposals must contain only a room with at most 150 pieces.');
  for(const o of doc.objects){
    if(!o.sourceId.startsWith('furniture:')||!getFurnitureDefinition(o.sourceId))throw Error('Codex selected furniture outside the collection.');
    if(o.position.some(n=>Math.abs(n)>=50)||o.scale.some(n=>n>10)||o.scale.some(n=>Math.abs(n-o.scale[0])>.000001)||o.rotation[0]!==0||o.rotation[2]!==0)throw Error('Furniture edits need valid positions, Y rotation and uniform scale from 0.05 to 10.');
    if(['hidden','assetUrl','textureUrl','textureRepeat','textureRotation','textureFlipY'].some(k=>k in o))throw Error('Furniture proposals may change placement, size, color or catalog item only.');
  }
  return doc;
}
export function furniturePlacements(raw: unknown): FurniturePlacement[] {
  return parseFurnitureDocument(raw).objects.map(o=>({id:o.id,sourceId:o.sourceId.slice(10),position:[...o.position],rotation:o.rotation[1],scale:o.scale[0],...(o.color?{color:o.color}:{})}));
}
export function parseCodexFurnitureRequest(raw: unknown): CodexFurnitureRequest {
  if(!raw||typeof raw!=='object')throw Error('Describe the furniture change you want.');
  const input=raw as Record<string,unknown>;
  if(typeof input.prompt!=='string'||!input.prompt.trim()||input.prompt.length>4000)throw Error('Use a description between 1 and 4,000 characters.');
  const document=parseFurnitureDocument(input.document);
  const selectedId=typeof input.selectedId==='string'&&document.objects.some(o=>o.id===input.selectedId)?input.selectedId:null;
  const history:CodexMapRequest['history']=Array.isArray(input.history)?input.history.slice(-6).map(item=>{
    if(!item||!['user','assistant'].includes(item.role)||typeof item.content!=='string'||item.content.length>4000)throw Error('Invalid conversation context.');
    return {role:item.role,content:item.content};
  }):[];
  const inspected=input.inspectedSourceId;
  const inspectedSourceId=typeof inspected==='string'&&getFurnitureDefinition(inspected)?'furniture:'+inspected.replace(/^furniture:/,''):null;
  return {prompt:input.prompt.trim(),document,selectedId,history,inspectedSourceId};
}
const tuple={type:'array',items:{type:'number'},minItems:3,maxItems:3};
export const CODEX_FURNITURE_SCHEMA={type:'object',additionalProperties:false,required:['summary','upserts','removeIds'],properties:{
  summary:{type:'string'},removeIds:{type:'array',items:{type:'string'},maxItems:150},
  upserts:{type:'array',maxItems:150,items:{type:'object',additionalProperties:false,required:['id','sourceId','position','rotation','scale','color'],properties:{
    id:{type:'string'},sourceId:{type:'string'},position:tuple,rotation:tuple,scale:tuple,color:{type:['string','null']}
  }}}
}};
export function buildCodexFurnitureProposal(base: EditorDocument, value: unknown): CodexMapProposal {
  const document=parseFurnitureDocument(base);
  if(!value||typeof value!=='object')throw Error('Codex did not return a furniture proposal.');
  const raw=value as Record<string,unknown>;
  if(Object.keys(raw).some(k=>!['summary','upserts','removeIds'].includes(k))||typeof raw.summary!=='string'||!raw.summary.trim()||raw.summary.length>6000||!Array.isArray(raw.upserts)||raw.upserts.length>150||!Array.isArray(raw.removeIds)||raw.removeIds.length>150)throw Error('Codex returned an invalid furniture proposal.');
  const original=new Map(document.objects.map(o=>[o.id,o]));
  if(!raw.removeIds.every(id=>typeof id==='string'&&original.has(id))||new Set(raw.removeIds).size!==raw.removeIds.length)throw Error('Codex tried to remove an unknown furniture piece.');
  const removeIds=new Set(raw.removeIds as string[]);
  const upserts=parseFurnitureDocument({version:1,objects:raw.upserts.map(o=>{
    if(!o||typeof o!=='object'||Object.keys(o).some(k=>!['id','sourceId','position','rotation','scale','color'].includes(k)))throw Error('Codex returned invalid furniture fields.');
    return Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null));
  })}).objects;
  if(upserts.some(o=>removeIds.has(o.id)))throw Error('A piece cannot be updated and removed in the same proposal.');
  const changes:CodexMapProposal['changes']=[];
  const replacements=new Map(upserts.map(o=>[o.id,o]));
  const next=parseFurnitureDocument({version:1,objects:[...document.objects.filter(o=>!removeIds.has(o.id)).map(o=>replacements.get(o.id)??o),...upserts.filter(o=>!original.has(o.id))]});
  for(const o of upserts)if(JSON.stringify(o)!==JSON.stringify(original.get(o.id)))changes.push({id:o.id,label:getFurnitureDefinition(o.sourceId)!.name,kind:original.has(o.id)?'updated':'added'});
  for(const id of removeIds)changes.push({id,label:getFurnitureDefinition(original.get(id)!.sourceId)!.name,kind:'removed'});
  const warnings:string[]=[];
  for(const o of upserts){
    const [w,h,d]=getFurnitureDefinition(o.sourceId)!.dimensions,angle=o.rotation[1],s=o.scale[0];
    const halfX=(Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*d)*s/2;
    const halfZ=(Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*d)*s/2;
    if(Math.abs(o.position[0])+halfX>4||Math.abs(o.position[2])+halfZ>3.5||o.position[1]<0||o.position[1]+h*s>2.8)warnings.push(`${getFurnitureDefinition(o.sourceId)!.name} extends beyond the preview room.`);
  }
  return {summary:raw.summary.trim(),document:next,changes,warnings:[...new Set(warnings)].slice(0,20)};
}
