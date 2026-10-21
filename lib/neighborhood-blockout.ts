import * as THREE from "three";
import type { NeighborhoodLayout } from "./neighborhood-layout";

/** Pure presentation: collision, plot positions and entrances live in layout data. */
export function createNeighborhoodBlockout(layout: NeighborhoodLayout) {
  const group = new THREE.Group();
  group.name = `blockout:${layout.id}`;
  const materials = new Map<THREE.ColorRepresentation, THREE.MeshStandardMaterial>();
  const material = (color: THREE.ColorRepresentation) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .9 }));
    return materials.get(color)!;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
    mesh.userData.cityStaticBox = true;
    mesh.position.set(x + w / 2, y + h / 2, z + d / 2);
    mesh.castShadow = h > .3; mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  };
  const contains = (r: { x: number; z: number; w: number; d: number }, x: number, z: number) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d;
  const ground = new Map<string, number[]>();
  // One nonoverlapping quad per ground cell. Junctions cannot z-fight.
  for (let z = 0; z < layout.depth; z++) for (let x = 0; x < layout.width; x++) {
    const road = layout.roads.some(r => contains(r, x + .5, z + .5));
    const paths = layout.paths.filter(r => contains(r, x + .5, z + .5));
    const crossing = paths.some(p => p.kind === "crossing");
    const garden = layout.props.some(p => p.kind === "garden" && contains(p, x + .5, z + .5));
    const color = x < 12 ? "#4d8f9b" : crossing ? (z % 2 ? "#eee5d0" : "#626760") : road ? "#626760" : garden ? "#819466" : paths.some(p => p.id === "football-square") ? "#819c76" : paths.length ? paths.some(p => p.kind === "square") ? "#d3b795" : "#e0caaa" : "#c3b191";
    if (!ground.has(color)) ground.set(color, []);
    ground.get(color)!.push(x, z);
  }
  ground.forEach((cells, color) => {
    const positions: number[] = [], indices: number[] = [];
    for (let i = 0; i < cells.length; i += 2) {
      const x = cells[i], z = cells[i + 1], base = positions.length / 3;
      positions.push(x, 0, z, x, 0, z + 1, x + 1, 0, z + 1, x + 1, 0, z);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material(color)); mesh.receiveShadow = true; group.add(mesh);
  });
  const ocean = box(-600, -.3, -600, 612, .15, 1300, "#4d8f9b"); ocean.castShadow = false;
  for (const road of layout.roads) {
    if (road.kind !== "main") continue;
    for (let x = road.x + 3; x < road.x + road.w - 2; x += 7) box(x, .012, road.z + road.d / 2 - .06, 3, .012, .12, "#dfd7bb");
  }
  for (const b of layout.buildings) {
    box(b.x, 0, b.z, b.w, b.height, b.d, b.color).name = b.id;
    box(b.x + .15, b.height, b.z + .15, b.w - .3, .12, b.d - .3, "#e3d4b8");
    const doorW = 1.2, doorH = 2.3, isX = b.facing === "east" || b.facing === "west";
    const dx = b.facing === "west" ? b.x - .025 : b.facing === "east" ? b.x + b.w - .025 : b.entrance.x - doorW / 2;
    const dz = b.facing === "north" ? b.z - .025 : b.facing === "south" ? b.z + b.d - .025 : b.entrance.z - doorW / 2;
    box(dx, 0, dz, isX ? .05 : doorW, doorH, isX ? doorW : .05, "#414c48");
    const frontage = isX ? b.d : b.w;
    const frontX = b.facing === "west" ? b.x - .055 : b.facing === "east" ? b.x + b.w + .015 : b.x;
    const frontZ = b.facing === "north" ? b.z - .055 : b.facing === "south" ? b.z + b.d + .015 : b.z;
    const face = (offset: number, y: number, width: number, height: number, color: THREE.ColorRepresentation, depth = .04) => box(isX ? frontX - (b.facing === "west" ? depth : 0) : b.x + offset, y, isX ? b.z + offset : frontZ - (b.facing === "north" ? depth : 0), isX ? depth : width, height, isX ? width : depth, color);
    const isShop = b.use === "shop";
    // Adjacent units share their side walls. Author only the street-facing facade.
    face(0, .12, frontage, .18, "#9e947f");
    const doorOffset = isX ? b.entrance.z - b.z : b.entrance.x - b.x;
    const windowWidth = Math.max(.7, Math.min(isShop ? 2.4 : 1.25, (frontage - doorW - 1.7) / 2));
    for (const center of [doorOffset / 2 - .3, (doorOffset + frontage) / 2 + .3]) {
      const offset = THREE.MathUtils.clamp(center - windowWidth / 2, .35, frontage - windowWidth - .35);
      if (offset + windowWidth > doorOffset - doorW / 2 - .15 && offset < doorOffset + doorW / 2 + .15) continue;
      face(offset - .08, isShop ? .4 : .85, windowWidth + .16, isShop ? 1.85 : 1.35, "#e1d5ba", .07);
      face(offset, isShop ? .5 : .95, windowWidth, isShop ? 1.65 : 1.15, isShop ? "#527b7e" : "#65786e", .09);
    }
    if (isShop) {
      const awning = new THREE.Color(b.color).multiplyScalar(.7);
      const out = b.facing === "north" || b.facing === "west" ? -.75 : -.05;
      box(isX ? frontX + out : b.x, 2.65, isX ? b.z : frontZ + out, isX ? .8 : b.w, .13, isX ? b.d : .8, awning);
      face(.2, 2.95, frontage - .4, .38, "#efe0bd");
    }
    if (b.enterable) {
      box(b.entrance.x - .5, .015, b.entrance.z - .5, 1, .025, 1, "#bd743e");
      box(dx, doorH + .15, dz, isX ? .07 : doorW + .35, .25, isX ? doorW + .35 : .07, "#bd743e");
    }
    if ((b.enterable || b.id === "neighborhood-mosque") && typeof document !== "undefined") {
      const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 80;
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = "#20362f"; context.fillRect(0, 0, 512, 80);
        context.fillStyle = "#f0dfbf"; context.font = "500 28px sans-serif"; context.textAlign = "center"; context.textBaseline = "middle";
        context.fillText(b.label, 256, 40, 490);
        const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
        const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: true }));
        sign.position.set(b.x + b.w / 2, b.height + 1, b.z + b.d / 2); sign.scale.set(7.2, 1.125, 1); group.add(sign);
      }
    }
    // Storey bands are scale references, intentionally simple blockout geometry.
    for (let y = 3.2; y < b.height - .5; y += 3.2) {
      face(0, y, frontage, .1, "#b2a18c");
      for (let offset = .65; offset < frontage - 1.2; offset += 2.5) face(offset, y + .7, 1.1, 1.2, "#64766c", .07);
    }
  }
  for (const p of layout.props) {
    if (p.kind === "tree") {
      box(p.x + p.w * .4, 0, p.z + p.d * .4, p.w * .2, p.height * .65, p.d * .2, "#89745a");
      box(p.x, p.height * .6, p.z, p.w, p.height * .4, p.d, p.color);
    } else if (p.kind === "garden") {
      box(p.x, 0, p.z, p.w, .24, p.d, "#b7ac91");
      box(p.x + .18, .24, p.z + .18, p.w - .36, Math.max(.06, p.height - .24), p.d - .36, p.color);
      const count = Math.max(1, Math.floor(p.w / 2.5));
      for (let i = 0; i < count; i++) box(p.x + .55 + i * (p.w - 1.1) / count, p.height, p.z + p.d * .4, .6, .35, .6, "#668056");
    } else if (p.kind === "statue") {
      box(p.x, 0, p.z, p.w, .55, p.d, "#b9ac93");
      box(p.x + p.w * .22, .55, p.z + p.d * .22, p.w * .56, .65, p.d * .56, "#a69a82");
      const sculpture = new THREE.Mesh(new THREE.TorusKnotGeometry(Math.min(p.w, p.d) * .24, .16, 40, 6, 2, 3), material(p.color));
      sculpture.userData.plazaPlaceholder = true;
      sculpture.position.set(p.x + p.w / 2, Math.max(1.7, p.height - .7), p.z + p.d / 2); sculpture.castShadow = true; group.add(sculpture);
    } else if (p.kind === "goal") {
      const alongZ = p.d > p.w;
      box(p.x, 0, p.z, alongZ ? p.w : .12, p.height, alongZ ? .12 : p.d, p.color);
      box(alongZ ? p.x : p.x + p.w - .12, 0, alongZ ? p.z + p.d - .12 : p.z, alongZ ? p.w : .12, p.height, alongZ ? .12 : p.d, p.color);
      box(p.x, p.height - .12, p.z, p.w, .12, p.d, p.color);
    } else if (p.kind === "stall") {
      box(p.x, 0, p.z, p.w, .8, p.d, "#947352");
      box(p.x, 2.2, p.z, p.w, .15, p.d, p.color);
      for (const dx of [0, p.w - .07]) box(p.x + dx, .8, p.z, .07, 1.4, .07, "#70614c");
    } else if (p.kind === "bench") {
      box(p.x, .4, p.z, p.w, .14, p.d, p.color);
      box(p.x, 0, p.z, .12, .4, p.d, "#655e50");
      box(p.x + p.w - .12, 0, p.z, .12, .4, p.d, "#655e50");
    } else if (p.kind === "stop" || p.kind === "sign") {
      // These are nonblocking markers in navigation, so do not render solid walls.
      box(p.x, .015, p.z, p.w, .03, p.d, p.color);
    }
  }
  const pitch = layout.paths.find(p => p.id === "football-square");
  if (pitch) {
    const x = pitch.x + 1, z = pitch.z + 2, w = pitch.w - 2, d = pitch.d - 4;
    box(x, .02, z, w, .015, .1, "#eee9d7"); box(x, .02, z + d, w, .015, .1, "#eee9d7");
    box(x, .02, z, .1, .015, d, "#eee9d7"); box(x + w, .02, z, .1, .015, d, "#eee9d7");
    box(x + w / 2, .02, z, .1, .015, d, "#eee9d7");
  }
  return group;
}

export function disposeNeighborhoodObject(object: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  object.traverse(o => {
    o.userData.disposed = true;
    if (!(o instanceof THREE.Mesh) && !(o instanceof THREE.Sprite)) return;
    if (o instanceof THREE.Mesh) geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(m);
      for (const value of Object.values(m)) if (value instanceof THREE.Texture) textures.add(value);
    }
  });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
  object.removeFromParent();
}
