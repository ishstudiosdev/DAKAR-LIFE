import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';

/** Connect to the running Codex app; never create or resume a different conversation. */
export async function connectCodexApp(command:{file:string;prefix:string[]}, mode:'proxy'|'reader'='proxy') {
  const child=spawn(command.file,[...command.prefix,'app-server',...(mode==='proxy'?['proxy']:[])],{windowsHide:true,stdio:['pipe','pipe','pipe']});
  let serial=0,closed=false;
  const pending=new Map<number,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
  const listeners=new Set<(method:string,params:any)=>void>();
  const fail=(error:Error)=>{closed=true;for(const item of pending.values()){clearTimeout(item.timer);item.reject(error);}pending.clear();};
  child.on('error',fail);child.on('exit',()=>fail(Error('The Codex app connection closed. Open Codex and reconnect.')));
  child.stdin.on('error',fail);child.stderr.on('data',()=>{});
  const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{
    let message:any;try{message=JSON.parse(line);}catch{return;}
    if(message.id!==undefined&&pending.has(message.id)){
      const item=pending.get(message.id)!;pending.delete(message.id);clearTimeout(item.timer);
      if(message.error)item.reject(Error(message.error.message));else item.resolve(message.result);
    }else if(message.method&&message.id===undefined)for(const listener of listeners)listener(message.method,message.params);
    // Approval requests belong to the Codex app. This connection never approves them.
  });
  const request=(method:string,params:unknown):Promise<any>=>new Promise((resolve,reject)=>{
    if(closed){reject(Error('Codex is disconnected.'));return;}
    const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error('Codex app connection timed out.'));},15000);
    pending.set(id,{resolve,reject,timer});child.stdin.write(JSON.stringify({id,method,params})+'\n');
  });
  const close=()=>{lines.close();child.kill();fail(Error('Codex connection closed.'));};
  try{await request('initialize',{clientInfo:{name:'dakar_life_editor',title:'Dakar Life editor',version:'1.0.0'},capabilities:{experimentalApi:true}});child.stdin.write(JSON.stringify({method:'initialized',params:{}})+'\n');}
  catch(error){close();throw error;}
  return {request,close,onEvent(listener:(method:string,params:any)=>void){listeners.add(listener);return()=>listeners.delete(listener);}};
}
