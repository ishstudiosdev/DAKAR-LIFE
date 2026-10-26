'use client';
import {useEffect,useRef,useState} from 'react';
import {cityProfile,type CityKey,CITY_PROFILES} from '@/lib/dakar-city-profiles';
import {parseEditorDocument} from '@/lib/dakar-editor-data';
import type {createEditorScene} from '@/lib/dakar-editor-scene';

type Engine=ReturnType<typeof createEditorScene>;
export default function TopoCityPreview({city}:{city:CityKey}){
 const profile=cityProfile(city),host=useRef<HTMLDivElement>(null),engine=useRef<Engine|null>(null),[status,setStatus]=useState('Loading city…'),[ready,setReady]=useState(false),[walking,setWalking]=useState(false),[selected,setSelected]=useState<string|null>(null);
 useEffect(()=>{let stopped=false;const abort=new AbortController();let instance:Engine|undefined;
  void(async()=>{
   const {createEditorScene}=await import('@/lib/dakar-editor-scene');if(stopped||!host.current)return;
   instance=createEditorScene(host.current,id=>setSelected(id),()=>{},setStatus);engine.current=instance;instance.setReadOnly(true);
   let raw:unknown;try{const draft=localStorage.getItem(profile.storageKey);if(draft)raw=JSON.parse(draft);}catch{}
   if(!raw){let response=await fetch(profile.projectUrl,{cache:'no-store',signal:abort.signal});if(!response.ok&&profile.defaultUrl)response=await fetch(profile.defaultUrl,{signal:abort.signal});if(!response.ok)throw Error('City data could not be loaded.');raw=await response.json();}
   const doc=parseEditorDocument(raw);if(doc.cityId!==city)throw Error('This save belongs to another city.');if(stopped)return;
   instance.setDocument(doc);await instance.settled();if(stopped)return;setReady(true);setStatus(`${doc.objects.length.toLocaleString()} assets · ${doc.roads?.length??0} roads`);
   (window as unknown as {__topoCity:unknown}).__topoCity={city,ready:true,diagnostics:()=>instance?.diagnostics(),walk:()=>instance?.setWalking(true),overview:()=>instance?.setWalking(false),focus:(id:string)=>{instance?.select(id);instance?.focus();}};
  })().catch(error=>{if(!stopped)setStatus(String(error));});
  return()=>{stopped=true;abort.abort();instance?.dispose();engine.current=null;delete (window as unknown as {__topoCity?:unknown}).__topoCity;};
 },[city,profile]);
 const mode=()=>{if(!engine.current)return;engine.current.setWalking(!walking);setWalking(!walking);setSelected(null);};
 return <main style={{position:'fixed',inset:0,background:'#b5c0c4',fontFamily:'Arial,sans-serif',color:'#eeeade'}}>
  <div ref={host} style={{position:'absolute',inset:0}} data-testid="topo-preview-canvas"/>
  <header style={{position:'absolute',top:18,left:18,right:18,display:'flex',gap:18,alignItems:'center',padding:'14px 18px',background:'rgba(31,45,42,.94)',borderRadius:10,flexWrap:'wrap',boxShadow:'0 3px 15px #0002'}}>
   <div style={{marginRight:'auto'}}><strong style={{fontSize:20}}>{profile.name}</strong><div style={{fontSize:12,opacity:.7,marginTop:5}}>{status}</div></div>
   <button onClick={mode} disabled={!ready} style={{background:'#d9c298',color:'#243d36',border:0,borderRadius:5,padding:'10px 16px',cursor:'pointer'}}>{walking?'City overview':'Walk the streets'}</button>
   {!walking&&<button onClick={()=>{engine.current?.select(null);engine.current?.focus();}} style={{background:'transparent',border:'1px solid #89958a',borderRadius:5,color:'inherit',padding:'9px 14px'}}>Frame city</button>}
   <a href={profile.editorUrl} style={{color:'#e6d0a8'}}>Edit this city</a>
   <select aria-label="Choose city" value={city} onChange={e=>{window.location.href=cityProfile(e.target.value as CityKey).previewUrl;}} style={{background:'#2d433c',color:'inherit',padding:9,border:'1px solid #788579',borderRadius:5}}>{Object.values(CITY_PROFILES).map(p=><option key={p.key} value={p.key}>{p.name}</option>)}</select>
  </header>
  <footer style={{position:'absolute',bottom:18,left:18,right:18,padding:'12px 16px',background:'rgba(31,45,42,.92)',borderRadius:7,fontSize:13,pointerEvents:'none'}}>{walking?'WASD / arrows to walk · Shift to run · Drag to look around':'Scroll to zoom · Right-drag to orbit · Left-drag to pan · Open the editor to change assets'}{selected&&<span style={{float:'right'}}>Selected: {selected}</span>}</footer>
 </main>;
}
