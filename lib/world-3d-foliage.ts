import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { FoliagePlacement } from "./world-3d-foliage-layout";
import { world3DZoneTiles } from "./world-3d-foliage-layout";
import type { CityMap } from "./isometric-world";

export const FOLIAGE_ASSET_URL = "/models/foliage/outdoor.glb";
export type FoliageBatchOptions = { cellSize?: number; url?: string; castShadows?: boolean; naturalColors?: boolean };

function disposeObjects(...roots: THREE.Object3D[]) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  for (const root of roots) root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    }
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  for (const item of [...geometries, ...materials, ...textures]) item.dispose();
}

/** Optional spatial cells let the renderer cull distant foliage in color AND shadow passes. */
export function addWorld3DFoliage(scene: THREE.Scene, placements: FoliagePlacement[], offsetX = 0, offsetZ = 0, options: FoliageBatchOptions = {}) {
  const group = new THREE.Group(); group.name = "asset-foliage";
  group.userData.status = "loading"; scene.add(group);
  let disposed = false;
  let source: THREE.Group | undefined;
  const ready = new GLTFLoader().loadAsync(options.url ?? FOLIAGE_ASSET_URL).then(gltf => {
    source = gltf.scene;
    if (disposed) { disposeObjects(source); return; }
    source.updateMatrixWorld(true);
    const cellSize = options.cellSize && Number.isFinite(options.cellSize) && options.cellSize > 0 ? options.cellSize : Infinity;
    const byModel = new Map<string, { name:string; x:number; z:number; instances:FoliagePlacement[] }>();
    for (const placement of placements) {
      const cx = cellSize === Infinity ? 0 : Math.floor((placement.x + offsetX) / cellSize);
      const cz = cellSize === Infinity ? 0 : Math.floor((placement.y + offsetZ) / cellSize);
      const key = `${placement.model}:${cx}:${cz}`;
      const bucket = byModel.get(key) ?? {name:placement.model,x:cellSize===Infinity?0:(cx+.5)*cellSize,z:cellSize===Infinity?0:(cz+.5)*cellSize,instances:[]};
      bucket.instances.push(placement); byModel.set(key, bucket);
    }
    const transform = new THREE.Object3D();
    const transformed = new Map<THREE.Mesh,THREE.BufferGeometry>();
    const preparedMaterials = new Set<THREE.Material>();
    let triangles = 0, batches = 0;
    for (const {name,x:cellX,z:cellZ,instances} of byModel.values()) {
      const model = source.getObjectByName(name);
      if (!model) throw new Error(`Missing foliage model: ${name}`);
      model.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        const geometry:THREE.BufferGeometry = transformed.get(object) ?? (object.geometry as THREE.BufferGeometry).clone().applyMatrix4(object.matrixWorld);
        if(!transformed.has(object)) transformed.set(object,geometry);
        const batch = new THREE.InstancedMesh(geometry, object.material, instances.length);
        batch.name = `foliage-${name}`;
        batch.position.set(cellX,0,cellZ);
        batch.castShadow = options.castShadows ?? !name.startsWith("Grass"); batch.receiveShadow = true;
        for (const material of Array.isArray(batch.material) ? batch.material : [batch.material]) {
          if(preparedMaterials.has(material)) continue;
          preparedMaterials.add(material);
          // Use the same leaf silhouette in color and shadow passes.
          material.side = THREE.DoubleSide; material.shadowSide = THREE.DoubleSide;
          if(material instanceof THREE.MeshStandardMaterial) {
            if(/Leaves|Flowers|Grass/i.test(material.name)||material.alphaTest>0) {
              material.alphaTest = .4; material.transparent = false;
              material.alphaToCoverage = true;
              material.color.multiply(new THREE.Color(0xe7eadf));
              if(options.naturalColors){
                material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat leafLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = mix(vec3(leafLuma), diffuseColor.rgb, 0.65) * vec3(0.32, 0.40, 0.24);');};
                material.customProgramCacheKey=()=> 'dakar-natural-foliage-v1';
              }
            }
            for(const value of Object.values(material)) if(value instanceof THREE.Texture) value.anisotropy=4;
          }
        }
        instances.forEach((placement, index) => {
          transform.position.set(placement.x + offsetX-cellX, placement.elevation ?? 0, placement.y + offsetZ-cellZ);
          transform.rotation.set(0, placement.rotation, 0); transform.scale.setScalar(placement.height);
          transform.updateMatrix(); batch.setMatrixAt(index, transform.matrix);
        });
        batch.instanceMatrix.needsUpdate = true;
        batch.computeBoundingBox(); batch.computeBoundingSphere(); group.add(batch);
        triangles+=(geometry.index?.count??geometry.getAttribute('position').count)/3*instances.length;
        batches++;
      });
    }
    group.userData.status = "ready";
    group.userData.instances = placements.length;
    group.userData.batches = batches;
    group.userData.sharedGeometries = transformed.size;
    group.userData.instancedTriangles = triangles;
    group.userData.cellSize = cellSize;
  }).catch(error => {
    group.userData.status = "error";
    if (!disposed) console.error("Could not load Dakar foliage assets", error);
  });
  return { group, ready, dispose() {
    if (disposed) return;
    disposed = true; group.removeFromParent();
    disposeObjects(...(source ? [source, group] : [group]));
  } };
}

/** Reuse the supplied grass image on existing lawn patches, preserving their paths. */
export function lawnMaterial(width: number, depth: number): THREE.MeshStandardMaterial {
  const map = new THREE.TextureLoader().load("/models/foliage/grass.jpg");
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(Math.max(1, width / 3), Math.max(1, depth / 3));
  return new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: 1 });
}

/** Nonoverlapping surfaces eliminate lawn/path z-fighting at every camera angle. */
export function addWorld3DGroundCover(scene: THREE.Scene, map: CityMap, offsetX: number, offsetZ: number) {
  const batches = new Map<string, ReturnType<typeof world3DZoneTiles>>();
  for (const tile of world3DZoneTiles(map)) {
    const key = tile.lawn ? "lawn" : tile.color;
    const batch = batches.get(key) ?? []; batch.push(tile); batches.set(key, batch);
  }
  const group = new THREE.Group(); group.name = "ground-cover";
  for (const [key, tiles] of batches) {
    const positions: number[] = [], normals: number[] = [], uv: number[] = [];
    for (const tile of tiles) {
      const x = tile.x + offsetX, z = tile.y + offsetZ;
      for (const [dx, dz] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) {
        positions.push(x + dx, -0.014, z + dz); normals.push(0, 1, 0);
        // World-space UVs keep the grass continuous across tile boundaries.
        uv.push((tile.x + dx) / 3, (tile.y + dz) / 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const material = key === "lawn" ? lawnMaterial(3, 3) : new THREE.MeshStandardMaterial({ color: key, roughness: 1 });
    const mesh = new THREE.Mesh(geometry, material); mesh.name = `ground-${key}`;
    mesh.receiveShadow = true; group.add(mesh);
  }
  scene.add(group);
  return group;
}
