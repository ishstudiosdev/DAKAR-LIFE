import {readFile,open} from 'node:fs/promises';
import path from 'node:path';
import {connectCodexApp} from './codex-app-connection';
import type {SyncMessage} from './dakar-editor-sync';

async function readRolloutMessages(rollout:string,threadId:string):Promise<SyncMessage[]>{
 if(!path.basename(rollout).endsWith(threadId+'.jsonl'))throw Error('Linked conversation file does not match the linked thread.');
 const file=await open(rollout,'r');let text='';
 try{const size=(await file.stat()).size,start=Math.max(0,size-4000000),buffer=Buffer.alloc(size-start);await file.read(buffer,0,buffer.length,start);text=buffer.toString('utf8');if(start)text=text.slice(text.indexOf('\n')+1);}finally{await file.close();}
 const messages:SyncMessage[]=[];
 for(const line of text.split('\n')){
  let entry:any;try{entry=JSON.parse(line);}catch{continue;}
  const item=entry.payload;
  if(entry.type!=='response_item'||item?.type!=='message'||!['user','assistant'].includes(item.role)||item.role==='assistant'&&(item.phase==='commentary'||item.channel==='analysis'||item.channel==='commentary'))continue;
  const content=(item.content??[]).filter((part:any)=>['input_text','output_text'].includes(part.type)).map((part:any)=>part.text).join('\n');
  if(content)messages.push({role:item.role,content:content.slice(0,8000)});
 }
 return messages.slice(-24);
}

/** Only the explicitly linked conversation is read; tools, analysis and secrets are excluded. */
export async function linkedCodexConversation(command:{file:string;prefix:string[]}) {
 const link=JSON.parse(await readFile(path.join(process.cwd(),'.local-data','editor-sync','link.json'),'utf8')) as {threadId:string;summary?:string;rolloutPath?:string};
 if(!/^[a-zA-Z0-9-]{10,100}$/.test(link.threadId))throw Error('Invalid linked conversation.');
 // Pin the path returned by thread/read when linking, avoiding a helper process per request.
 if(link.rolloutPath)return {threadId:link.threadId,summary:link.summary??'',messages:await readRolloutMessages(link.rolloutPath,link.threadId)};
 const connection=await connectCodexApp(command,'reader');
 try{
  let turns:any[];
  try{const result=await connection.request('thread/turns/list',{threadId:link.threadId,limit:12,sortDirection:'desc',itemsView:'full'});turns=[...result.data].reverse();}
  catch{
   // Some local builds cannot page an unloaded thread. Read only the exact rollout
   // returned for the explicitly linked ID, without resuming or modifying it.
   const result=await connection.request('thread/read',{threadId:link.threadId});
   const rollout=result.thread.path;
   if(typeof rollout!=='string'||!path.basename(rollout).endsWith(link.threadId+'.jsonl'))throw Error('Linked conversation history is unavailable.');
   return {threadId:link.threadId,summary:link.summary??'',messages:await readRolloutMessages(rollout,link.threadId)};
  }
  const messages:SyncMessage[]=[];
  for(const turn of turns)for(const item of turn.items??[]){
   if(item.type==='userMessage'){
    const content=(item.content??[]).filter((part:any)=>part.type==='text').map((part:any)=>part.text).join('\n');
    if(content)messages.push({role:'user',content:content.slice(0,8000)});
   }else if(item.type==='agentMessage'&&item.phase!=='commentary'&&typeof item.text==='string')messages.push({role:'assistant',content:item.text.slice(0,8000)});
  }
  return {threadId:link.threadId,summary:link.summary??'',messages:messages.slice(-24)};
 }finally{connection.close();}
}
