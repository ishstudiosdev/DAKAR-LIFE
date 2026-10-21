import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { StudyKit, STUDY_PALETTE as P, bakeStudyGroup, disposeStudy, type V3 } from "./city-study-kit";
import { STUDY_BUILDINGS, studyWalls, type StudyBuilding, type StudyObstacle } from "./city-study-layout";
import { createStudyInteriors } from "./city-study-interiors";

const leafColors = ["#658344", "#81964d", "#94a660", "#587847", "#73914d"];
export function pot(k: StudyKit, g: THREE.Object3D, x: number, z: number, size = 1, y = .21, flowers = false) {
  k.cylinder(g, [x, y + .26 * size, z], .29 * size, .21 * size, .52 * size, "#bd8061");
  k.cylinder(g, [x, y + .52 * size, z], .32 * size, .32 * size, .08 * size, "#d69d77");
  k.cylinder(g, [x, y + .56 * size, z], .265 * size, .265 * size, .02, P.soil);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const m = k.ellipsoid(g, [x + Math.cos(a) * .19 * size, y + (.7 + (i % 3) * .08) * size, z + Math.sin(a) * .19 * size], [.10 * size, .33 * size, .08 * size], leafColors[i % 5]);
    m.rotation.z = Math.sin(a) * .6; m.rotation.x = Math.cos(a) * .6;
    if (flowers && i % 2 === 0) k.ellipsoid(g, [x + Math.cos(a) * .28 * size, y + 1.01 * size, z + Math.sin(a) * .28 * size], [.1 * size, .07 * size, .1 * size], "#cf738b");
  }
}
function tree(k: StudyKit, g: THREE.Object3D, x: number, z: number, scale = 1, pink = false) {
  k.tube(g, [[x, .2, z], [x + .06, 1.2 * scale, z], [x - .1, 2.5 * scale, z + .15], [x + .25, 3.8 * scale, z]], .14 * scale, "#81654a", 8);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, bx = x + Math.cos(a) * 1.1 * scale, bz = z + Math.sin(a) * .9 * scale;
    k.tube(g, [[x, 2.1 * scale, z], [bx, 3.2 * scale, bz]], .075 * scale, "#81654a", 4);
    for (let j = 0; j < 3; j++) {
      const aa = a + j * 1.7;
      const m = k.ellipsoid(g, [bx + Math.cos(aa) * .5 * scale, (3.4 + j * .22) * scale, bz + Math.sin(aa) * .5 * scale], [1.08 * scale, .85 * scale, 1.05 * scale], pink ? ["#b86a89", "#c47e9a", "#cf91a9"][(i + j) % 3] : leafColors[(i + j) % 5], 12);
      m.rotation.y = aa;
    }
  }
}
function palm(k: StudyKit, g: THREE.Object3D, x: number, z: number, h = 6) {
  k.tube(g, [[x, .2, z], [x + .08, h * .36, z], [x + .3, h * .7, z + .15], [x + .25, h, z + .28]], .16, "#93795b", 12);
  for (let i = 1; i < h * 4; i++) k.cylinder(g, [x + .25 * i / (h * 4), i / 4, z + .28 * i / (h * 4)], .169, .169, .045, "#aa8b67", 8);
  const cx = x + .25, cz = z + .28;
  for (let j = 0; j < 10; j++) {
    const a = j * Math.PI * 2 / 10, len = 2.5 + (j % 3) * .25;
    const points: V3[] = [[cx, h, cz], [cx + Math.cos(a) * len * .45, h + .55, cz + Math.sin(a) * len * .45], [cx + Math.cos(a) * len, h - .85, cz + Math.sin(a) * len]];
    k.tube(g, points, .035, "#6f8951", 10);
    for (let i = 1; i < 11; i++) {
      const t = i / 11, px = cx + Math.cos(a) * len * t, pz = cz + Math.sin(a) * len * t, py = h + Math.sin(t * Math.PI) * .6 - t * .85;
      for (const side of [-1, 1]) {
        const width = .48 * Math.sin(t * Math.PI) + .10;
        const geo = new THREE.BufferGeometry();
        const nx = Math.cos(a + Math.PI / 2) * side, nz = Math.sin(a + Math.PI / 2) * side;
        geo.setAttribute("position", new THREE.Float32BufferAttribute([px, py, pz, px + nx * width - Math.cos(a) * .23, py - .25, pz + nz * width - Math.sin(a) * .23, px + Math.cos(a) * .25, py - .04, pz + Math.sin(a) * .25], 3));
        geo.computeVertexNormals(); const mat = k.mat(leafColors[j % 5]); mat.side = THREE.DoubleSide;
        k.mesh(g, geo, [0, 0, 0], mat);
      }
    }
  }
}
export function rail(k: StudyKit, g: THREE.Object3D, x: number, y: number, z: number, width: number, color = P.metal) {
  k.box(g, [x, y + .91, z], [width, .07, .07], color);
  k.box(g, [x, y + .18, z], [width, .05, .05], color);
  for (let i = 0; i <= Math.ceil(width / .24); i++) k.box(g, [x - width / 2 + i * width / Math.ceil(width / .24), y + .54, z], [.035, .77, .035], color, .007);
}
export function windowFrame(k: StudyKit, g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, trim: string, shutters = true) {
  k.box(g, [x, y, z], [w + .22, h + .22, .12], "#f1e3c9");
  k.mesh(g, new THREE.PlaneGeometry(w, h), [x, y, z + .069], k.mat("#88aeb5", .19, .18));
  k.box(g, [x, y, z + .105], [.07, h, .06], trim);
  k.box(g, [x, y + h * .12, z + .105], [w, .06, .06], trim);
  for (const side of [-1, 1]) {
    k.box(g, [x + side * (w / 2 + .035), y, z + .09], [.09, h + .1, .09], trim);
    if (shutters) {
      k.box(g, [x + side * (w * .74 + .15), y, z + .1], [w * .4, h + .13, .12], trim);
      for (let row = 0; row < 9; row++) k.box(g, [x + side * (w * .74 + .15), y - h * .4 + row * h * .1, z + .18], [w * .33, .065, .06], trim, .008).rotation.x = -.25;
    }
  }
  k.box(g, [x, y - h / 2 - .13, z + .13], [w + .45, .15, .36], "#e6d5b7");
  // A small diagonal highlight makes glass distinct from painted shutters.
  const highlight = k.box(g, [x - w * .19, y + .1, z + .075], [.075, h * .65, .008], "#bdd4ce", 0); highlight.rotation.z = -.22;
}
export function hipRoof(k: StudyKit, g: THREE.Object3D, w: number, d: number, y: number, rise: number, color: string) {
  const x = w / 2, z = d / 2, ridge = Math.max(0, x - d * .38);
  const vertices = [-x, y, -z, x, y, -z, x, y, z, -x, y, z, -ridge, y + rise, 0, ridge, y + rise, 0];
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex([0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0]); geo.computeVertexNormals();
  k.mesh(g, geo, [0, 0, 0], color).userData.materialRole = 'roof';
  k.box(g, [0, y, 0], [w + .06, .15, d + .06], "#b17d56");
  for (const s of [-1, 1]) for (let row = 1; row < Math.ceil(z / .38); row++) {
    const t = row / Math.ceil(z / .38), zz = z * (1 - t) * s, yy = y + rise * t + .02, half = x * (1 - t) + ridge * t;
    k.tube(g, [[-half, yy, zz], [half, yy, zz]], .027, "#a66b4f", 1);
  }
  k.tube(g, [[-ridge, y + rise + .045, 0], [ridge, y + rise + .045, 0]], .09, "#ce9370", 1);
}
export function awning(k: StudyKit, g: THREE.Object3D, x: number, y: number, z: number, width: number, color: string) {
  const count = Math.round(width / .32);
  for (let i = 0; i < count; i++) {
    const xx = x - width / 2 + width / count * (i + .5), stripe = i % 2 ? "#eddfc3" : color;
    const a = k.box(g, [xx, y, z + .63], [width / count + .004, .08, 1.45], stripe, .025); a.rotation.x = .2;
    k.box(g, [xx, y - .22, z + 1.32], [width / count + .004, .25, .065], stripe, .06);
  }
  for (const side of [-1, 1]) k.tube(g, [[x + side * width * .47, y - .65, z + .02], [x + side * width * .47, y - .12, z + 1.2]], .035, P.metal, 1);
}
export function balcony(k: StudyKit, g: THREE.Object3D, x: number, z: number, width: number, trim: string) {
  k.box(g, [x, 3.53, z + .64], [width, .22, 1.6], "#ecdbc0");
  rail(k, g, x, 3.66, z + 1.36, width - .1, trim);
  for (const side of [-1, 1]) {
    const group = new THREE.Group(); group.position.set(x + side * (width / 2 - .04), 0, z + .64); group.rotation.y = Math.PI / 2; g.add(group);
    rail(k, group, 0, 3.66, 0, 1.4, trim);
    k.box(g, [x + side * width * .36, 3.25, z + .2], [.2, .4, .8], "#d7bf9d");
  }
  for (const off of [-width * .32, width * .32]) pot(k, g, x + off, z + .8, .75, 3.67, true);
}
export function makeBuilding(k: StudyKit, fixed: THREE.Group, cutaway: THREE.Group, b: StudyBuilding, obstacles: StudyObstacle[], furnish = true) {
  const base = new THREE.Group(), upper = new THREE.Group();
  for (const group of [base, upper]) { group.position.set(b.x, 0, b.z); group.rotation.y = b.facing === 1 ? 0 : Math.PI; }
  fixed.add(base); cutaway.add(upper);
  const z = b.d / 2, h = b.floors === 1 ? 3.8 : 7.1, door = b.type === "garage" ? 5 : b.type === "market" ? 3.2 : 1.7;
  k.box(base, [0, .1, 0], [b.w, .2, b.d], "#d4bd94", .025);
  // Floor boards / ceramic strips are part of the room, visible through open doors.
  for (let i = 0; i < Math.floor(b.w / .65); i++) k.box(base, [-b.w / 2 + .33 + i * .65, .206, 0], [.016, .008, b.d - .25], "#c3a980", 0);
  for (const side of [-1, 1]) k.box(base, [side * (b.w / 2 - .12), 1.8, 0], [.24, 3.2, b.d], b.wall);
  k.box(base, [0, 1.8, -z + .12], [b.w, 3.2, .24], b.wall);
  for (const side of [-1, 1]) {
    const bay = (b.w - door) / 2;
    k.box(upper, [side * (door / 2 + bay / 2), 1.75, z], [bay, 3.1, .24], b.wall);
    // Shop windows and trims on the street side. Cutaway removes this front screen.
    if (b.type !== "garage") windowFrame(k, upper, side * (door / 2 + bay / 2), 1.65, z + .14, Math.min(bay - .8, 3.1), 2.05, b.trim, false);
    k.box(upper, [side * (b.w / 2 - .18), 1.8, z + .1], [.3, 3.25, .38], "#efdfc3");
  }
  k.box(upper, [0, 2.98, z], [door, .72, .24], b.wall);
  for (const side of [-1, 1]) k.box(upper, [side * (door / 2 + .05), 1.37, z + .08], [.12, 2.36, .18], b.trim);
  k.box(base, [0, .23, z + .2], [door + .3, .06, .6], "#ecdec3", .03);
  k.box(upper, [0, 2.62, z + .08], [door + .23, .13, .18], b.trim);
  // Facade bands, recessed upper windows, rooflines and base courses.
  k.box(upper, [0, 3.45, 0], [b.w + .22, .2, b.d + .22], "#eedfc3");
  if (b.floors > 1) {
    k.box(upper, [0, 5.15, 0], [b.w, 3.2, b.d], b.wall, .07);
    const n = Math.max(2, Math.floor(b.w / 3.3));
    for (let i = 0; i < n; i++) windowFrame(k, upper, (i - (n - 1) / 2) * (b.w / n), 5.15, z + .06, 1.2, 1.65, b.trim, true);
    for (const side of [-1, 1]) {
      const face = new THREE.Group(); face.position.set(side * b.w / 2, 0, 0); face.rotation.y = side * Math.PI / 2; upper.add(face);
      for (const zz of [-b.d * .27, b.d * .23]) windowFrame(k, face, zz, 5.15, .06, 1.2, 1.65, b.trim, true);
    }
    if (["cafe", "fashion", "home", "salon", "studio"].includes(b.type)) balcony(k, upper, 0, z, b.w * .71, b.trim);
    k.box(upper, [0, 6.84, 0], [b.w + .25, .2, b.d + .25], "#f0e1c7");
  }
  for (const side of [-1, 1]) k.box(base, [side * (b.w / 2 - .1), .44, 0], [.25, .45, b.d + .05], "#c5ae8a");
  if (b.roof === "hip") hipRoof(k, upper, b.w + .65, b.d + .65, h, b.type === "market" ? 1.45 : 1.55, "#bd8864");
  else {
    k.box(upper, [0, h - .13, 0], [b.w + .4, .22, b.d + .4], "#e7d6b7");
    for (const side of [-1, 1]) {
      k.box(upper, [side * b.w / 2, h + .28, 0], [.2, .72, b.d], b.wall);
      k.box(upper, [0, h + .28, side * b.d / 2], [b.w, .72, .2], b.wall);
      k.box(upper, [0, h + .67, side * b.d / 2], [b.w + .2, .11, .33], "#f0e1c7");
    }
    if (b.roof === "pergola") {
      const pw = b.w * .66, pd = b.d * .56, py = h + 2.3;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(upper, [sx * pw / 2, h + 1.1, sz * pd / 2], [.13, 2.2, .13], P.darkWood);
      for (const sx of [-1, 1]) k.box(upper, [sx * pw / 2, py, 0], [.14, .17, pd + .5], P.darkWood);
      for (let i = 0; i < 13; i++) k.box(upper, [-pw / 2 + i * pw / 12, py + .1, 0], [.13, .15, pd + .5], P.wood);
      pot(k, upper, -pw * .35, -pd * .28, 1.2, h, true); pot(k, upper, pw * .35, pd * .28, 1.2, h);
      k.box(upper, [0, h + .3, 0], [2.1, .3, 1.1], "#b8755c", .14);
    } else {
      // Rooftop tank and small service enclosure, familiar Dakar roof silhouettes.
      k.cylinder(upper, [b.w * .28, h + .55, -b.d * .25], .56, .56, .95, "#5a6861", 20);
      k.cylinder(upper, [b.w * .28, h + 1.06, -b.d * .25], .59, .59, .08, "#40544e", 20);
      k.tube(upper, [[b.w * .28 + .45, h + .8, -b.d * .25], [b.w * .45, h + .8, -b.d * .25], [b.w * .45, h - .2, -b.d * .25]], .045, "#c2b99d", 4);
    }
  }
  const sub = { cafe: "CAFÉ TOUBA · TERRASSE", fashion: "COUTURE & TISSUS WAX", market: "ÉPICES · FRUITS · TERANGA", records: "VINYLES · MBALAX · HIP-HOP", garage: "MÉCANIQUE · ENTRETIEN", salon: "TRESSES · BEAUTÉ", studio: "ENREGISTREMENT · RÉPÉTITION", dance: "DANSE · PERCUSSIONS", home: "BIENVENUE" }[b.type];
  if (b.type !== "home") {
    const sw = Math.min(b.w - 1, b.type === "market" ? 10 : 8);
    k.box(upper, [0, 3.07, z + .24], [sw + .16, .72, .2], P.darkWood);
    k.label(upper, b.name, [0, 3.07, z + .35], sw, .65, { bg: b.trim, sub, border: "#c9b68e" });
    if (b.type !== "garage" && b.type !== "dance") for (const side of [-1, 1]) awning(k, upper, side * (b.w * .3), 2.7, z + .2, b.w * .36, b.trim);
  } else {
    k.label(upper, b.id === "home-jardin" ? "08" : "12", [door / 2 + .45, 1.8, z + .18], .35, .35, { bg: b.trim });
    for (const side of [-1, 1]) pot(k, base, side * 1.45, z + .65, 1.05, .2, true);
  }
  // Brass wall lanterns and practical signage around entries.
  for (const side of [-1, 1]) {
    k.box(upper, [side * (door / 2 + .28), 2.25, z + .26], [.09, .32, .24], P.metal);
    k.box(upper, [side * (door / 2 + .28), 2.23, z + .39], [.16, .24, .16], "#e2c382", .025);
  }
  const furniture = new THREE.Group(); base.add(furniture);
  const localObstacles = furnish ? createStudyInteriors(k, furniture, b) : [];
  for (const o of localObstacles) obstacles.push(b.facing === 1 ? { x: o.x + b.x, z: o.z + b.z, w: o.w, d: o.d } : { x: b.x - o.x - o.w, z: b.z - o.z - o.d, w: o.w, d: o.d });
  obstacles.push(...studyWalls(b));
  return { base, upper };
}

export function bench(k: StudyKit, g: THREE.Object3D, x: number, z: number, yaw = 0) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = yaw; g.add(b);
  for (const side of [-1, 1]) {
    k.box(b, [side * .7, .42, 0], [.09, .44, .5], P.metal);
    k.box(b, [side * .7, .75, -.23], [.07, .7, .08], P.metal);
    k.tube(b, [[side * .8, .55, .25], [side * .8, .8, .2], [side * .8, .8, -.2]], .035, P.metal, 6);
  }
  for (let i = 0; i < 4; i++) k.box(b, [0, .64, -.2 + i * .135], [1.7, .07, .1], P.wood);
  for (let i = 0; i < 3; i++) k.box(b, [0, .85 + i * .13, -.25], [1.7, .1, .07], P.wood);
}
export function lamp(k: StudyKit, g: THREE.Object3D, x: number, z: number) {
  k.cylinder(g, [x, .38, z], .17, .24, .55, P.metal);
  k.cylinder(g, [x, 2.2, z], .065, .09, 4, P.metal);
  k.tube(g, [[x, 3.8, z], [x, 4.5, z], [x + .6, 4.65, z], [x + 1.05, 4.35, z]], .055, P.metal, 12);
  k.cylinder(g, [x + 1.05, 4.3, z], .2, .34, .16, P.metal);
  k.cylinder(g, [x + 1.05, 4.21, z], .29, .29, .03, "#edda9c");
}
export function poster(k: StudyKit, g: THREE.Object3D, x: number, z: number, yaw: number, title: string, sub: string, color: string) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw; g.add(root);
  k.box(root, [0, 1.6, 0], [1.03, 1.55, .12], "#5c6757");
  k.label(root, title, [0, 1.6, .066], .92, 1.42, { bg: color, fg: "#faedcc", sub });
}
export function terraceTable(k: StudyKit, g: THREE.Object3D, x: number, z: number, umbrella = false) {
  k.cylinder(g, [x, .43, z], .045, .055, .46, P.metal);
  k.cylinder(g, [x, .24, z], .33, .37, .055, P.metal);
  k.cylinder(g, [x, .83, z], .54, .54, .09, "#c8a778", 24);
  k.cylinder(g, [x + .17, .925, z], .06, .05, .13, "#f0dec0", 12);
  k.cylinder(g, [x - .2, .9, z - .1], .09, .1, .04, "#ead9ba", 16);
  for (const s of [-1, 1]) {
    const xx = x + s * .89;
    k.box(g, [xx, .65, z], [.48, .1, .48], "#b78a5b", .08);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(g, [xx + sx * .17, .42, z + sz * .17], [.045, .45, .045], P.metal);
    k.tube(g, [[xx + s * .23, .67, z - .22], [xx + s * .28, 1.18, z - .19], [xx + s * .28, 1.21, z + .19], [xx + s * .23, .67, z + .22]], .035, P.metal);
    for (let row = 0; row < 3; row++) k.box(g, [xx + s * .26, .9 + row * .1, z], [.05, .075, .4], "#b78a5b");
  }
  if (umbrella) {
    k.cylinder(g, [x, 1.65, z], .035, .035, 2.9, P.wood);
    const canopy = new THREE.ConeGeometry(1.48, .48, 12, 1, true); const material = k.mat("#ddd3ae"); material.side = THREE.DoubleSide;
    k.mesh(g, canopy, [x, 2.98, z], material);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      k.tube(g, [[x, 3.22, z], [x + Math.cos(a) * 1.48, 2.75, z + Math.sin(a) * 1.48]], .016, "#ac9a77", 1);
    }
  }
}
function streets(k: StudyKit, g: THREE.Group, obstacles: StudyObstacle[]) {
  // Two urban blocks, a central avenue and a quieter perimeter lane.
  k.box(g, [0, -.16, 0], [96, .28, 94], "#b9ba94", .1);
  k.box(g, [0, -.015, 0], [92, .06, 86], "#777d75", .06);
  for (const sign of [-1, 1]) {
    k.box(g, [0, .08, sign * 23], [75, .22, 32], "#d8cbb0", .3);
    k.box(g, [0, .197, sign * 23], [73.9, .035, 31.1], "#ded3b9", .2);
    // Continuous kerb segments with expansion joints.
    for (let i = -37; i < 37; i += 1.5) for (const edge of [sign * 7.1, sign * 38.9]) k.box(g, [i + .72, .16, edge], [1.43, .25, .28], "#e5d9bf", .025);
    for (let i = -36; i < 36; i += 1.6) for (const zz of [sign * 7.8, sign * 9.4]) k.box(g, [i + .8, .222, zz], [1.57, .012, 1.54], (Math.round(i * 10) % 3 === 0 ? "#d8c9aa" : "#e4d6ba"), .012);
    // Parking bays leave a four metre traffic channel down the center.
    for (let x = -30; x < 32; x += 6.4) {
      k.box(g, [x, .022, sign * 5.4], [.08, .016, 2.6], "#d9d1b6", 0);
      k.box(g, [x + 3.1, .022, sign * 6.7], [6.2, .016, .08], "#d9d1b6", 0);
    }
  }
  for (let x = -34; x < 36; x += 5.6) k.box(g, [x, .022, 0], [2.6, .015, .1], "#e5d6a4", 0);
  for (const x of [-37.8, 37.8]) for (const z of [-6, 6]) k.box(g, [x, .028, z], [5.5, .02, .14], "#e3dbc6", 0);
  for (const x of [-20, 19]) for (let z = -5.8; z < 6; z += 1.05) k.box(g, [x, .03, z], [2.6, .02, .52], "#e5dfcc", .008);
  for (const x of [-40, 40]) for (let z = -32; z < 35; z += 6) k.box(g, [x, .02, z], [.1, .014, 2.8], "#ded4b8", 0);
  // Drain grilles, bollards and tree pits ground the human scale.
  for (const x of [-32, -8, 16, 34]) for (const z of [-7.65, 7.65]) {
    k.box(g, [x, .231, z], [.55, .02, .4], "#747d72", .02);
    for (let i = 0; i < 6; i++) k.box(g, [x - .21 + i * .08, .246, z], [.035, .01, .3], "#414f4b", 0);
  }
  for (const x of [-35.5, -22, 2, 18, 35.5]) for (const z of [-8.1, 8.1]) {
    k.cylinder(g, [x, .63, z], .09, .11, .8, "#59665a", 12);
    k.cylinder(g, [x, .99, z], .095, .095, .045, "#cbb78d", 12);
    obstacles.push({ x: x - .12, z: z - .12, w: .24, d: .24 });
  }
  for (const x of [-34, -9, 18, 35]) for (const z of [-9, 9]) { lamp(k, g, x, z); obstacles.push({ x: x - .25, z: z - .25, w: .5, d: .5 }); }
  for (const [x, z, scale] of [[-36, -29, 1.3], [-22, -30, 1.15], [-8, -31, 1.25], [9, -31, 1.3], [30, -31, 1.35], [-36, 31, 1.1], [32, 32, 1.2], [4, 33, 1.05]]) {
    tree(k, g, x, z, scale); obstacles.push({ x: x - .25, z: z - .25, w: .5, d: .5 });
  }
  for (const [x, z, h] of [[-36, -8.8, 5.5], [6, -9, 6.2], [35, -9, 6.8], [-35.5, 9, 6.7], [3, 9, 5.4], [35, 9, 6.2]]) {
    k.box(g, [x, .23, z], [1.4, .06, 1.4], "#b5af8a", .1); palm(k, g, x, z, h);
    obstacles.push({ x: x - .3, z: z - .3, w: .6, d: .6 });
  }
  // Terrace tucked beside the cafe, clear of the central entrance.
  for (const [x, z] of [[-32, -8.9], [-26, -8.9]]) { terraceTable(k, g, x, z, true); obstacles.push({ x: x - 1.2, z: z - .65, w: 2.4, d: 1.3 }); }
  k.label(g, "CAFÉ TOUBA", [-33.7, 1, -9.7], 1.1, 1.3, { bg: "#3f6f61", sub: "DÉGG DÉGG · TERANGA" });
  bench(k, g, 12, -8.8); bench(k, g, -5, 8.8, Math.PI);
  // Garden between southern storefronts, with a continuous path into the rear court.
  k.box(g, [-2, .23, 24], [8.3, .035, 26], "#c3bd9c", .25);
  for (let z = 12; z < 37; z += 1.3) k.box(g, [-2, .258, z], [2.4, .025, 1.15], "#e3d6b8", .06);
  for (const x of [-5, 1]) for (const z of [19, 28]) {
    k.box(g, [x, .47, z], [2.4, .5, 3.7], "#bfae86", .2);
    k.box(g, [x, .73, z], [2.1, .05, 3.4], "#867755", .1);
    for (let i = 0; i < 6; i++) k.ellipsoid(g, [x + (i % 2 ? .4 : -.4), .95, z - 1.2 + Math.floor(i / 2) * 1.2], [.65, .35, .65], leafColors[i % 5]);
    obstacles.push({ x: x - 1.2, z: z - 1.85, w: 2.4, d: 3.7 });
  }
  tree(k, g, -5, 28, .95, true);
  bench(k, g, -6.5, 14, Math.PI / 2); bench(k, g, 2.2, 24, -Math.PI / 2);
  for (const [x, z] of [[-9, 28], [12, 30], [26, 31]]) {
    pot(k, g, x, z, 1.35, .2, true); obstacles.push({ x: x - .5, z: z - .5, w: 1, d: 1 });
  }
  // Rear garden walls, real thresholds and low metal fences.
  for (const z of [-36.8, 36.8]) {
    k.box(g, [0, .58, z], [70, .8, .3], "#cdbd9e");
    for (let x = -34; x <= 34; x += 4) k.box(g, [x, .83, z], [.4, 1.35, .4], "#e2d0ad");
    rail(k, g, 0, .73, z, 69, "#697665");
    obstacles.push({ x: -35, z: z - .18, w: 70, d: .36 });
  }
  // Original fictional event posters reference Dakar music, sport and art.
  poster(k, g, 16.9, -12.5, .0, "MBALAX", "LIVE À DAKAR · 221", "#a55243");
  poster(k, g, 18.1, -12.5, .0, "SABAR", "DANSE & PERCUSSION", "#386c69");
  poster(k, g, 19.3, -12.5, .0, "LAMB", "DIMANCHE · ARÈNE", "#ba9349");
  // Street names on slim posts rather than floating labels.
  for (const [x, z, text] of [[-36.5, -6, "RUE DE LA TERANGA"], [36.5, 7, "PASSAGE DES ARTISTES"]] as [number, number, string][]) {
    k.cylinder(g, [x, 1.6, z], .035, .04, 2.8, P.metal);
    k.label(g, text, [x, 2.75, z + .05], 2.3, .35, { bg: "#325d64", font: "600" });
  }
}
export type StudyVehicle = { url: string; x: number; z: number; yaw: number; label: string; length: number; width: number };
export const STUDY_VEHICLES: StudyVehicle[] = [
  { url: "/models/city-study/vehicles/dakar-taxi.glb", x: -15, z: -5.25, yaw: Math.PI / 2, label: "Dakar taxi", length: 4.5, width: 1.9 },
  { url: "/models/city-study/vehicles/dakar-car-rapide.glb", x: 9, z: 5.25, yaw: -Math.PI / 2, label: "Car rapide", length: 5.7, width: 2.5 },
  { url: "/models/city-study/vehicles/teranga-sedan.glb", x: 27, z: -17, yaw: 0, label: "Garage sedan", length: 4.5, width: 1.9 },
];
export function createCityStudy() {
  const kit = new StudyKit(), root = new THREE.Group(), fixed = new THREE.Group(), roofs = new THREE.Group(), vehicles = new THREE.Group();
  root.name = "Dakar Life two-block art study"; fixed.name = "Streets, ground floors and furnishings"; roofs.name = "Upper floors and street facades"; vehicles.name = "Vehicles";
  root.add(fixed, roofs, vehicles);
  const obstacles: StudyObstacle[] = [];
  streets(kit, fixed, obstacles);
  for (const building of STUDY_BUILDINGS) makeBuilding(kit, fixed, roofs, building, obstacles);
  for (const v of STUDY_VEHICLES) {
    const sideways = Math.abs(Math.sin(v.yaw)) > .5, w = sideways ? v.length : v.width, d = sideways ? v.width : v.length;
    obstacles.push({ x: v.x - w / 2, z: v.z - d / 2, w, d });
  }
  bakeStudyGroup(fixed); bakeStudyGroup(roofs);
  let disposed = false;
  const ready = Promise.all(STUDY_VEHICLES.map(async v => {
    const asset = await new GLTFLoader().loadAsync(v.url);
    if (disposed) { disposeStudy(asset.scene); return; }
    const group = asset.scene; group.name = v.label; group.position.set(v.x, v.label === "Garage sedan" ? .21 : .03, v.z); group.rotation.y = v.yaw;
    group.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } }); vehicles.add(group);
  }));
  return { root, fixed, roofs, obstacles, ready, setCutaway(on: boolean) { roofs.visible = !on; }, dispose() { disposed = true; disposeStudy(root); kit.dispose(); root.removeFromParent(); } };
}
