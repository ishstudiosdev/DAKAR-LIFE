"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CITY_BASE_BUILDINGS, createDefaultEditorDocument, normalizeEditorDocument } from "@/lib/dakar-city-layout";
import { isOriginalDakarMap, type EditorDocument, type EditorObject, type EditorRoad, type EditorSurface, type EditorSurfaceRole, parseEditorDocument, duplicateEditorMap, appendEditorArea, editorMapBounds, smoothEditorRoad } from "@/lib/dakar-editor-data";
import { CITY_PROFILES, cityProfile, type CityKey } from "@/lib/dakar-city-profiles";
import { createEditorScene } from "@/lib/dakar-editor-scene";
import { editorGroundHeight } from "@/lib/dakar-editor-terrain";
import { FURNITURE_CATALOG } from "@/lib/furniture-catalog";
import { VILLAGE_ASSETS } from '@/lib/senegal-village-catalog';
import type { ImportedMapAsset } from "@/lib/dakar-editor-asset-import";
import styles from "./dakar-map-editor.module.css";
import EditorHoverHelp from "./editor-hover-help";
import {useEditorSync} from './use-editor-sync';
import DakarCityTools, { type PolygonSelection } from './dakar-city-tools';
import { polygonBounds } from '@/lib/dakar-editor-data';

const DakarEditorCodex = dynamic(() => import("./dakar-editor-codex"), { ssr: false });
const MapAssetImporter = dynamic(() => import("./map-asset-importer"), { ssr: false });
type Mode = "translate" | "rotate" | "scale";
type RoadMode = "select" | "draw" | "points";
type Direction = "east" | "west" | "north" | "south";
const props = ["coastal-lighthouse", "coastal-renaissance", "coastal-campus", "coastal-square", "bench", "lamp", "planter", "tree", "bush", "pole", "bus-stop", "street-art", "rail", "bin", "crossing", "manhole", "seawall", "cable", "monument", "rapide", "river-bridge", "river-channel", "garden-compound", "coastal-tree", "fan-palm", "flower-planter", "shade-pergola", "market-kiosk", "city-plaza", "garden-path"];
const templates = [...CITY_BASE_BUILDINGS.map(b => ({ id: b.id, name: b.name })), ...VILLAGE_ASSETS, ...FURNITURE_CATALOG.map(item => ({id:'furniture:'+item.id,name:item.name})), ...props.map(id => ({ id: "prop:" + id, name: id === "rapide" ? "Car rapide" : id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ") }))];
const templateNames = new Map(templates.map(t => [t.id, t.name]));
const nameOf = (id: string):string => id.startsWith('partner:') ? nameOf(id.slice(8)) : templateNames.get(id) ?? (id === 'prop:renaissance-park' ? 'Renaissance Park' : id === "prop:imported" ? "Imported GLB" : id.replace(/^prop:/,'').replaceAll('-',' '));
const objectName = (object: EditorObject) => object.assetUrl && object.sourceId === "prop:imported" ? object.assetUrl.split("/").pop()!.replace(/^[0-9a-f-]{36}-/i, "").replace(/\.glb$/i, "").replace(/-/g, " ") : nameOf(object.sourceId);
const roadName = (id: string) => id.replace(/[_-]/g, " ").replace(/^./, character => character.toUpperCase());
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const newId = (prefix: string) => prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);

export default function DakarMapEditor({ city = "dakar" }: { city?: CityKey }) {
  useEffect(() => {
    // These two map slots were explicitly retired; preserve all remaining drafts.
    try { for (const key of ['dakarlife-topoexport-scene-v1','dakarlife-topoexport-0e170d-scene-v1']) localStorage.removeItem(key); } catch {}
  }, []);
  const profile = cityProfile(city);
  const normalize = useCallback((input: EditorDocument): EditorDocument => {
    if ((input.cityId ?? "dakar") !== city) throw new Error("This scene belongs to another city. Open that city's editor to import it.");
    return city === "dakar" ? normalizeEditorDocument(input) : parseEditorDocument(input);
  }, [city]);
  const [document, setDocument] = useState<EditorDocument>(() => city === "dakar" ? createDefaultEditorDocument() : { version: 1, cityId: city, environmentVersion: 1, objects: [], roads: [], areas: [] });
  const documentRef = useRef(document);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [mode, setMode] = useState<Mode>("translate");
  const [roadMode, setRoadMode] = useState<RoadMode>("select");
  const roadModeRef = useRef<RoadMode>(roadMode); roadModeRef.current = roadMode;
  const [roadWidth, setRoadWidth] = useState(8);
  const [polygonMode, setPolygonMode] = useState<'land'|'lot'|null>(null);
  const polygonModeRef = useRef(polygonMode); polygonModeRef.current = polygonMode;
  const [shape, setShape] = useState<PolygonSelection>(null);
  const shapeRef = useRef(shape); shapeRef.current = shape;
  const [district, setDistrict] = useState<string|null>(null);
  const districtRef = useRef(district); districtRef.current = district;
  const [curvedRoad, setCurvedRoad] = useState(false);
  const curvedRoadRef = useRef(curvedRoad); curvedRoadRef.current = curvedRoad;
  const [snap, setSnap] = useState(true);
  const [query, setQuery] = useState("");
  const [templateId, setTemplateId] = useState("prop:bench");
  const [status, setStatus] = useState("Loading city and textures…");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [textureUploading, setTextureUploading] = useState(false);
  const [surfaceUploading, setSurfaceUploading] = useState(false);
  const [surfaceAreaId, setSurfaceAreaId] = useState('dakar-original');
  const [surfaceRole, setSurfaceRole] = useState<EditorSurfaceRole>('paving');
  const [assetImportOpen, setAssetImportOpen] = useState(false);
  const [droppedAssets, setDroppedAssets] = useState<File[]>([]);
  const [assetDrag, setAssetDrag] = useState(false);
  const assetDragDepth = useRef(0);
  const [codexOpen, setCodexOpen] = useState(false);
  const [mapMenuOpen, setMapMenuOpen] = useState(false);
  const [direction, setDirection] = useState<Direction>("east");
  const [historyCounts, setHistoryCounts] = useState([0, 0]);
  const history = useRef<{ past: EditorDocument[]; future: EditorDocument[] }>({ past: [], future: [] });
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof createEditorScene> | null>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const textureInput = useRef<HTMLInputElement>(null);
  const surfaceInput = useRef<HTMLInputElement>(null);
  const surfaceArea = document.areas?.find(area => area.id === surfaceAreaId) ?? document.areas?.[0];
  const areaSurface = surfaceArea?.surfaces?.[surfaceRole];
  const selected = document.objects.find(object => object.id === selectedId);
  const selectedRoad = selectedId?.startsWith("road:") ? document.roads?.find(road => road.id === selectedId.slice(5)) : undefined;
  const bounds = useMemo(() => editorMapBounds(document), [document]);

  const select = useCallback((id: string | null) => {
    setShape(null); setPolygonMode(null); engine.current?.setPolygonMode(null); engine.current?.selectPolygon(null, null);
    selectedRef.current = id; setSelectedId(id); engine.current?.select(id);
    setRoadMode(id?.startsWith("road:") ? "points" : "select");
  }, []);
  const apply = useCallback((next: EditorDocument, remember = true) => {
    if ((next.cityId ?? "dakar") !== city) { setStatus("This change belongs to another city and was not applied."); return false; }
    try { next = parseEditorDocument(next); } catch (error) { setStatus(error instanceof Error ? error.message : 'Invalid scene change.'); return false; }
    if (JSON.stringify(next) === JSON.stringify(documentRef.current)) return true;
    if (remember) { history.current.past.push(copy(documentRef.current)); history.current.past = history.current.past.slice(-80); history.current.future = []; }
    documentRef.current = next; setDocument(next); engine.current?.setDocument(next);
    const id = selectedRef.current;
    if (id && !(id.startsWith("road:") ? next.roads?.some(road => road.id === id.slice(5)) : next.objects.some(object => object.id === id))) select(null);
    try { localStorage.setItem(profile.storageKey, JSON.stringify(next)); setStatus("Browser draft saved. Save to project when ready."); }
    catch { setStatus("Browser storage is full. Export your scene or save to project."); }
    setHistoryCounts([history.current.past.length, history.current.future.length]);
    return true;
  }, [select, profile.storageKey, city]);
  const sharedSync = useEditorSync(city, ready, document, selectedId, apply, select);
  const updateObject = useCallback((id: string, values: Partial<EditorObject>) => {
    apply({ ...documentRef.current, objects: documentRef.current.objects.map(object => object.id === id ? { ...object, ...values } : object) });
  }, [apply]);
  const updateRoad = useCallback((id: string, values: Partial<EditorRoad>) => {
    apply({ ...documentRef.current, roads: documentRef.current.roads?.map(road => road.id === id ? { ...road, ...values } : road) });
  }, [apply]);
  function updateAreaSurface(areaId: string, role: EditorSurfaceRole, values?: Partial<EditorSurface>) {
    apply({ ...documentRef.current, areas: documentRef.current.areas?.map(area => {
      if (area.id !== areaId) return area;
      const surfaces = { ...area.surfaces };
      if (values === undefined) delete surfaces[role];
      else surfaces[role] = { ...surfaces[role], ...values };
      return { ...area, surfaces };
    }) });
  }
  const commitRoads = useCallback((roads: EditorRoad[]) => {
    if (roadModeRef.current === 'draw') roads = roads.map(road => documentRef.current.roads?.some(r => r.id === road.id) ? road : {...road, districtId: districtRef.current ?? undefined, points: curvedRoadRef.current ? smoothEditorRoad(road.points) : road.points});
    if (!apply({ ...documentRef.current, roads })) throw new Error('Could not save road. Check the point and road limits.');
    if (roadModeRef.current === "draw") { setRoadMode("select"); setStatus("Road added. Select it to change its width or drag its points."); }
  }, [apply]);
  const selectShape = useCallback((next: PolygonSelection) => {
    selectedRef.current = null; setSelectedId(null); setRoadMode('select'); setShape(next);
    setPolygonMode(null); engine.current?.setPolygonMode(null);
    engine.current?.selectPolygon(next?.kind ?? null, next?.id ?? null);
  }, []);
  const createPolygon = useCallback((kind: 'land'|'lot', points: EditorRoad['points']) => {
    const id = newId(kind), item = {id, name: kind === 'land' ? 'Coastal land' : 'Building lot', points, districtId: districtRef.current ?? undefined};
    const current = documentRef.current;
    if (!apply(kind === 'land' ? {...current, areas: [...(current.areas??[]), {...item,...polygonBounds(points),kind:'blank'}]} : {...current,lots:[...(current.lots??[]),item]})) throw new Error('Could not save polygon. Check the shape and area limits.');
    selectShape({kind,id});
  }, [apply, selectShape]);
  const changePolygon = useCallback((kind: 'land'|'lot', id: string, points: EditorRoad['points']) => {
    const current = documentRef.current;
    if (!apply(kind === 'land' ? {...current,areas:current.areas?.map(a=>a.id===id?{...a,points,...polygonBounds(points)}:a)} : {...current,lots:current.lots?.map(l=>l.id===id?{...l,points}:l)})) throw new Error('Invalid polygon edit. The original boundary is preserved.');
  }, [apply]);
  const undo = useCallback(() => {
    const previous = history.current.past.pop(); if (!previous) return;
    history.current.future.push(copy(documentRef.current)); apply(previous, false);
  }, [apply]);
  const redo = useCallback(() => {
    const next = history.current.future.pop(); if (!next) return;
    history.current.past.push(copy(documentRef.current)); apply(next, false);
  }, [apply]);
  const remove = useCallback(() => {
    const polygon = shapeRef.current;
    if (polygon) { const current=documentRef.current; if(polygon.kind==='land'&&(current.areas?.length??0)<=1){setStatus('Keep at least one land area.');return;} apply(polygon.kind==='land'?{...current,areas:current.areas?.filter(a=>a.id!==polygon.id)}:{...current,lots:current.lots?.filter(l=>l.id!==polygon.id)});selectShape(null);return; }
    const id = selectedRef.current; if (!id) return;
    if (id.startsWith("road:")) apply({ ...documentRef.current, roads: documentRef.current.roads?.filter(road => road.id !== id.slice(5)) });
    else apply({ ...documentRef.current, objects: documentRef.current.objects.filter(object => object.id !== id) });
  }, [apply, selectShape]);
  const duplicate = useCallback(() => {
    const id = selectedRef.current;
    if (id?.startsWith("road:")) {
      const source = documentRef.current.roads?.find(road => road.id === id.slice(5)); if (!source) return;
      const road = { ...copy(source), id: newId("road"), points: source.points.map(point => ({ x: point.x + 3, z: point.z + 3 })) };
      apply({ ...documentRef.current, roads: [...documentRef.current.roads!, road] }); select("road:" + road.id); return;
    }
    const source = documentRef.current.objects.find(object => object.id === id); if (!source) return;
    const next = copy(source); next.id = newId("copy"); next.position[0] += 3; next.position[2] += 3;
    next.position[1] += editorGroundHeight(documentRef.current, next.position[0], next.position[2]) - editorGroundHeight(documentRef.current, source.position[0], source.position[2]);
    apply({ ...documentRef.current, objects: [...documentRef.current.objects, next] }); select(next.id);
  }, [apply, select]);

  useEffect(() => {
    if (!host.current) return;
    let cancelled = false;
    let scene: ReturnType<typeof createEditorScene>;
    try { scene = createEditorScene(host.current, id => { selectedRef.current = id; setSelectedId(id); setShape(null); setRoadMode(id?.startsWith("road:") ? "points" : "select"); }, updateObject, setStatus, commitRoads, {onPolygonCreate:createPolygon,onPolygonChange:changePolygon,onSelectPolygon:(kind,id)=>{selectedRef.current=null;setSelectedId(null);setShape({kind,id});setRoadMode('select');},onPolygonCancel:()=>setPolygonMode(null)}); }
    catch (error) { setStatus("Could not initialize 3D: " + (error instanceof Error ? error.message : String(error))); return; }
    engine.current = scene;
    setReady(false);
    scene.setSnap(true);
    const openingUrl = new URL(window.location.href);
    const openProject = openingUrl.searchParams.get('load') === 'project';
    const loadDocument = async () => {
      let initial: EditorDocument | undefined;
      try {
        const saved = localStorage.getItem(profile.storageKey);
        if (saved) initial = normalize(parseEditorDocument(saved));
      } catch { if (!cancelled) setStatus("The browser draft could not be read. Loading the saved project map."); }
      const previousDraft = initial;
      if (!initial || openProject) {
        try {
          const response = await fetch(profile.apiUrl, { cache: "no-store" });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not load this city.");
          initial = normalize(parseEditorDocument(result.document));
        } catch (error) {
          if (city !== "dakar") throw error;
          initial = createDefaultEditorDocument();
        }
      }
      if (!cancelled) {
        if(openProject){
          if(previousDraft&&JSON.stringify(previousDraft)!==JSON.stringify(initial)){
            history.current.past.push(copy(previousDraft));history.current.future=[];
            setHistoryCounts([history.current.past.length,0]);
            try{localStorage.setItem(profile.storageKey+'.before-project-load',JSON.stringify(previousDraft));}catch{}
          }
          try{localStorage.setItem(profile.storageKey,JSON.stringify(initial));}catch{}
        }
        documentRef.current = initial; setDocument(initial); scene.setDocument(initial);
        const focus=openingUrl.searchParams.get('focus');
        if(focus&&initial.areas?.some(a=>a.id===focus)){scene.selectPolygon('land',focus);scene.focus();scene.selectPolygon(null,null);}
        if(openProject||focus){openingUrl.searchParams.delete('load');openingUrl.searchParams.delete('focus');window.history.replaceState(window.history.state,'',openingUrl.pathname+openingUrl.search+openingUrl.hash);}
      }
    };
    Promise.all([scene.ready, loadDocument()]).then(() => {
      if (!cancelled) { setReady(true); setStatus(profile.name + " ready. Click an object or road to edit it."); }
    }).catch(error => { if (!cancelled) setStatus("Could not load the editor: " + (error instanceof Error ? error.message : String(error))); });
    return () => { cancelled = true; scene.dispose(); engine.current = null; };
  }, [updateObject, commitRoads, city, normalize, profile, createPolygon, changePolygon]);
  useEffect(() => {
    if(process.env.NODE_ENV==='production'&&new URLSearchParams(location.search).get('inspect')!=='1')return;
    const debug=window as typeof window&{__dakarMapEditor?:unknown};
    debug.__dakarMapEditor={diagnostics:()=>engine.current?.diagnostics(),document:()=>copy(documentRef.current),settled:()=>engine.current?.settled()};
    return()=>{delete debug.__dakarMapEditor;};
  },[]);
  useEffect(() => { engine.current?.setSuspended(assetImportOpen); }, [assetImportOpen]);
  useEffect(() => { engine.current?.setMode(mode); }, [mode]);
  useEffect(() => { engine.current?.setSnap(snap); }, [snap]);
  useEffect(() => { engine.current?.setRoadMode(roadMode); }, [roadMode]);
  useEffect(() => { engine.current?.setRoadWidth(roadWidth); }, [roadWidth]);
  useEffect(() => { engine.current?.setRoadPointLimit(curvedRoad ? 26 : 100); }, [curvedRoad]);
  useEffect(() => { engine.current?.setPolygonMode(polygonMode); }, [polygonMode]);
  useEffect(() => { engine.current?.setDistrict(district); }, [district]);
  useEffect(() => { if (district && !document.districts?.some(d=>d.id===district)) setDistrict(null); }, [district,document.districts]);
  useEffect(() => { if (shape && !(shape.kind==='land'?document.areas:document.lots)?.some(p=>p.id===shape.id)) selectShape(null); }, [shape,document.areas,document.lots,selectShape]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (assetImportOpen) return;
      const target = event.target as HTMLElement;
      if (target.closest("input,textarea,select,[contenteditable=true]")) return;
      const key = event.key.toLowerCase(); const modifier = event.ctrlKey || event.metaKey;
      if (polygonModeRef.current) return;
      if (roadModeRef.current === "draw") { if (key === "escape") { setRoadMode("select"); setStatus("Road drawing cancelled."); } return; }
      if (modifier && key === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      else if (modifier && key === "y") { event.preventDefault(); redo(); }
      else if (modifier && key === "d") { event.preventDefault(); duplicate(); }
      else if (key === "delete" || key === "backspace") { event.preventDefault(); remove(); }
      else if (!modifier && key === "w") setMode("translate");
      else if (!modifier && key === "e") setMode("rotate");
      else if (!modifier && key === "r") setMode("scale");
      else if (key === "f") engine.current?.focus();
      else if (key === "escape") select(null);
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, duplicate, remove, select, assetImportOpen]);

  async function saveProject() {
    setSaving(true);
    try {
      const response = await fetch(profile.apiUrl, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(documentRef.current) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Project save failed");
      setStatus("Saved to project. Reload the game preview to see your map.");
    } catch (error) { setStatus((error instanceof Error ? error.message : "Project save failed") + ". Your browser draft is still saved; Export JSON also keeps a copy."); }
    finally { setSaving(false); }
  }
  async function loadProject() {
    try {
      const response = await fetch(profile.apiUrl, {cache:'no-store'});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not load project.');
      apply(normalize(parseEditorDocument(result.document)));
      select(null); engine.current?.focus();
      setStatus('Project map loaded. Undo restores your previous browser draft.');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not load project.'); }
  }
  function placeObject(object: EditorObject) {
    object.districtId = districtRef.current ?? undefined;
    const anchor = documentRef.current.objects.find(item => item.id === selectedRef.current);
    const area = editorMapBounds(documentRef.current);
    object.position = anchor ? [anchor.position[0] + 5, anchor.position[1], anchor.position[2] + 5] : [(area.minX + area.maxX) / 2, 0, (area.minZ + area.maxZ) / 2];
    if (city !== "dakar") object.position[1] = editorGroundHeight(documentRef.current, object.position[0], object.position[2]);
    apply(parseEditorDocument({ ...documentRef.current, objects: [...documentRef.current.objects, object] })); select(object.id); engine.current?.focus();
  }
  function add() {
    try {
      const template = createDefaultEditorDocument().objects.find(object => object.sourceId === templateId);
      const object: EditorObject = template ? copy(template) : { id: "", sourceId: templateId, position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] };
      object.id = newId("added"); if(templateId === "prop:tree") object.scale=[5,5,5]; if(templateId === "prop:bush") object.scale=[.8,.8,.8]; placeObject(object);
    } catch (error) { setStatus("Could not add asset: " + (error instanceof Error ? error.message : String(error))); }
  }
  function openAssetImporter() { setDroppedAssets([]); setAssetImportOpen(true); }
  function placeImportedAsset(asset: ImportedMapAsset) {
    try {
      placeObject({ id: newId("imported"), sourceId: "prop:imported", assetUrl: asset.url, position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] });
      void engine.current?.settled().then(() => engine.current?.focus()).catch(() => setStatus("The asset was added to the draft but could not load. Check the model and try another import."));
      setStatus(asset.name + " added. Move, rotate or resize it, then Save to project.");
    } catch (error) { setStatus("Could not place asset: " + (error instanceof Error ? error.message : String(error))); }
  }
  function exportScene() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(documentRef.current, null, 2)], { type: "application/json" }));
    const link = window.document.createElement("a"); link.href = url; link.download = city + "-map.json"; link.click(); URL.revokeObjectURL(url); setStatus("Exported " + city + "-map.json.");
  }
  async function importScene(file?: File) {
    if (!file) return;
    try { apply(normalize(parseEditorDocument(await file.text()))); setStatus("Scene imported and saved as a browser draft."); }
    catch (error) { setStatus("Import failed: " + (error instanceof Error ? error.message : "Invalid scene file")); }
    if (importInput.current) importInput.current.value = "";
  }
  async function importTexture(file?: File) {
    const id=selectedRef.current;if(!file||!id)return;
    setTextureUploading(true);
    try{
      const form=new FormData();form.set("file",file);
      const response=await fetch("/api/dev/map/textures",{method:"POST",body:form});
      const result=await response.json().catch(()=>null);if(!response.ok)throw new Error(result?.error??"Texture import failed.");
      const object=documentRef.current.objects.find(item=>item.id===id);if(!object)throw new Error("The selected object is no longer on the map.");
      updateObject(id,{textureUrl:result.url,textureRepeat:object.textureRepeat??[1,1],textureRotation:object.textureRotation??0,textureFlipY:object.textureFlipY??false});
      setStatus(file.name+" applied. Adjust the tiling below, then Save to project.");
    }catch(error){setStatus("Texture import failed: "+(error instanceof Error?error.message:String(error)));}
    finally{setTextureUploading(false);if(textureInput.current)textureInput.current.value="";}
  }
  async function importAreaTexture(file?: File) {
    if (!file || !surfaceArea) return;
    const areaId = surfaceArea.id, role = surfaceRole;
    setSurfaceUploading(true);
    try {
      const form = new FormData(); form.set('file', file);
      const response = await fetch('/api/dev/map/textures', { method: 'POST', body: form });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error ?? 'Texture import failed.');
      if (!documentRef.current.areas?.some(area => area.id === areaId)) throw new Error('This area no longer exists.');
      updateAreaSurface(areaId, role, { textureUrl: result.url });
      setStatus(file.name + ' applied to the area. Save to project when ready.');
    } catch (error) { setStatus('Area texture import failed: ' + (error instanceof Error ? error.message : String(error))); }
    finally { setSurfaceUploading(false); if (surfaceInput.current) surfaceInput.current.value = ''; }
  }
  async function resetScene() {
    if (!window.confirm("Reset " + profile.name + " to its original imported layout? You can undo this.")) return;
    try {
      if (!profile.defaultUrl) { apply(createDefaultEditorDocument()); return; }
      const response = await fetch(profile.defaultUrl, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the original mapped layout.");
      apply(normalize(parseEditorDocument(await response.json())));
    } catch (error) { setStatus("Reset failed: " + (error instanceof Error ? error.message : String(error))); }
  }
  function growMap(duplicateMap: boolean) {
    try {
      apply(duplicateMap ? duplicateEditorMap(documentRef.current, direction) : appendEditorArea(documentRef.current, direction)); setMapMenuOpen(false); select(null); engine.current?.focus();
      setStatus(duplicateMap ? "Map duplicated to the " + direction + ". Copies are editable and can be undone." : "Blank land added to the " + direction + ". Draw roads and add assets to build it out.");
    } catch (error) { setStatus("Could not expand map: " + (error instanceof Error ? error.message : String(error))); }
  }
  function drawRoad() {
    if (roadMode === "draw") { setRoadMode("select"); setStatus("Road drawing cancelled."); }
    else { select(null); setRoadMode("draw"); setStatus("Click the ground to place road points. Enter finishes; Escape cancels."); }
  }
  const visibleObjects = useMemo(() => { const search = query.toLowerCase(); return document.objects.filter(object => (!district || object.districtId === district) && (objectName(object) + " " + object.id).toLowerCase().includes(search)); }, [document.objects, district, query]);
  const visibleRoads = useMemo(() => (document.roads ?? []).filter(road => (!district || road.districtId === district) && road.id.toLowerCase().includes(query.toLowerCase())), [document.roads, district, query]);

  return <EditorHoverHelp><main className={styles.editor} data-testid="map-editor"
    onDragEnter={event => { if (!assetImportOpen && Array.from(event.dataTransfer.types).includes("Files")) { event.preventDefault(); assetDragDepth.current++; setAssetDrag(true); } }}
    onDragOver={event => { if (Array.from(event.dataTransfer.types).includes("Files")) { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; } }}
    onDragLeave={() => { assetDragDepth.current = Math.max(0, assetDragDepth.current - 1); if (!assetDragDepth.current) setAssetDrag(false); }}
    onDrop={event => { event.preventDefault(); assetDragDepth.current = 0; setAssetDrag(false); if (!ready || assetImportOpen) return; const files = Array.from(event.dataTransfer.files); if (files.length) { setDroppedAssets(files); setAssetImportOpen(true); } }}>
    <header className={styles.header}>
      <div><strong>Dakar Life <span>Map editor</span></strong><small>{profile.name} / Developer workspace</small></div>
      <nav aria-label="Scene files">
        <button disabled={!ready} onClick={() => void loadProject()} data-testid="load-project">Load project</button>
        {sharedSync.conflict && <><button onClick={sharedSync.load} title="Load the shared draft. Undo restores this browser’s draft.">Load shared draft</button><button onClick={sharedSync.publish} title="Replace the shared draft with this browser’s current draft.">Share this draft</button></>}
        {Object.values(CITY_PROFILES).map(item => <a key={item.key} href={item.editorUrl} aria-current={city === item.key ? "page" : undefined}>{item.name}</a>)}
        <button onClick={undo} disabled={!historyCounts[0]} title="Undo (Ctrl Z)">Undo</button><button onClick={redo} disabled={!historyCounts[1]} title="Redo (Ctrl Y)">Redo</button>
        <button onClick={() => setMapMenuOpen(value => !value)} aria-expanded={mapMenuOpen} data-testid="map-menu-toggle">Map options</button>
        <button disabled={!ready} onClick={() => importInput.current?.click()}>Import JSON</button><button onClick={exportScene} disabled={!ready} data-testid="export-scene">Export JSON</button>
        <button disabled={!ready} onClick={openAssetImporter} data-testid="import-assets-button">Import assets</button>
        <button onClick={() => setCodexOpen(value => !value)} aria-pressed={codexOpen} disabled={!ready} data-testid="codex-toggle">Codex</button>
        <a href="/dev/furniture">Furniture studio</a><a href={profile.previewUrl} target="_blank" rel="noreferrer">Preview game ↗</a><button className={styles.primary} onClick={saveProject} disabled={saving || !ready} data-testid="save-project">{saving ? "Saving…" : "Save to project"}</button>
      </nav>
      {mapMenuOpen && <section className={styles.mapMenu} aria-label="Expand map" data-testid="map-menu"><strong>Build more city</strong><p>Current map: {Math.round(bounds.maxX - bounds.minX)} × {Math.round(bounds.maxZ - bounds.minZ)} metres</p><label htmlFor="map-direction">Add land toward<select id="map-direction" value={direction} onChange={event => setDirection(event.target.value as Direction)}>{(["east", "west", "north", "south"] as const).map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label><button onClick={() => growMap(false)} disabled={!ready} data-testid="extend-map">+ Add blank area</button><button onClick={() => growMap(true)} disabled={!ready} data-testid="duplicate-map">Duplicate whole map</button><small>Both actions keep the current city and support Undo.</small></section>}
    </header>
    <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={event => void importScene(event.target.files?.[0])} data-testid="import-scene" />
    <input ref={textureInput} type="file" accept=".png,image/png" hidden onChange={event => void importTexture(event.target.files?.[0])} data-testid="texture-file-input" />
    <input ref={surfaceInput} type="file" accept=".png,image/png" hidden onChange={event => void importAreaTexture(event.target.files?.[0])} data-testid="area-texture-file-input" />
    {assetImportOpen && <MapAssetImporter initialFiles={droppedAssets} onClose={() => setAssetImportOpen(false)} onPlace={placeImportedAsset} />}
    {assetDrag && <div className={styles.assetDropOverlay}>Drop models and their texture files to import</div>}
    <aside className={styles.library}>
      <h2>Objects <span>{document.objects.length}</span></h2><label className={styles.srOnly} htmlFor="object-search">Find an object or road</label><input id="object-search" placeholder="Find an object or road…" value={query} onChange={event => setQuery(event.target.value)} />
      <div className={styles.objects}>{visibleObjects.map(object => <button key={object.id} className={selectedId === object.id ? styles.selected : ""} onClick={() => select(object.id)} onDoubleClick={() => { select(object.id); engine.current?.focus(); }} data-testid={"object-" + object.id}><span>{objectName(object)}{object.hidden ? " · hidden" : ""}</span><small>{object.id}</small></button>)}{!visibleObjects.length && <p>No matching objects.</p>}</div>
      <div className={styles.roadLibrary}><h2>Roads <span>{document.roads?.length ?? 0}</span></h2><div>{visibleRoads.map(road => <button key={road.id} className={selectedId === "road:" + road.id ? styles.selected : ""} onClick={() => select("road:" + road.id)} onDoubleClick={() => { select("road:" + road.id); engine.current?.focus(); }} data-testid={"road-" + road.id}>{roadName(road.id)}<small>{road.width} m · {road.points.length} points</small></button>)}</div></div>
      <div className={styles.add}><label htmlFor="asset-template">Add an asset</label><select id="asset-template" value={templateId} onChange={event => setTemplateId(event.target.value)}>{templates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}</select><button onClick={add} disabled={!ready} data-testid="add-object">+ Add to map</button><button onClick={openAssetImporter} disabled={!ready} data-testid="import-glb-button">Import assets from computer…</button></div>
    </aside>
    <section className={styles.viewport} aria-label="3D map workspace">
      <div className={styles.tools} role="toolbar" aria-label="Map tools">
        {([["translate", "Move", "W"], ["rotate", "Rotate", "E"], ["scale", "Resize", "R"]] as const).map(([value, label, key]) => <button key={value} aria-pressed={mode === value && roadMode !== "draw"} onClick={() => { setMode(value); if (roadMode === "draw") setRoadMode("select"); }} data-testid={"tool-" + value}>{label} <kbd>{key}</kbd></button>)}
        <button onClick={() => engine.current?.focus()} disabled={!ready}>Focus <kbd>F</kbd></button><button onClick={event => { event.currentTarget.blur(); drawRoad(); }} aria-pressed={roadMode === "draw"} disabled={!ready} data-testid="draw-road">{roadMode === "draw" ? "Cancel drawing" : "Draw road"}</button>
        {roadMode === "draw" && <label className={styles.roadWidth}>Width <input aria-label="New road width" type="number" min={2} max={30} value={roadWidth} onChange={event => setRoadWidth(Math.max(2, Math.min(30, Number(event.target.value) || 2)))} /> m</label>}
        {isOriginalDakarMap(city)&&<><label><input type="checkbox" checked={curvedRoad} onChange={e=>setCurvedRoad(e.target.checked)}/>Curved road</label>{(['land','lot'] as const).map(kind=><button key={kind} disabled={!ready} aria-pressed={polygonMode===kind} onClick={e=>{e.currentTarget.blur();const next=polygonMode===kind?null:kind;select(null);setRoadMode('select');setPolygonMode(next);setStatus(next?'Click boundary corners, then Enter. Escape cancels.':'Drawing cancelled.');}} data-testid={'draw-'+kind}>Draw {kind}</button>)}</>}
        <label><input type="checkbox" checked={snap} onChange={event => setSnap(event.target.checked)} /> Snap</label>
        {isOriginalDakarMap(city) && <div className={styles.cameraTools} role="group" aria-label="Camera view">
          <button disabled={!ready} onClick={() => engine.current?.rotateCamera(-Math.PI / 4)} aria-label="Rotate camera left" title="Rotate camera left 45 degrees" data-testid="camera-left">↶ View</button>
          <button disabled={!ready} onClick={() => engine.current?.rotateCamera(Math.PI / 4)} aria-label="Rotate camera right" title="Rotate camera right 45 degrees" data-testid="camera-right">View ↷</button>
          <button disabled={!ready} onClick={() => engine.current?.setCameraView('top')} data-testid="camera-top">Top view</button>
          <button disabled={!ready} onClick={() => engine.current?.setCameraView('angled')} data-testid="camera-reset">Angled view</button>
        </div>}
      </div>
      <div ref={host} className={styles.canvas} data-testid="editor-canvas" />{!ready && <div className={styles.loading}>Loading the city…</div>}
      <p className={styles.canvasHelp}>{polygonMode ? 'Click boundary corners · Enter: finish polygon · Escape: cancel' : roadMode === "draw" ? "Click ground: add point · Enter: finish road · Escape: cancel" : selectedRoad ? "Drag the road's points to reshape it · Change width in Road properties" : "Click: select · Drag handles: transform · Right drag: orbit · Wheel: zoom · Middle drag: pan"}</p>
      {codexOpen && <DakarEditorCodex document={document} selectedId={selectedId} onApply={apply} onClose={() => setCodexOpen(false)} />}
    </section>
    <aside className={styles.inspector}>
      {isOriginalDakarMap(city)&&<DakarCityTools document={document} ready={ready} selectedId={selectedId} shape={shape} district={district} onDistrict={id=>{select(null);setDistrict(id);}} onApply={apply} onStatus={setStatus} onShape={selectShape} onSelect={select}/>}
      <h2>{selectedRoad ? "Road properties" : selected ? "Object properties" : "Your workspace"}</h2>
      {selectedRoad ? <>
        <h3>{roadName(selectedRoad.id)}</h3><p className={styles.identity}>{selectedRoad.id}</p><p className={styles.note}>Drag a road point in the map to reshape the street. Each change can be undone.</p>
        <div className={styles.row}><button onClick={duplicate} data-testid="duplicate-road">Duplicate</button><button onClick={remove} className={styles.danger} data-testid="delete-road">Delete road</button></div>
        <label className={styles.field}>Width · metres<input type="number" min={2} max={30} step={1} value={selectedRoad.width} onChange={event => { const width = Number(event.target.value); if (Number.isFinite(width)) updateRoad(selectedRoad.id, { width: Math.max(2, Math.min(30, width)) }); }} data-testid="road-width" /></label>
        <label className={styles.field}>Road surface<select value={selectedRoad.surface ?? 'paved'} title="Dirt lanes have earth shoulders, without painted lines or raised curbs." onChange={event=>updateRoad(selectedRoad.id,{surface:event.target.value as EditorRoad['surface']})}><option value="paved">Paved street</option><option value="dirt">Dirt lane</option></select></label>
        {isOriginalDakarMap(city) && selectedRoad.surface!=='dirt' && <label className={styles.field}>Sidewalk width · metres<input type="number" min={2} max={10} step={.5} value={selectedRoad.sidewalkWidth ?? 4} onChange={event => { const width = Number(event.target.value); if (Number.isFinite(width)) updateRoad(selectedRoad.id, { sidewalkWidth: Math.max(2, Math.min(10, width)) }); }} data-testid="sidewalk-width" /></label>}
        <label className={styles.field}>Street type<select value={selectedRoad.kind} onChange={event => updateRoad(selectedRoad.id, { kind: event.target.value as EditorRoad["kind"] })}><option value="local">Local street</option><option value="arterial">Main road</option></select></label>
        <button className={styles.fullWidth} disabled={selectedRoad.points.length < 3 || selectedRoad.points.length > 26} onClick={() => { updateRoad(selectedRoad.id, {points: smoothEditorRoad(selectedRoad.points)}); setStatus("Road corners rounded. Undo restores the original points."); }} data-testid="smooth-road">Round road corners</button>
        <h2>Shape points</h2><div className={styles.roadPoints}>{selectedRoad.points.map((point, index) => <div key={index}><span>{index + 1}</span>{(["x", "z"] as const).map(axis => <label key={axis}>{axis.toUpperCase()}<input aria-label={"Road point " + (index + 1) + " " + axis.toUpperCase()} type="number" step={1} min={-2000} max={2000} value={Number(point[axis].toFixed(2))} onChange={event => { const value = Number(event.target.value); if (!Number.isFinite(value)) return; updateRoad(selectedRoad.id, { points: selectedRoad.points.map((item, itemIndex) => itemIndex === index ? { ...item, [axis]: Math.max(-2000, Math.min(2000, value)) } : item) }); }} /></label>)}<button aria-label={"Remove road point " + (index + 1)} disabled={selectedRoad.points.length <= 2} onClick={() => updateRoad(selectedRoad.id, { points: selectedRoad.points.filter((_, itemIndex) => itemIndex !== index) })}>×</button></div>)}</div>
        <button className={styles.fullWidth} disabled={selectedRoad.points.length >= 100} onClick={() => { const last = selectedRoad.points[selectedRoad.points.length - 1]; updateRoad(selectedRoad.id, { points: [...selectedRoad.points, { x: Math.min(2000, last.x + 5), z: last.z }] }); }} data-testid="add-road-point">+ Add shape point</button>
      </> : selected ? <>
        <h3>{objectName(selected)}</h3><p className={styles.identity}>{selected.id}</p>{CITY_BASE_BUILDINGS.some(building => building.id === selected.id) && <p className={styles.note}>Business identity stays attached when you move or replace this building.</p>}
        <div className={styles.row}><button onClick={duplicate} data-testid="duplicate-object">Duplicate</button><button onClick={remove} className={styles.danger} data-testid="delete-object">Delete</button></div>
        {([["position", "Position · metres"], ["rotation", "Rotation · degrees"], ["scale", "Size · multiplier"]] as const).map(([field, label]) => <fieldset key={selected.id + "-" + field}><legend>{label}</legend><div className={styles.coordinates}>{["X", "Y", "Z"].map((axis, index) => <label key={axis}>{axis}<input aria-label={label + " " + axis} type="number" step={field === "rotation" ? 15 : .1} min={field === "scale" ? .05 : undefined} max={field === "scale" ? 20 : undefined} value={Number((selected[field][index] * (field === "rotation" ? 180 / Math.PI : 1)).toFixed(3))} onChange={event => { const number = Number(event.target.value); if (!Number.isFinite(number)) return; const values = [...selected[field]] as [number, number, number]; values[index] = field === "rotation" ? number * Math.PI / 180 : field === "scale" ? Math.max(.05, Math.min(20, number)) : Math.max(-2000, Math.min(2000, number)); if (field === "position" && index !== 1) values[1] += editorGroundHeight(documentRef.current, values[0], values[2]) - editorGroundHeight(documentRef.current, selected.position[0], selected.position[2]); updateObject(selected.id, { [field]: values }); }} data-testid={field + "-" + axis.toLowerCase()} /></label>)}</div></fieldset>)}
        <label className={styles.field}>Replace appearance<select value={selected.sourceId} onChange={event => updateObject(selected.id, { sourceId: event.target.value, assetUrl: undefined })} data-testid="replace-asset">{!templates.some(template => template.id === selected.sourceId) && <option value={selected.sourceId}>{objectName(selected)}</option>}{templates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}</select></label>
        <label className={styles.field}>Custom GLB path<input key={selected.id + "-" + (selected.assetUrl ?? "url")} defaultValue={selected.assetUrl ?? ""} placeholder="/models/example.glb" onBlur={event => { const value = event.target.value.trim(); if (value && (!/^\/models\/[a-zA-Z0-9_./-]+\.glb$/.test(value) || value.includes(".."))) { setStatus("Use a project GLB path such as /models/example.glb."); return; } updateObject(selected.id, { assetUrl: value || undefined }); }} data-testid="asset-url" /></label>
        <label className={styles.color}>Color<input type="color" value={selected.color ?? CITY_BASE_BUILDINGS.find(building => building.id === selected.sourceId)?.wall ?? "#d9c495"} onChange={event => updateObject(selected.id, { color: event.target.value })} data-testid="object-color" /><button onClick={() => updateObject(selected.id, { color: undefined })}>Reset</button></label><label className={styles.check}><input type="checkbox" checked={!selected.hidden} onChange={event => updateObject(selected.id, { hidden: !event.target.checked })} data-testid="object-visible" /> Visible in game</label>
        <section className={styles.texturePanel} aria-label="Surface texture"><div className={styles.textureHeading}><div><strong>Surface texture</strong><small>PNG · up to 8 MB</small></div><button disabled={textureUploading} onClick={() => textureInput.current?.click()} data-testid="choose-texture">{textureUploading?"Importing…":selected.textureUrl?"Replace PNG":"Choose PNG"}</button></div>
          {selected.textureUrl?<><div className={styles.texturePreview}><img src={selected.textureUrl} alt="Selected surface texture"/><span>{selected.textureUrl.split("/").pop()?.replace(/^[0-9a-f-]{36}-/i,"").replace(/\.png$/i,"")}</span></div>
            <fieldset><legend>Tile texture</legend><div className={styles.coordinates}>{(["U","V"] as const).map((axis,index)=><label key={axis}>{axis}<input aria-label={"Texture repeat "+axis} type="number" min={.05} max={100} step={.25} value={(selected.textureRepeat??[1,1])[index]} onChange={event=>{const value=Number(event.target.value);if(!Number.isFinite(value))return;const repeat=[...(selected.textureRepeat??[1,1])] as [number,number];repeat[index]=Math.max(.05,Math.min(100,value));updateObject(selected.id,{textureRepeat:repeat});}} data-testid={"texture-repeat-"+axis.toLowerCase()}/></label>)}</div></fieldset>
            <label className={styles.field}>Texture rotation · degrees<input aria-label="Texture rotation degrees" type="number" step={15} value={Number(((selected.textureRotation??0)*180/Math.PI).toFixed(2))} onChange={event=>{const value=Number(event.target.value);if(Number.isFinite(value))updateObject(selected.id,{textureRotation:value*Math.PI/180});}} data-testid="texture-rotation"/></label>
            <label className={styles.check}><input type="checkbox" checked={selected.textureFlipY??false} onChange={event=>updateObject(selected.id,{textureFlipY:event.target.checked})} data-testid="texture-flip-y"/> Flip vertically</label>
            <button className={styles.fullWidth} onClick={()=>updateObject(selected.id,{textureUrl:undefined,textureRepeat:undefined,textureRotation:undefined,textureFlipY:undefined})} data-testid="remove-texture">Remove texture</button></>:<p>Applies one PNG across this object’s UV mapped surfaces. Tiling lets you tune bricks, fabric, signs, and painted patterns.</p>}
        </section>
      </> : <><p>Select a building, prop, tree or road to edit it.</p><ol><li>Move, rotate, resize or change colors.</li><li>Draw roads or expand the map.</li><li>Save to project, then preview.</li></ol><p className={styles.note}>Use Codex to describe changes in words. Import GLB adds your own model files.</p></>}
      {isOriginalDakarMap(city) && surfaceArea && <section className={styles.areaPanel} aria-label="Area ground surfaces" data-testid="area-surfaces">
        <h2>Neighborhood surfaces</h2><p>Apply a finish across this area’s ground, sidewalks, roads or lawns. Changes support Undo and Save to project.</p>
        <label className={styles.field}>Area<select value={surfaceArea.id} onChange={event => setSurfaceAreaId(event.target.value)} data-testid="surface-area">{document.areas?.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}</select></label>
        <label className={styles.field}>Land cover<select value={surfaceArea.groundRole ?? 'ground'} onChange={event => apply({ ...documentRef.current, areas: documentRef.current.areas?.map(area => area.id === surfaceArea.id ? { ...area, groundRole: event.target.value as 'ground' | 'grass' } : area) })} data-testid="area-ground-role"><option value="ground">Sand / ground</option><option value="grass">Grass / lawn</option></select></label>
        <label className={styles.field}>Surface<select value={surfaceRole} onChange={event => setSurfaceRole(event.target.value as EditorSurfaceRole)} data-testid="surface-role"><option value="ground">Ground / sand</option><option value="paving">Pavement / sidewalks</option><option value="asphalt">Road asphalt</option><option value="grass">Grass / lawns</option></select></label>
        <label className={styles.color}>Tint<input aria-label="Area surface tint" type="color" value={areaSurface?.color ?? '#ffffff'} onChange={event => updateAreaSurface(surfaceArea.id, surfaceRole, { color: event.target.value })} data-testid="surface-color" /></label>
        <label className={styles.field}>Texture<select value={areaSurface?.textureUrl ?? ''} onChange={event => updateAreaSurface(surfaceArea.id, surfaceRole, { textureUrl: event.target.value || undefined })} data-testid="surface-texture"><option value="">Area default</option>{[['sand', 'Warm sand'], ['paving-warm', 'Warm stone paving'], ['paving-cool', 'Cool downtown paving'], ['grass', 'Grass'], ['asphalt', 'Asphalt']].map(([key, label]) => <option key={key} value={'/materials/dakar-neighborhoods/' + key + '-color.jpg'}>{label}</option>)}{areaSurface?.textureUrl?.startsWith('/textures/imports/') && <option value={areaSurface.textureUrl}>Custom PNG</option>}</select></label>
        {areaSurface?.textureUrl && <div className={styles.texturePreview}><img src={areaSurface.textureUrl} alt="Area surface preview" /><span>{areaSurface.textureUrl.split('/').pop()}</span></div>}
        <button disabled={!ready || surfaceUploading} onClick={() => surfaceInput.current?.click()} data-testid="choose-area-texture">{surfaceUploading ? 'Importing…' : 'Upload surface PNG'}</button>
        <label className={styles.field}>Tile size · metres<input type="number" min={.25} max={30} step={.25} value={areaSurface?.metres ?? 4} onChange={event => { const value = Number(event.target.value); if (Number.isFinite(value)) updateAreaSurface(surfaceArea.id, surfaceRole, { metres: Math.max(.25, Math.min(30, value)) }); }} data-testid="surface-metres" /></label>
        <button onClick={() => updateAreaSurface(surfaceArea.id, surfaceRole)} data-testid="reset-area-surface">Reset this surface</button>
      </section>}
      <button className={styles.reset} disabled={!ready} onClick={() => void resetScene()}>Reset scene</button>
    </aside>
    <footer className={styles.footer}><span role="status" data-testid="editor-status">{status}</span><span data-testid="editor-sync-status" title="The live draft and selection are shared locally with Codex. Project saving remains separate.">{sharedSync.status}</span><small>Ctrl D duplicate · Delete remove · Ctrl Z undo · Esc deselect</small></footer>
  </main></EditorHoverHelp>;
}
