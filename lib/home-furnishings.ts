import * as THREE from 'three';
import { footprint, placementError, type FurniturePlacement } from './home-layout';
import { finishHomeWindowGlass } from './home-windows';

export type HomeAsset = 'sofa-teranga' | 'dining-table' | 'dining-chair' | 'fridge-kitchen' | 'tv-console' | 'toilet-porcelain' | 'window-casement' | 'plant-rubber';
const cache = new Map<HomeAsset, Promise<THREE.Group>>();
const dimensions: Record<HomeAsset, [number, number, number]> = {
  'sofa-teranga': [2.70, 1.06, 1.12], 'dining-table': [1.55, .84, .78],
  'dining-chair': [.59, .97, .60], 'fridge-kitchen': [2.91, 1.90, 1.00], 'tv-console': [1.96, 1.64, .50],
  'toilet-porcelain': [.62,.90,.98], 'window-casement': [1.68,1.35,.24], 'plant-rubber': [.90,1.65,.90],
};
type Picks = (added: THREE.Mesh[], removed: THREE.Mesh[]) => void;

/** Independent room-owned meshes/materials; no textures or remote asset requests. */
export function createHomeFurnishing(asset: HomeAsset, id: string, x: number, z: number, yaw: number, picks: Picks, scaleX = 1, scaleZ = 1) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw; root.scale.set(scaleX, 1, scaleZ);
  const [w,h,d] = dimensions[asset];
  const placeholder = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color: 0x8b806f,roughness:.8}));
  placeholder.position.y=h/2; placeholder.userData.homeObjectId=id; root.add(placeholder); picks([placeholder],[]);
  let pending = cache.get(asset);
  if (!pending) {
    pending=import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader().loadAsync(`/furniture/${asset}.glb`)).then(gltf=>gltf.scene).catch(error=>{cache.delete(asset);throw error;});
    cache.set(asset,pending);
  }
  void pending.then(template=>{
    if (root.userData.disposed) return;
    const clone=template.clone(true), meshes: THREE.Mesh[]=[];
    clone.traverse(object=>{
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry=object.geometry.clone();
      object.material=Array.isArray(object.material)?object.material.map(m=>m.clone()):object.material.clone();
      object.castShadow=true; object.receiveShadow=true; object.userData.homeObjectId=id; meshes.push(object);
    });
    if (asset === 'window-casement') finishHomeWindowGlass(clone);
    root.remove(placeholder);placeholder.geometry.dispose();placeholder.material.dispose();root.add(clone);picks(meshes.filter(mesh=>mesh.parent),[placeholder]);
  }).catch(error=>{if(!root.userData.disposed)console.warn(`Home furnishing ${asset} unavailable`,error);});
  return root;
}

/** Move the legacy dining set beside the kitchen and line up the existing lounge.
 * Inventory and prices are unchanged. Extras are preserved, never silently deleted.
 */
export function arrangeHomeFurnishings(layout: FurniturePlacement[]): FurniturePlacement[] {
  const desired: Record<string,FurniturePlacement> = {
    'iso-table': {id:'iso-table',x:7,y:3,rotation:0},
    'iso-chair': {id:'iso-chair',x:9,y:3,rotation:3},
    'iso-sofa': {id:'iso-sofa',x:6,y:7,rotation:1},
    'iso-tv': {id:'iso-tv',x:7,y:6,rotation:0},
  };
  const next: FurniturePlacement[]=[];
  for(const id of ['iso-table','iso-chair','iso-sofa','iso-tv']) {
    if(!layout.some(item=>item.id===id))continue;
    const item=desired[id];if(placementError(next,item))return layout;next.push({...item});
  }
  for(const old of layout.filter(item=>!desired[item.id])) {
    const approach = diningAccessReservation(next);
    const occupied = [...next, ...(approach ? [approach] : [])];
    if(!placementError(occupied,old)){next.push({...old});continue;}
    let relocated: FurniturePlacement | undefined;
    outer:for(let y=0;y<10;y++)for(let x=0;x<10;x++) {
      const candidate={...old,x,y};if(!placementError(occupied,candidate)){relocated=candidate;break outer;}
    }
    if(!relocated)return layout;next.push(relocated);
  }
  return next;
}

/** Version-two change: move only the earlier canonical dining set one metre
 * kitchen-ward. Keep player-created arrangements and every other item intact. */
export function refineHomeDiningLayout(layout: FurniturePlacement[]) {
  const next = layout.map(item =>
    ((item.id === 'iso-table' && item.x === 7) || (item.id === 'iso-chair' && item.x === 9)) && item.y === 4
      ? {...item, y: 3} : {...item});
  const approach = diningAccessReservation(next);
  if (approach) {
    for (let i = 0; i < next.length; i++) {
      const item = next[i], r = footprint(item);
      if (item.id === 'iso-chair' || !(r.x <= 9 && r.x + r.w > 9 && r.y <= 4 && r.y + r.d > 4)) continue;
      let relocated: FurniturePlacement | undefined;
      outer: for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
        const candidate = {...item, x, y};
        if (!placementError([...next, approach], candidate)) { relocated = candidate; break outer; }
      }
      if (!relocated) return layout;
      next[i] = relocated;
    }
  }
  return next.every(item => !placementError(next, item)) ? next : layout;
}

function diningAccessReservation(layout: FurniturePlacement[]): FurniturePlacement | undefined {
  return layout.some(p => p.id === 'iso-chair' && p.x === 9 && p.y === 3)
    && layout.some(p => p.id === 'iso-table' && p.x === 7 && p.y === 3)
    ? {id: 'iso-chair', x: 9, y: 4, rotation: 0} : undefined;
}

export function homeFurnitureObstacles(layout: FurniturePlacement[]) {
  return layout.map(footprint);
}

/** Owning a TV is insufficient: it must also be placed near the seat. */
export function canWatchHomeTV(layout: FurniturePlacement[], inventory: readonly string[], seat: {x:number;y:number}) {
  if (!inventory.includes('iso-tv')) return false;
  return layout.some(item => {
    if (item.id !== 'iso-tv') return false;
    const rect = footprint(item);
    return Math.hypot(rect.x + rect.w/2 - seat.x, rect.y + rect.d/2 - seat.y) <= 5;
  });
}

/** Asset fronts are +Z. Keep the sofa and TV looking at one another. */
export function furnishingFacing(item: FurniturePlacement, layout: FurniturePlacement[]) {
  const rect=footprint(item), other=layout.find(p=>p.id===(item.id==='iso-sofa'?'iso-tv':'iso-sofa'));
  if ((item.id==='iso-sofa'||item.id==='iso-tv')&&other) {
    const r=footprint(other), dx=r.x+r.w/2-rect.x-rect.w/2,dz=r.y+r.d/2-rect.y-rect.d/2;
    // Cardinal fronts keep the complete mesh inside its rectangular collision area.
    return rect.w>=rect.d ? (dz>=0?0:Math.PI) : (dx>=0?Math.PI/2:-Math.PI/2);
  }
  return item.id==='iso-sofa'?Math.PI: item.rotation*Math.PI/2;
}
