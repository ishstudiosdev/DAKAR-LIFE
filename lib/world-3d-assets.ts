import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type AssetPlacement = { name: string; x: number; z: number; height: number; maxWidth?: number; maxDepth?: number; rotation?: number; tint?: THREE.ColorRepresentation; front?: number; decorate?: (model: THREE.Object3D, scale: number, bounds: THREE.Box3) => void };
/** One fetch per scene, shared geometry/materials, cancellation-safe ownership. */
export function addWorldAssets(parent: THREE.Object3D, url: string, placements: AssetPlacement[]) {
  const group = new THREE.Group(); group.name = url; parent.add(group);
  let disposed = false;
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  const release = () => { geometries.forEach(g=>g.dispose()); materials.forEach(m=>m.dispose()); textures.forEach(t=>t.dispose()); };
  const ready = new GLTFLoader().loadAsync(url).then(asset => {
    asset.scene.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);}}});
    if(disposed){release();return;}
    for(const p of placements){
      const source=asset.scene.getObjectByName(p.name); if(!source)throw new Error(`Missing ${p.name} in ${url}`);
      const object=source.clone(true); object.rotation.y=p.rotation??0;
      const bounds=new THREE.Box3().setFromObject(object,true),size=bounds.getSize(new THREE.Vector3());
      const scale=Math.min(p.height/size.y,(p.maxWidth??Infinity)/size.x,(p.maxDepth??Infinity)/size.z);
      object.scale.setScalar(scale); object.position.set(p.x,0,p.z);object.rotation.y=p.rotation??0;
      if(p.front!==undefined)object.position.z=p.front-bounds.max.z*scale;
      object.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;if(p.tint){const colorize=(m:THREE.Material)=>{const clone=m.clone() as THREE.MeshStandardMaterial;clone.color.multiply(new THREE.Color(p.tint));materials.add(clone);return clone;};o.material=Array.isArray(o.material)?o.material.map(colorize):colorize(o.material);}}});
      group.add(object);
      p.decorate?.(object,scale,bounds);
      object.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);}}});
    }
    group.userData.status='ready';
  }).catch(error=>{group.userData.status='error';console.error('City asset load failed',url,error);});
  return {group,ready,dispose(){if(disposed)return;disposed=true;group.removeFromParent();release();}};
}
