import { parseEditorDocument, duplicateEditorMap, appendEditorArea, editorMapBounds, type EditorDocument, type EditorObject } from './dakar-editor-data';
import { CITY_BASE_BUILDINGS } from './dakar-city-layout';
import { FURNITURE_CATALOG, getFurnitureDefinition } from './furniture-catalog';

export type CodexMapChange={id:string;label:string;kind:'added'|'updated'|'removed'};
export type CodexMapProposal={summary:string;document:EditorDocument;changes:CodexMapChange[];warnings:string[]};
export type CodexMapRequest={prompt:string;document:EditorDocument;selectedId:string|null;history:{role:'user'|'assistant';content:string}[]};
const PROP_IDS=['prop:bench','prop:lamp','prop:planter','prop:monument','prop:rapide','prop:tree','prop:bush','prop:pole','prop:bus-stop','prop:street-art','prop:rail','prop:bin','prop:crossing','prop:manhole','prop:seawall','prop:cable','prop:plinth','prop:imported'];
export const CODEX_MAP_ACTIONS=['none',...['duplicate','extend'].flatMap(action=>['east','west','north','south'].map(direction=>action+'-'+direction))];
export function parseCodexMapRequest(value:unknown):CodexMapRequest{
 if(!value||typeof value!=='object')throw Error('Describe the map change you want.');
 const input=value as Record<string,unknown>;
 if(typeof input.prompt!=='string'||!input.prompt.trim()||input.prompt.length>4000)throw Error('Use a description between 1 and 4,000 characters.');
 const document=parseEditorDocument(input.document);
 const selectedId=typeof input.selectedId==='string'&&(document.objects.some(o=>o.id===input.selectedId)||document.roads?.some(r=>'road:'+r.id===input.selectedId))?input.selectedId:null;
 const history=Array.isArray(input.history)?input.history.slice(-6).map((item:unknown)=>{
  if(!item||typeof item!=='object')throw Error('Invalid conversation context.');
  const entry=item as Record<string,unknown>;
  if(!['user','assistant'].includes(String(entry.role))||typeof entry.content!=='string'||entry.content.length>4000)throw Error('Invalid conversation context.');
  return {role:entry.role as 'user'|'assistant',content:entry.content};
 }):[];
 return {prompt:input.prompt.trim(),document,selectedId,history};
}
const tupleSchema={type:'array',items:{type:'number'},minItems:3,maxItems:3};
const pairSchema={type:'array',items:{type:'number'},minItems:2,maxItems:2};
/** Strict structured output: only changed objects are returned, never executable code. */
const objectSchema={type:'object',additionalProperties:false,
 required:['id','sourceId','position','rotation','scale','color','hidden','assetUrl','textureUrl','textureRepeat','textureRotation','textureFlipY'],
 properties:{id:{type:'string'},sourceId:{type:'string'},position:tupleSchema,rotation:tupleSchema,scale:tupleSchema,
 color:{type:['string','null']},hidden:{type:['boolean','null']},assetUrl:{type:['string','null']},textureUrl:{type:['string','null']},
 textureRepeat:{anyOf:[pairSchema,{type:'null'}]},textureRotation:{type:['number','null']},textureFlipY:{type:['boolean','null']}}};
const pointSchema={type:'object',additionalProperties:false,required:['x','z'],properties:{x:{type:'number'},z:{type:'number'}}};
const roadSchema={type:'object',additionalProperties:false,required:['id','points','width','kind'],properties:{id:{type:'string'},points:{type:'array',items:pointSchema},width:{type:'number'},kind:{type:'string',enum:['arterial','local']}}};
const areaSchema={type:'object',additionalProperties:false,required:['id','name','minX','maxX','minZ','maxZ','kind'],properties:{id:{type:'string'},name:{type:'string'},minX:{type:'number'},maxX:{type:'number'},minZ:{type:'number'},maxZ:{type:'number'},kind:{type:'string',enum:['city','blank','topo']}}};
export const CODEX_MAP_SCHEMA={type:'object',additionalProperties:false,required:['summary','upserts','removeIds','roads','areas','mapAction'],
 properties:{summary:{type:'string'},removeIds:{type:'array',items:{type:'string'}},upserts:{type:'array',items:objectSchema},roads:{anyOf:[{type:'array',items:roadSchema},{type:'null'}]},areas:{anyOf:[{type:'array',items:areaSchema},{type:'null'}]},mapAction:{type:'string',enum:CODEX_MAP_ACTIONS}}};

export function buildCodexMapProposal(base:EditorDocument,value:unknown,assetUrls?:Set<string>):CodexMapProposal{
 let document=parseEditorDocument(base);
 if(value&&typeof value==='object'){
  const action=(value as Record<string,unknown>).mapAction??'none';
  if(!CODEX_MAP_ACTIONS.includes(String(action)))throw Error('Codex returned an invalid map action.');
  if(action!=='none'){const [operation,direction]=String(action).split('-');document=operation==='duplicate'?duplicateEditorMap(document,direction as 'east'|'west'|'north'|'south'):appendEditorArea(document,direction as 'east'|'west'|'north'|'south');}
 }
 if(!value||typeof value!=='object')throw Error('Codex did not return a map proposal.');
 const raw=value as Record<string,unknown>;
 if(typeof raw.summary!=='string'||!raw.summary.trim()||raw.summary.length>6000||!Array.isArray(raw.upserts)||raw.upserts.length>5000||!Array.isArray(raw.removeIds)||raw.removeIds.length>5000)throw Error('Codex returned an invalid proposal.');
 const original=new Map(document.objects.map(o=>[o.id,o]));
 const removeIds=raw.removeIds as unknown[];
 if(!removeIds.every(id=>typeof id==='string'&&original.has(id))||new Set(removeIds).size!==removeIds.length)throw Error('Codex tried to remove an unknown object.');
 const normalized=raw.upserts.map((item:unknown)=>{
  if(!item||typeof item!=='object')throw Error('Codex returned an invalid object.');
  return Object.fromEntries(Object.entries(item).filter(([,v])=>v!==null));
 });
 const upserts=parseEditorDocument({version:1,objects:normalized}).objects;
 const templates=new Set([...CITY_BASE_BUILDINGS.map(b=>b.id),...FURNITURE_CATALOG.map(item=>'furniture:'+item.id),...PROP_IDS,...base.objects.map(o=>o.sourceId)]);
 for(const item of upserts){
  if(removeIds.includes(item.id))throw Error('An object cannot be changed and removed in the same proposal.');
  if(!templates.has(item.sourceId))throw Error('Codex selected an asset that is not in this editor.');
  if(item.assetUrl&&assetUrls&&!assetUrls.has(item.assetUrl))throw Error('Codex selected a GLB file that is not available in the project.');
  if(item.textureUrl&&!base.objects.some(object=>object.textureUrl===item.textureUrl))throw Error('Codex selected a PNG texture that is not already used in this map.');
 }
 const replacements=new Map(upserts.map(o=>[o.id,o]));
 const next=parseEditorDocument({...document,...(raw.roads!==undefined&&raw.roads!==null?{roads:raw.roads}:{}),...(raw.areas!==undefined&&raw.areas!==null?{areas:raw.areas}:{}),objects:[...document.objects.filter(o=>!removeIds.includes(o.id)).map(o=>replacements.get(o.id)??o),...upserts.filter(o=>!original.has(o.id))]});
 const label=(item:EditorObject)=>getFurnitureDefinition(item.sourceId)?.name??CITY_BASE_BUILDINGS.find(b=>b.id===item.id)?.name??CITY_BASE_BUILDINGS.find(b=>b.id===item.sourceId)?.name??item.sourceId.replace('prop:','');
 const changes:CodexMapChange[]=[...upserts.filter(o=>JSON.stringify(o)!==JSON.stringify(original.get(o.id))).map(o=>({id:o.id,label:label(o),kind:original.has(o.id)?'updated' as const:'added' as const})),...removeIds.map(id=>({id:id as string,label:label(original.get(id as string)!),kind:'removed' as const}))];
 const warnings:string[]=[];
 for(const id of removeIds){const b=CITY_BASE_BUILDINGS.find(b=>b.id===id);if(b&&!b.home)warnings.push(`Removes the ${b.name} destination from the game map.`);}
 const bounds=editorMapBounds(next);
 for(const o of upserts){if(o.position[0]<bounds.minX||o.position[0]>bounds.maxX||o.position[2]<bounds.minZ||o.position[2]>bounds.maxZ)warnings.push(`${label(o)} is outside the playable map.`);if(o.position[1]!==0||o.rotation[0]!==0||o.rotation[2]!==0)warnings.push(`${label(o)} uses height or tilt; walking collision remains a ground footprint.`);}
 const oldObjects=new Map(base.objects.map(o=>[o.id,o]));
 for(const item of next.objects)if(!oldObjects.has(item.id)&&!changes.some(c=>c.id===item.id))changes.push({id:item.id,label:label(item),kind:'added'});
 for(const field of ['roads','areas'] as const){const before=new Map((base[field]??[]).map(item=>[item.id,item]));for(const item of next[field]??[]){if(JSON.stringify(before.get(item.id))!==JSON.stringify(item))changes.push({id:(field==='roads'?'road:':'area:')+item.id,label:field==='roads'?'Road '+item.id:('name' in item?String(item.name):item.id),kind:before.has(item.id)?'updated':'added'});before.delete(item.id);}for(const id of before.keys())changes.push({id:(field==='roads'?'road:':'area:')+id,label:id,kind:'removed'});}
 return {summary:raw.summary.trim(),document:next,changes,warnings:[...new Set(warnings)].slice(0,30)};
}
