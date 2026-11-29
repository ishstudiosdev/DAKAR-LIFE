"use client";
import {useEffect,useRef,useState} from 'react';
import type {EditorDocument} from '@/lib/dakar-editor-data';
import type {EditorSync} from '@/lib/dakar-editor-sync';
import type {CityKey} from '@/lib/dakar-city-profiles';

export function useEditorSync(city:CityKey,ready:boolean,document:EditorDocument,selectedId:string|null,onApply:(doc:EditorDocument)=>unknown,onSelect:(id:string|null)=>void){
 const current=useRef({document,selectedId,onApply,onSelect});current.current={document,selectedId,onApply,onSelect};
 const [status,setStatus]=useState('Connecting shared draft…');
 const [conflict,setConflict]=useState(false);
 const controls=useRef<{load:()=>void;publish:()=>void}>({load:()=>{},publish:()=>{}});
 useEffect(()=>{
  if(!ready)return;
  let stopped=false,timer:ReturnType<typeof setTimeout>,revision:string|null=null,baseline='',initialized=false,remote:EditorSync|null=null,choice:'load'|'publish'|null=null;
  const endpoint='/api/dev/map/sync?city='+encodeURIComponent(city);
  const signature=(doc:EditorDocument,id:string|null)=>JSON.stringify([doc,id]);
  controls.current={load:()=>{choice='load';},publish:()=>{choice='publish';}};
  const tick=async()=>{
   if(stopped)return;
   if(window.document.hidden){timer=setTimeout(tick,3000);return;}
   try{
    const response=await fetch(endpoint,{cache:'no-store'});const result=await response.json();
    if(!response.ok)throw Error(result.error??'Shared draft unavailable.');if(stopped)return;
    remote=result.shared;
    const local=current.current,localSignature=signature(local.document,local.selectedId),remoteSignature=remote?signature(remote.document,remote.selectedId):'';
    const remoteMapChanged=remote&&signature(remote.document,remote.selectedId)!==baseline;
    if(!initialized&&remote&&JSON.stringify(local.document)===JSON.stringify(remote.document)&&choice!=='publish'){local.onSelect(remote.selectedId);baseline=remoteSignature;revision=remote.revision;initialized=true;setConflict(false);setStatus('Draft & selection shared');}
    else if(choice==='load'&&remote){local.onApply(remote.document);local.onSelect(remote.selectedId);baseline=remoteSignature;revision=remote.revision;initialized=true;choice=null;setConflict(false);setStatus('Shared draft loaded');}
    else if(remote&&localSignature!==remoteSignature&&choice!=='publish'&&(!initialized||remote.revision!==revision&&remoteMapChanged&&localSignature!==baseline)){
     setConflict(true);setStatus('Drafts differ — choose which to use');
    }else if(remote&&initialized&&remote.revision!==revision&&remoteMapChanged&&localSignature===baseline&&choice!=='publish'){
     local.onApply(remote.document);local.onSelect(remote.selectedId);baseline=remoteSignature;revision=remote.revision;setConflict(false);setStatus('Shared draft updated');
    }else if(!remote||localSignature!==remoteSignature){
     const save=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({baseRevision:remote?.revision??null,document:local.document,selectedId:local.selectedId})});
     if(save.status===409){setStatus('Draft changed elsewhere; checking again…');return;}
     if(!save.ok)throw Error('Could not share the draft.');const saved=await save.json();if(stopped)return;
     revision=saved.shared.revision;baseline=localSignature;initialized=true;choice=null;setConflict(false);setStatus('Draft & selection shared');
    }else{revision=remote.revision;baseline=localSignature;initialized=true;choice=null;setConflict(false);setStatus('Draft & selection shared');}
   }catch(error){if(!stopped)setStatus(error instanceof Error?error.message:'Sync disconnected.');}
   finally{if(!stopped)timer=setTimeout(tick,3000);}
  };
  void tick();return()=>{stopped=true;clearTimeout(timer);};
 },[city,ready]);
 return {status,conflict,load:()=>controls.current.load(),publish:()=>controls.current.publish()};
}
