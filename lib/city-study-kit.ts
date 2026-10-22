import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export const STUDY_PALETTE = { cream: "#f0e3c7", sand: "#d7c3a0", teal: "#39766e", coral: "#bd7059", wood: "#936b48", darkWood: "#604b37", metal: "#34494a", glass: "#89b4bd", leaf: "#62834d", leafLight: "#8ca45b", soil: "#725844" };
export class StudyKit {
  materials = new Map<string, THREE.MeshStandardMaterial>();
  geometries = new Map<string, THREE.BufferGeometry>();
  textures = new Set<THREE.Texture>();
  mat(color: string, roughness = .78, metalness = 0) {
    const key = `${color}:${roughness}:${metalness}`;
    let material = this.materials.get(key);
    if (!material) { material = new THREE.MeshStandardMaterial({ color, roughness, metalness }); this.materials.set(key, material); }
    return material;
  }
  mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, pos: V3, color: string | THREE.Material) {
    const m = new THREE.Mesh(geometry, typeof color === "string" ? this.mat(color) : color);
    m.position.set(...pos); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  box(parent: THREE.Object3D, pos: V3, size: V3, color: string, bevel = .035) {
    // Tiny slats/rails are subpixel at play distance; bevel their parent forms,
    // rather than spending 108 triangles on each thin detail strip.
    const radius = Math.min(...size) < .12 ? 0 : Math.min(bevel, ...size.map(n => n * .2));
    const key = `box:${size.join(",")}:${radius}`;
    let geometry = this.geometries.get(key);
    if (!geometry) { geometry = radius > 0 ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size); this.geometries.set(key, geometry); }
    return this.mesh(parent, geometry, pos, color);
  }
  cylinder(parent: THREE.Object3D, pos: V3, top: number, bottom: number, height: number, color: string, segments = 16) {
    const key = `cyl:${top}:${bottom}:${height}:${segments}`;
    let g = this.geometries.get(key); if (!g) { g = new THREE.CylinderGeometry(top, bottom, height, segments); this.geometries.set(key, g); }
    return this.mesh(parent, g, pos, color);
  }
  ellipsoid(parent: THREE.Object3D, pos: V3, scale: V3, color: string, segments = 12) {
    const key = `sphere:${segments}`; let g = this.geometries.get(key);
    if (!g) { g = new THREE.SphereGeometry(1, segments, Math.max(6, segments / 2)); this.geometries.set(key, g); }
    const m = this.mesh(parent, g, pos, color); m.scale.set(...scale); return m;
  }
  tube(parent: THREE.Object3D, points: V3[], radius: number, color: string, segments = 16) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return this.mesh(parent, new THREE.TubeGeometry(curve, segments, radius, 6, false), [0, 0, 0], color);
  }
  label(parent: THREE.Object3D, text: string, pos: V3, w: number, h: number, options: { bg?: string; fg?: string; sub?: string; border?: string; font?: string; vertical?: boolean } = {}, yaw = 0) {
    const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = Math.max(128, Math.round(1024 * h / w));
    const ctx = canvas.getContext("2d")!; ctx.fillStyle = options.bg ?? "#315d55"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = options.border ?? "#e7d8b6"; ctx.lineWidth = 5; ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.fillStyle = options.fg ?? "#f7ecd2"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let fs = Math.min(canvas.height * (options.sub ? .37 : .52), 140);
    do { ctx.font = `${options.font ?? "600"} ${fs}px Georgia, serif`; fs -= 2; } while (ctx.measureText(text).width > canvas.width * .89 && fs > 18);
    ctx.fillText(text, 512, canvas.height * (options.sub ? .39 : .51));
    if (options.sub) { ctx.font = `500 ${Math.min(canvas.height * .15, 39)}px Arial, sans-serif`; ctx.fillText(options.sub, 512, canvas.height * .76); }
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; this.textures.add(texture);
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: .85 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); mesh.position.set(...pos); mesh.rotation.y = yaw; parent.add(mesh); return mesh;
  }
  dispose() {
    this.materials.forEach(m => m.dispose()); this.geometries.forEach(g => g.dispose()); this.textures.forEach(t => t.dispose());
  }
}
/** Bake static transforms into shared material batches. Keep cutaway sets separate. */
export function bakeStudyGroup(root: THREE.Group, cellSize = Infinity, unifyColors = false) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert(), batches = new Map<string,{material:THREE.Material;geometries:THREE.BufferGeometry[]}>(), meshes: THREE.Mesh[] = [];
  const origin=new THREE.Vector3();
  const unified=new Map<string,THREE.MeshStandardMaterial>();
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material) || o instanceof THREE.SkinnedMesh || o.userData.preventStaticBake) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const key of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(key)) g.deleteAttribute(key);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
    let material=o.material;
    if(unifyColors&&material instanceof THREE.MeshStandardMaterial){
      // Preserve each authored tint as a vertex attribute. All objects using
      // the same PBR maps can then share one material within each spatial cell.
      const source=material,signature=[source.type,source.map?.uuid,source.normalMap?.uuid,source.roughnessMap?.uuid,source.roughness,source.metalness,source.normalScale.x,source.normalScale.y,source.side,source.transparent,source.opacity,source.alphaTest,source.customProgramCacheKey()].join(':');
      let shared=unified.get(signature);
      if(!shared){shared=source.clone();shared.onBeforeCompile=source.onBeforeCompile;shared.customProgramCacheKey=source.customProgramCacheKey;shared.color.setHex(0xffffff);shared.vertexColors=true;unified.set(signature,shared);}
      const colors=new Float32Array(g.getAttribute('position').count*3);
      for(let i=0;i<colors.length;i+=3){colors[i]=source.color.r;colors[i+1]=source.color.g;colors[i+2]=source.color.b;}
      g.setAttribute('color',new THREE.BufferAttribute(colors,3));material=shared;
    }
    origin.setFromMatrixPosition(o.matrixWorld);
    const cell=Number.isFinite(cellSize)?`${Math.floor(origin.x/cellSize)},${Math.floor(origin.z/cellSize)}`:'all';
    const key=material.uuid+':'+cell;
    const batch:{material:THREE.Material;geometries:THREE.BufferGeometry[]}=batches.get(key)??{material,geometries:[]};
    batch.geometries.push(g);batches.set(key,batch);meshes.push(o);
  });
  for (const m of meshes) m.removeFromParent();
  for (const {material,geometries:list} of batches.values()) {
    const geometry = mergeGeometries(list); list.forEach(g => g.dispose());
    if (!geometry) continue;
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh);
  }
}
export function disposeStudy(root: THREE.Object3D) {
  const geometry = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  root.traverse(o => { o.userData.disposed = true; if (!(o instanceof THREE.Mesh)) return; geometry.add(o.geometry); for (const m of Array.isArray(o.material) ? o.material : [o.material]) { materials.add(m); for (const value of Object.values(m)) if (value instanceof THREE.Texture) textures.add(value); } });
  geometry.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
}
