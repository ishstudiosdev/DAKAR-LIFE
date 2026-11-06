"use client";

import { useState } from 'react';
import { type EditorDocument, type EditorRoad, createRoundaboutRoad, parseEditorDocument, polygonBounds } from '@/lib/dakar-editor-data';
import { captureEditorPrefab, placeEditorPrefab } from '@/lib/dakar-editor-prefabs';
import styles from './dakar-map-editor.module.css';

export type PolygonSelection = {kind: 'land'|'lot'; id: string} | null;
const uid = (prefix: string) => prefix + '-' + crypto.randomUUID();
type Props = {
  document: EditorDocument; ready: boolean; selectedId: string|null; shape: PolygonSelection;
  district: string|null; onDistrict: (id: string|null) => void;
  onApply: (document: EditorDocument) => void; onStatus: (message: string) => void;
  onShape: (shape: PolygonSelection) => void; onSelect: (id: string|null) => void;
};

export default function DakarCityTools({document: doc, ready, selectedId, shape, district, onDistrict, onApply, onStatus, onShape, onSelect}: Props) {
  const [name, setName] = useState('New district');
  const [groupName, setGroupName] = useState('Neighborhood group');
  const [members, setMembers] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [prefabId, setPrefabId] = useState('');
  const [placement, setPlacement] = useState({x: 0, z: 0, angle: 0, radius: 18, width: 8});
  const object = doc.objects.find(o => o.id === selectedId);
  const road = doc.roads?.find(r => 'road:' + r.id === selectedId);
  const polygon = shape?.kind === 'land' ? doc.areas?.find(a => a.id === shape.id) : doc.lots?.find(l => l.id === shape?.id);
  const selectedEntity = polygon ?? object ?? road;
  const prefab = doc.prefabs?.find(p => p.id === prefabId) ?? doc.prefabs?.[0];
  const run = (action: () => void) => { try { action(); } catch (error) { onStatus(error instanceof Error ? error.message : String(error)); } };
  const apply = (next: EditorDocument) => onApply(parseEditorDocument(next));
  const assign = (districtId?: string) => run(() => {
    if (shape?.kind === 'land') apply({...doc, areas: doc.areas?.map(a => a.id === shape.id ? {...a, districtId} : a)});
    else if (shape?.kind === 'lot') apply({...doc, lots: doc.lots?.map(l => l.id === shape.id ? {...l, districtId} : l)});
    else if (object) apply({...doc, objects: doc.objects.map(o => o.id === object.id ? {...o, districtId} : o)});
    else if (road) apply({...doc, roads: doc.roads?.map(r => r.id === road.id ? {...r, districtId} : r)});
  });
  const updatePolygon = (points: EditorRoad['points']) => run(() => {
    if (shape?.kind === 'land') apply({...doc, areas: doc.areas?.map(a => a.id === shape.id ? {...a, ...polygonBounds(points), points} : a)});
    else if (shape) apply({...doc, lots: doc.lots?.map(l => l.id === shape.id ? {...l, points} : l)});
  });
  return <section className={styles.cityTools} aria-label="City construction tools">
    <h2>City construction</h2>
    <details><summary>Districts</summary>
      <label className={styles.field}>Editing district<select aria-label="Editing district" value={district ?? ''} onChange={e => onDistrict(e.target.value || null)}><option value="">All districts</option>{doc.districts?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <p>Isolate a neighborhood while editing. Other terrain stays visible for context. New items join the active district.</p>
      <label className={styles.field}>District name<input value={name} maxLength={80} onChange={e => setName(e.target.value)} /></label>
      <button disabled={!ready || !name.trim()} onClick={() => run(() => {const id = uid('district'); apply({...doc,districts:[...(doc.districts??[]),{id,name:name.trim()}]}); onDistrict(id);})}>Create district</button>
      {district && <div className={styles.row}><button onClick={() => run(() => apply({...doc,districts:doc.districts?.map(d=>d.id===district?{...d,name:name.trim()}:d)}))}>Rename</button><button onClick={() => run(() => {const clear = <T extends {districtId?:string},>(item:T):T => item.districtId===district?{...item,districtId:undefined}:item; apply({...doc,districts:doc.districts?.filter(d=>d.id!==district),objects:doc.objects.map(clear),roads:doc.roads?.map(clear),areas:doc.areas?.map(clear),lots:doc.lots?.map(clear)});onDistrict(null);})}>Remove district</button></div>}
      {selectedEntity && <label className={styles.field}>Selected item’s district<select aria-label="Selected item district" value={selectedEntity.districtId ?? ''} onChange={e=>assign(e.target.value||undefined)}><option value="">Unassigned</option>{doc.districts?.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}
    </details>
    <details open={!!shape}><summary>Land &amp; building lots</summary>
      <p>Draw land or a lot in the toolbar. Click corners, then Enter. Select a shape below to drag its vertices. Lots are planning guides for placing buildings.</p>
      <div className={styles.shapeList}>{doc.areas?.filter(a=>!district||a.districtId===district).map(a=><button key={a.id} aria-pressed={shape?.id===a.id&&shape.kind==='land'} onClick={()=>onShape({kind:'land',id:a.id})}>Land · {a.name}</button>)}{doc.lots?.filter(l=>!district||l.districtId===district).map(l=><button key={l.id} aria-pressed={shape?.id===l.id&&shape.kind==='lot'} onClick={()=>onShape({kind:'lot',id:l.id})}>Lot · {l.name}</button>)}</div>
      {polygon && shape && <>
        <label className={styles.field}>Shape name<input key={polygon.id+polygon.name} defaultValue={polygon.name} maxLength={80} onBlur={e=>run(()=>shape.kind==='land'?apply({...doc,areas:doc.areas?.map(a=>a.id===shape.id?{...a,name:e.target.value}:a)}):apply({...doc,lots:doc.lots?.map(l=>l.id===shape.id?{...l,name:e.target.value}:l)}))}/></label>
        {!polygon.points && 'minX' in polygon && <button onClick={()=>updatePolygon([{x:polygon.minX,z:polygon.minZ},{x:polygon.maxX,z:polygon.minZ},{x:polygon.maxX,z:polygon.maxZ},{x:polygon.minX,z:polygon.maxZ}])}>Edit rectangular boundary as polygon</button>}
        {polygon.points && <div className={styles.roadPoints}>{polygon.points.map((point,index)=><div key={index}><span>{index+1}</span>{(['x','z'] as const).map(axis=><label key={axis}>{axis.toUpperCase()}<input key={polygon.id+index+axis+point[axis]} aria-label={`Shape point ${index+1} ${axis}`} type="number" defaultValue={point[axis]} onBlur={e=>updatePolygon(polygon.points!.map((p,i)=>i===index?{...p,[axis]:Number(e.target.value)}:p))}/></label>)}<button aria-label={`Remove shape point ${index+1}`} disabled={polygon.points!.length<=3} onClick={()=>updatePolygon(polygon.points!.filter((_,i)=>i!==index))}>×</button></div>)}</div>}
        {polygon.points && <button disabled={polygon.points.length>=100} onClick={()=>{const p=polygon.points!,a=p[p.length-1],b=p[0];updatePolygon([...p,{x:(a.x+b.x)/2,z:(a.z+b.z)/2}]);}}>Add boundary vertex</button>}
        <div className={styles.row}><button onClick={()=>{const p=polygon.points??[];if(p.length)setPlacement(v=>({...v,x:p.reduce((s,a)=>s+a.x,0)/p.length,z:p.reduce((s,a)=>s+a.z,0)/p.length}));}}>Use as placement centre</button><button className={styles.danger} disabled={shape.kind==='land'&&(doc.areas?.length??0)<=1} onClick={()=>run(()=>{apply(shape.kind==='land'?{...doc,areas:doc.areas?.filter(a=>a.id!==shape.id)}:{...doc,lots:doc.lots?.filter(l=>l.id!==shape.id)});onShape(null);})}>Delete shape</button></div>
      </>}
    </details>
    <details><summary>Roundabouts &amp; placement</summary>
      <div className={styles.coordinates}>{(['x','z','angle'] as const).map(key=><label key={key}>{key==='angle'?'Angle °':key.toUpperCase()}<input aria-label={'Placement '+key} type="number" value={placement[key]} onChange={e=>setPlacement({...placement,[key]:Number(e.target.value)})}/></label>)}</div>
      <label className={styles.field}>Roundabout radius · m<input type="number" min={8} max={200} value={placement.radius} onChange={e=>setPlacement({...placement,radius:Number(e.target.value)})}/></label>
      <label className={styles.field}>Road width · m<input type="number" min={2} max={30} value={placement.width} onChange={e=>setPlacement({...placement,width:Number(e.target.value)})}/></label>
      <button disabled={!ready} onClick={()=>run(()=>{const road={...createRoundaboutRoad(uid('roundabout'),placement,placement.radius,placement.width),districtId:district??undefined};apply({...doc,roads:[...(doc.roads??[]),road]});onSelect('road:'+road.id);onStatus('Roundabout added. Draw connecting streets with Snap enabled.');})}>Add roundabout</button>
    </details>
    <details><summary>Building groups &amp; prefabs</summary>
      <p>Choose existing objects to capture a reusable group. Copies retain their materials, models and relative positions.</p>
      <input aria-label="Find group objects" placeholder="Find group objects" value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className={styles.groupList}>{doc.objects.filter(o=>(!district||o.districtId===district)&&(o.id+' '+o.sourceId).toLowerCase().includes(search.toLowerCase())).map(o=><label key={o.id}><input type="checkbox" checked={members.includes(o.id)} onChange={e=>setMembers(e.target.checked?[...members,o.id]:members.filter(id=>id!==o.id))}/>{o.sourceId} <small>{o.id}</small></label>)}</div>
      <label className={styles.field}>Prefab name<input value={groupName} maxLength={80} onChange={e=>setGroupName(e.target.value)}/></label>
      <button disabled={!ready||!members.length} onClick={()=>run(()=>{const p=captureEditorPrefab(uid('prefab'),groupName.trim(),doc.objects.filter(o=>members.includes(o.id)));apply({...doc,prefabs:[...(doc.prefabs??[]),p]});setPrefabId(p.id);onStatus('Prefab saved in the scene. Set placement coordinates, then place copies.');})}>Capture group ({members.length})</button>
      <label className={styles.field}>Saved prefab<select aria-label="Saved prefab" value={prefab?.id??''} onChange={e=>setPrefabId(e.target.value)}><option value="" disabled>Choose a prefab</option>{doc.prefabs?.map(p=><option key={p.id} value={p.id}>{p.name} · {p.objects.length} objects</option>)}</select></label>
      <button disabled={!prefab||!ready} onClick={()=>run(()=>{if(!prefab)return;apply(placeEditorPrefab(doc,prefab,{...placement,y:0},placement.angle*Math.PI/180,uid('group'),district??undefined));onStatus('Prefab placed. Each object can be edited; Undo removes the entire placement.');})}>Place prefab at placement centre</button>
      <button disabled={!prefab} onClick={()=>run(()=>apply({...doc,prefabs:doc.prefabs?.filter(p=>p.id!==prefab?.id)}))}>Remove saved prefab</button>
    </details>
    <details><summary>Landmarks</summary><p>Add a monument, building, or imported GLB from the asset library, then mark it as a landmark.</p>
      {object&&<label className={styles.check}><input type="checkbox" checked={object.landmark??false} onChange={e=>run(()=>apply({...doc,objects:doc.objects.map(o=>o.id===object.id?{...o,landmark:e.target.checked}:o)}))}/>Mark selected as landmark</label>}
      <div className={styles.shapeList}>{doc.objects.filter(o=>o.landmark&&(!district||o.districtId===district)).map(o=><button key={o.id} onClick={()=>onSelect(o.id)}>{o.sourceId} · {o.id}</button>)}</div>
    </details>
  </section>;
}
