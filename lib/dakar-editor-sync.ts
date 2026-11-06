import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {parseEditorDocument,type EditorDocument} from './dakar-editor-data';
import {parseCityKey,type CityKey} from './dakar-city-profiles';

export type SyncMessage={role:'user'|'assistant';content:string};
export type EditorSync={revision:string;updatedAt:string;document:EditorDocument;selectedId:string|null;history:SyncMessage[]};
const directory=()=>path.join(process.cwd(),'.local-data','editor-sync');
const file=(city:CityKey)=>path.join(directory(),city+'.json');
const state=globalThis as typeof globalThis&{__editorSyncQueue?:Promise<unknown>};
export async function readEditorSync(city:CityKey):Promise<EditorSync|null>{
 try{return JSON.parse(await readFile(file(city),'utf8'));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error;}
}
export function writeEditorSync(city:CityKey,input:{baseRevision:string|null;document?:unknown;selectedId?:string|null;history?:SyncMessage[]}):Promise<EditorSync>{
 const result=(state.__editorSyncQueue??Promise.resolve()).catch(()=>{}).then(async()=>{
  const current=await readEditorSync(city);
  if((current?.revision??null)!==input.baseRevision)throw Error('SYNC_CONFLICT');
  const document=input.document?parseEditorDocument(input.document):current?.document;
  if(!document||parseCityKey(document.cityId)!==city)throw Error('This draft belongs to another map.');
  const history=input.history??current?.history??[];
  if(!Array.isArray(history)||history.some(m=>!['user','assistant'].includes(m.role)||typeof m.content!=='string'||m.content.length>16000))throw Error('Invalid shared conversation.');
  const selectedId=input.selectedId===undefined?current?.selectedId??null:input.selectedId;
  if(selectedId!==null&&typeof selectedId!=='string')throw Error('Invalid selection.');
  const validSelection=selectedId&&(document.objects.some(o=>o.id===selectedId)||document.roads?.some(r=>'road:'+r.id===selectedId))?selectedId:null;
  const next:EditorSync={revision:randomUUID(),updatedAt:new Date().toISOString(),document,selectedId:validSelection,history:history.slice(-60)};
  await mkdir(directory(),{recursive:true});const temporary=file(city)+'.'+randomUUID()+'.tmp';
  await writeFile(temporary,JSON.stringify(next)+'\n','utf8');await rename(temporary,file(city));return next;
 });
 state.__editorSyncQueue=result;return result;
}
