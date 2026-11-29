import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { DakarMaterialLibrary, MaterialRole } from './dakar-materials';
import { getFurnitureDefinition } from './furniture-catalog';
import { buildBathroomFurniture } from './furniture-bathroom-art';
type V3 = [
    number,
    number,
    number
];
const C = { linen: '#c7bca5', cream: '#e5dfcf', ink: '#3d4b48', wood: '#a77c50', dark: '#634a35', metal: '#413f3a', brass: '#a68c56', clay: '#b57558', leaf: '#65754b', rose: '#b58378', sage: '#88937e' };
/** Original authored household kit. No source meshes, textures or branded trade dress. */
export class FurnitureBuilder {
    root = new THREE.Group();
    mats = new Map<string, THREE.MeshStandardMaterial>();
    constructor(public library: DakarMaterialLibrary, public bevelSegments = 2) { }
    mat(role: MaterialRole, color: string, roughness?: number) { const key = role + color + (roughness ?? ''); let m = this.mats.get(key); if (m)
        return m; m = (this.library.furnitureMaterial?.(role, '#ffffff') ?? this.library.material(role, '#ffffff')).clone(); m.color.set(color); if (roughness !== undefined)
        m.roughness = roughness; m.name = `Furniture ${role} ${color}`; m.userData.materialRole = role; this.mats.set(key, m); return m; }
    mesh(g: THREE.BufferGeometry, m: THREE.MeshStandardMaterial, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; this.root.add(o); return o; }
    box(p: V3, s: V3, m: THREE.MeshStandardMaterial, b = .015, r: V3 = [0, 0, 0]) { return this.mesh(b > 0 ? new RoundedBoxGeometry(...s, this.bevelSegments, Math.min(b, ...s.map(v => v * .32))) : new THREE.BoxGeometry(...s), m, p, r); }
    ball(p: V3, s: V3, m: THREE.MeshStandardMaterial) { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(...s); return this.mesh(g, m, p); }
    cylinder(p: V3, top: number, bottom: number, h: number, m: THREE.MeshStandardMaterial, n = 16) { return this.mesh(new THREE.CylinderGeometry(top, bottom, h, n, 1), m, p); }
    rod(a: V3, b: V3, r: number, m: THREE.MeshStandardMaterial, n = 8) { const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), d = end.clone().sub(start); const o = this.mesh(new THREE.CylinderGeometry(r, r, d.length(), n, 1), m, start.clone().add(end).multiplyScalar(.5).toArray() as V3); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; }
    curve(points: V3[], radius: number, m: THREE.MeshStandardMaterial, steps = 24, closed = false) { return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), steps, radius, 5, closed), m); }
    lathe(points: [
        number,
        number
    ][], m: THREE.MeshStandardMaterial, p: V3 = [0, 0, 0], segments = 20) { return this.mesh(new THREE.LatheGeometry(points.map(v => new THREE.Vector2(...v)), segments), m, p); }
    cushion(p: V3, s: V3, m: THREE.MeshStandardMaterial, seam: THREE.MeshStandardMaterial, tilt = 0) {
        const o = this.box(p, s, m, Math.min(s[1] * .37, .105), [tilt, 0, 0]);
        const pts: V3[] = [];
        const vertical = s[1] > s[2] * 1.3, side = vertical ? s[1] : s[2];
        const rad = Math.min(.065, s[0] * .1, side * .15);
        for (let corner = 0; corner < 4; corner++) {
            const angle = -Math.PI / 2 + corner * Math.PI / 2;
            const cx = (corner === 0 || corner === 1 ? 1 : -1) * (s[0] / 2 - rad), cz = (corner === 1 || corner === 2 ? 1 : -1) * (side / 2 - rad);
            for (let j = 0; j < 5; j++) {
                const a = angle + j * Math.PI / 8;
                pts.push(vertical ? [cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, 0] : [cx + Math.cos(a) * rad, 0, cz + Math.sin(a) * rad]);
            }
        }
        const pipe = this.curve(pts, .004, seam, 32, true);
        const cushion = new THREE.Group();
        cushion.position.copy(o.position);
        cushion.quaternion.copy(o.quaternion);
        o.position.set(0, 0, 0);
        o.quaternion.identity();
        cushion.add(o, pipe);
        this.root.add(cushion);
        return cushion;
    }
    legs(w: number, d: number, h: number, metal = false) { const m = this.mat(metal ? 'metal' : 'wood', metal ? C.metal : C.dark); for (const x of [-1, 1])
        for (const z of [-1, 1])
            this.rod([x * w / 2, h, z * d / 2], [x * (w / 2 + .025), .025, z * (d / 2 + .025)], metal ? .014 : .027, m); }
    finish(id: string) { this.root.name = `Dakar furniture ${id}`; this.root.updateMatrixWorld(true); const groups = new Map<THREE.Material, THREE.BufferGeometry[]>(); this.root.traverse(o => { if (!(o instanceof THREE.Mesh))
        return; const old = o.geometry, g = old.index ? old.toNonIndexed() : old.clone(); g.applyMatrix4(o.matrixWorld); const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2); const role = (o.material as THREE.MeshStandardMaterial).userData.materialRole, metres = role === 'fabric' ? .45 : role === 'wood' ? .9 : 1; for (let i = 0; i < p.count; i += 3) {
        const ax = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ay = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), az = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
        for (let j = i; j < i + 3; j++) {
            uv[j * 2] = (ay >= ax && ay >= az ? p.getX(j) : ax > az ? p.getZ(j) : p.getX(j)) / metres;
            uv[j * 2 + 1] = (ay >= ax && ay >= az ? -p.getZ(j) : p.getY(j)) / metres;
        }
    } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const m = o.material as THREE.Material; if (!groups.has(m))
        groups.set(m, []); groups.get(m)!.push(g); old.dispose(); }); this.root.clear(); this.root.position.set(0, 0, 0); this.root.quaternion.identity(); this.root.scale.set(1, 1, 1); this.root.updateMatrixWorld(true); for (const [m, parts] of groups) {
        const g = mergeGeometries(parts, false);
        parts.forEach(p => p.dispose());
        if (!g)
            continue;
        g.computeBoundingBox();
        g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, m);
        mesh.name = m.name;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.dakarTextured = true;
        this.root.add(mesh);
    } this.root.userData.furnitureId = id; return this.root; }
}
function sofa(b: FurnitureBuilder, color?: string, variant = 'sofa') {
    const fabric = b.mat('fabric', color ?? C.linen, .93), seam = b.mat('fabric', '#b0a58f', .96), wood = b.mat('wood', C.dark), cream = b.mat('fabric', C.cream);
    const love = /love|two/.test(variant), armchair = /armchair|lounge-chair/.test(variant), w = armchair ? .91 : love ? 1.72 : 2.32, count = armchair ? 1 : love ? 2 : 3;
    b.legs(w - .26, .68, .18);
    b.box([0, .24, 0], [w - .06, .23, .87], fabric, .07);
    b.box([0, .68, -.37], [w - .23, .66, .19], fabric, .07, [-.09, 0, 0]);
    for (const x of [-1, 1])
        b.box([x * (w / 2 - .105), .54, .015], [.21, .48, .95], fabric, .085);
    for (let i = 0; i < count; i++) {
        const x = -w / 2 + .24 + (i + .5) * (w - .48) / count;
        b.cushion([x, .44, .075], [(w - .5) / count, .18, .68], fabric, seam);
        b.cushion([x, .76, -.245], [(w - .5) / count, .44, .18], fabric, seam, -.14);
    }
    if (!armchair) {
        const p = b.cushion([-w / 2 + .44, .71, .01], [.36, .38, .14], cream, seam, -.24);
        p.rotation.z = .22;
        const pillow = b.cushion([w / 2 - .4, .71, .04], [.37, .36, .15], b.mat('fabric', C.sage), seam, -.19);
        pillow.rotation.z = -.2;
    }
    b.box([0, .17, .45], [w - .15, .035, .02], wood, .008);
    if (/slipcover/.test(variant)) {
        for (const z of [-.435, .445])
            b.box([0, .205, z], [w - .04, .24, .025], fabric, .014);
        for (const x of [-1, 1])
            b.box([x * (w / 2 - .008), .205, 0], [.025, .24, .84], fabric, .014);
    }
    if (/draped/.test(variant)) {
        const previous = b.root.children.length;
        cloth(b, '#657c85', 'back');
        const added = b.root.children.slice(previous), g = new THREE.Group();
        added.forEach(o => g.add(o));
        g.position.set(-w * .24, .47, -.26);
        g.scale.set(.55, 1, .8);
        g.rotation.z = -.08;
        b.root.add(g);
    }
}
function loungeChair(b: FurnitureBuilder, color?: string) {
    const wood = b.mat('wood', C.wood), fabric = b.mat('fabric', color ?? '#d7c8a9'), seam = b.mat('fabric', '#b4a587');
    for (const x of [-.34, .34]) {
        b.curve([[x, .04, .36], [x, .16, .35], [x, .38, .23], [x, .45, -.25], [x, .75, -.37], [x, 1.01, -.32]], .027, wood, 24);
        b.curve([[x, .05, -.39], [x, .24, -.34], [x, .58, .24], [x, .67, .3], [x, .67, -.21]], .025, wood, 18);
        b.box([x, .67, 0], [.07, .045, .55], wood, .022);
    }
    b.rod([-.34, .27, -.31], [.34, .27, -.31], .021, wood);
    b.rod([-.34, .32, .29], [.34, .32, .29], .021, wood);
    b.cushion([0, .44, .045], [.61, .12, .61], fabric, seam);
    b.cushion([0, .75, -.25], [.6, .59, .13], fabric, seam, -.17);
}
function coffeeTable(b: FurnitureBuilder, color?: string, variant = 'coffee-table') { const wood = b.mat('wood', color ?? C.wood), dark = b.mat('wood', C.dark), metal = b.mat('metal', C.metal); if (/round/.test(variant)) {
    b.cylinder([0, .46, 0], .47, .47, .045, wood, 32);
    for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3;
        b.rod([Math.sin(a) * .31, .43, Math.cos(a) * .31], [Math.sin(a) * .39, .02, Math.cos(a) * .39], .025, dark);
    }
}
else {
    b.box([0, .45, 0], [1.12, .055, .59], wood, .05);
    for (const x of [-.43, .43]) {
        b.box([x, .23, 0], [.045, .42, .46], dark, .016);
        b.box([x, .03, 0], [.08, .04, .49], metal, .01);
    }
    b.box([0, .19, 0], [.9, .025, .42], wood, .01);
} }
function cloth(b: FurnitureBuilder, color: string, style = 'drape') {
    const m = b.mat('fabric', color, .98), edge = b.mat('fabric', C.cream, .98);
    if (style === 'folded') {
        for (let k = 0; k < 3; k++) {
            b.box([k * .012, .028 + k * .047, 0], [.47, .045, .35], k === 1 ? edge : m, .017);
            for (const z of [-.17, .17])
                b.rod([-.2, .03 + k * .047, z], [.22, .03 + k * .047, z], .003, edge, 5);
        }
        return;
    }
    const cols = 18, rows = 16, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        for (let i = 0; i <= cols; i++) {
            const u = i / cols, x = (u - .5) * .76;
            const y = style === 'back' ? .49 - .48 * v : .14 - .12 * Math.max(0, (v - .58) / .42);
            const z = style === 'back' ? .08 * Math.sin(v * Math.PI) - .015 : (v - .5) * 1.03;
            pos.push(x, y + .015 * Math.sin(u * Math.PI * 10) * (.4 + v), z + .018 * Math.sin(u * Math.PI * 10));
            uv.push(u, v);
            if (i < cols && j < rows) {
                const k = j * (cols + 1) + i;
                idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
            }
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    m.side = THREE.DoubleSide;
    b.mesh(g, m);
    for (let i = 0; i < 18; i++) {
        const x = (i / 17 - .5) * .76, y = style === 'back' ? .015 : .018, z = style === 'back' ? .015 : .515;
        b.rod([x, y, z], [x + .008, y - .012, z + .04], .0025, edge, 4);
    }
}
function books(b: FurnitureBuilder, candle = false) { const pages = b.mat('paint', '#d7cbb4'), ink = b.mat('paint', C.ink), colors = [C.clay, C.sage, '#596e7c']; for (let k = 0; k < 3; k++) {
    const y = .025 + k * .046, w = .27 - k * .018, d = .2 + k * .008, x = k === 1 ? .02 : -.008;
    const cover = b.mat('paint', colors[k]);
    b.box([x, y, 0], [w, .036, d], pages, .003);
    for (const s of [-1, 1])
        b.box([x, y + s * .021, 0], [w + .012, .007, d + .014], cover, .003);
    b.box([x - w / 2 - .003, y, 0], [.012, .042, d + .01], cover, .004);
    for (let line = 0; line < 3; line++)
        b.box([x, y - .01 + line * .009, d / 2 + .001], [w * .89, .0015, .002], ink, 0);
    b.box([x, y + .026, 0], [w * .45, .001, d * .07], ink, 0);
} if (candle) {
    const ceramic = b.mat('paint', C.cream);
    b.lathe([[0, 0], [.056, 0], [.06, .01], [.06, .105], [.053, .11], [.048, .1], [.048, .015], [0, .015]], ceramic, [.065, .15, .01], 16);
    b.cylinder([.065, .25, .01], .046, .046, .006, b.mat('paint', '#dbcfb2'), 16);
    b.rod([.065, .253, .01], [.065, .268, .01], .002, ink, 5);
} }
function basket(b: FurnitureBuilder, color: string, hamper = false, bag = false) {
    const woven = b.mat('fabric', color), dark = b.mat('fabric', C.dark), h = hamper ? .54 : bag ? .3 : .37, rx = hamper ? .18 : bag ? .23 : .2, rz = hamper ? .16 : bag ? .1 : .17;
    const shape = b.lathe([[0, 0], [.15, 0], [.17, .02], [.205, h], [.19, h + .015], [.177, .055], [0, .055]], woven);
    shape.scale.z = rz / .2;
    shape.scale.x = rx / .2;
    for (let k = 0; k < 9; k++) {
        const y = .035 + k * (h - .04) / 8;
        const radius = .16 + .04 * y / h;
        const pts: V3[] = [];
        for (let i = 0; i < 28; i++) {
            const a = i * Math.PI / 14;
            pts.push([Math.cos(a) * radius * rx / .2, y, Math.sin(a) * radius * rz / .2]);
        }
        b.curve(pts, .004, k % 3 === 0 ? dark : woven, 28, true);
    }
    for (const sign of [-1, 1])
        b.curve([[sign * rx * .7, h - .03, -rz * .5], [sign * rx * .9, h + .11, -rz * .4], [sign * rx * .9, h + .11, rz * .4], [sign * rx * .7, h - .03, rz * .5]], .012, woven, 16);
    if (!hamper && !bag)
        for (let i = 0; i < 18; i++) {
            const a = i * Math.PI / 9;
            b.rod([Math.cos(a) * rx * .8, .03, Math.sin(a) * rz * .8], [Math.cos(a) * rx, h - .01, Math.sin(a) * rz], .0035, woven, 5);
        }
}
function plant(b: FurnitureBuilder, color: string, small = false, empty = false) {
    const pot = b.mat('paint', C.clay), soil = b.mat('paint', '#4a4134'), leaf = b.mat('paint', color), stem = b.mat('wood', '#68704a');
    const ph = small ? .25 : .35, pr = small ? .14 : .2;
    b.lathe([[0, 0], [pr * .72, 0], [pr * .9, .02], [pr, ph - .02], [pr * .97, ph], [pr * .86, ph], [pr * .78, .04], [0, .04]], pot);
    for (let k = 0; k < 5; k++)
        b.cylinder([0, ph * .16 + k * ph * .15, 0], pr * (.77 + k * .04), pr * (.77 + k * .04), .009, pot, 20);
    b.cylinder([0, ph - .025, 0], pr * .84, pr * .84, .012, soil, 20);
    if (empty)
        return;
    const height = small ? .37 : .95;
    for (let s = 0; s < 3; s++) {
        const angle = s * Math.PI * 2 / 3, x = Math.cos(angle) * .07, z = Math.sin(angle) * .07;
        b.curve([[0, ph, 0], [x * .5, ph + height * .45, z * .5], [x, ph + height, z]], .009, stem, 12);
        for (let k = 0; k < 4; k++) {
            const a = angle + k * 2.4, y = ph + height * (.24 + k * .18), len = small ? .13 : .23;
            const cx = x + Math.cos(a) * len * .6, cz = z + Math.sin(a) * len * .6;
            b.rod([x, y, z], [cx, y + .02, cz], .004, stem, 5);
            const geometry = new THREE.SphereGeometry(1, 8, 4);
            geometry.scale(len * .5, .018, len);
            const l = b.mesh(geometry, leaf, [cx, y + .035, cz]);
            l.rotation.y = -a + Math.PI / 2;
            l.rotation.z = .18;
        }
    }
}
function rug(b: FurnitureBuilder, color: string, large = false) { const main = b.mat('fabric', color), edge = b.mat('fabric', '#776c58'), w = large ? 2.85 : 2.25, d = large ? 1.97 : 1.67; b.box([0, .007, 0], [w, .014, d], main, .006); for (const x of [-1, 1])
    b.box([x * (w / 2 - .035), .015, 0], [.035, .003, d - .05], edge, .001); for (const z of [-1, 1]) {
    b.box([0, .015, z * (d / 2 - .065)], [w - .05, .003, .035], edge, .001);
    for (let i = 0; i < 34; i++)
        b.rod([(i / 33 - .5) * (w - .06), .008, z * d / 2], [(i / 33 - .5) * (w - .06), .005, z * (d / 2 + .05)], .002, main, 4);
} }
function cushionProp(b: FurnitureBuilder, color: string, key: string) { const fabric = b.mat('fabric', color), seam = b.mat('fabric', '#c3b59c'); if (/heart/.test(key)) {
    const shape = new THREE.Shape();
    shape.moveTo(0, -.2);
    shape.bezierCurveTo(-.04, -.13, -.3, .02, -.21, .14);
    shape.bezierCurveTo(-.14, .25, -.03, .19, 0, .13);
    shape.bezierCurveTo(.04, .21, .17, .25, .22, .14);
    shape.bezierCurveTo(.3, .01, .04, -.15, 0, -.2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: .08, bevelEnabled: true, bevelSegments: 3, bevelSize: .025, bevelThickness: .035, steps: 1, curveSegments: 10 });
    geo.translate(0, .22, -.04);
    b.mesh(geo, fabric);
    return;
} if (/scatter/.test(key)) {
    const a = b.cushion([-.2, .22, 0], [.42, .42, .15], fabric, seam);
    a.rotation.z = .13;
    const c = b.cushion([.22, .21, .03], [.4, .4, .15], b.mat('fabric', C.sage), seam);
    c.rotation.z = -.16;
}
else
    b.cushion([0, .23, 0], [/bolster/.test(key) ? .53 : .45, /bolster/.test(key) ? .28 : .44, .16], fabric, seam); }
function petBed(b: FurnitureBuilder, color: string, small = false) { const m = b.mat('fabric', color), seam = b.mat('fabric', C.cream); b.ball([0, .075, 0], [.46, .075, .33], m); const ring = b.mesh(new THREE.TorusGeometry(.32, .075, 8, 36), m, [0, .13, 0], [Math.PI / 2, 0, 0]); ring.scale.x = 1.35; b.cushion([0, .1, 0], [.67, .06, .42], seam, m); if (small)
    b.root.scale.setScalar(.72); }
function table(b: FurnitureBuilder, color: string, key: string) { const wood = b.mat('wood', color), dark = b.mat('wood', C.dark), metal = b.mat('metal', C.metal); const dining = /dining/.test(key), side = /side-table/.test(key), console = /console|dressing/.test(key), w = /large/.test(key) ? 2.05 : dining ? /square/.test(key) ? .78 : 1.43 : console ? .96 : side ? .5 : .97, d = console ? .4 : dining ? .8 : side ? .5 : .55, h = dining || console ? .75 : .45; b.box([0, h - .025, 0], [w, .05, d], wood, .025); for (const x of [-1, 1])
    for (const z of [-1, 1])
        b.rod([x * (w / 2 - .06), h - .055, z * (d / 2 - .06)], [x * (w / 2 - .025), .025, z * (d / 2 - .025)], .025, wood); if (console) {
    b.box([0, h - .115, .035], [w - .11, .12, d - .08], wood, .012);
    b.box([0, h - .115, d / 2 - .012], [w - .14, .09, .015], dark, .007);
    b.box([0, h - .105, d / 2 + .003], [.13, .015, .025], metal, .005);
    b.rod([-w / 2 + .04, .15, -d / 2 + .035], [w / 2 - .04, .15, -d / 2 + .035], .018, wood);
}
else if (!dining && !side)
    b.box([0, .16, 0], [w - .12, .028, d - .12], wood, .01); if (dining) {
    for (const z of [-1, 1])
        b.box([0, h - .09, z * (d / 2 - .08)], [w - .13, .095, .025], wood, .008);
    for (const x of [-1, 1])
        b.box([x * (w / 2 - .08), h - .09, 0], [.025, .095, d - .13], wood, .008);
} }
function storage(b: FurnitureBuilder, color: string, key: string) {
    const wood = b.mat('wood', color), dark = b.mat('wood', C.dark), metal = b.mat('metal', C.metal);
    const wardrobe = /wardrobe/.test(key), chest = /drawer-chest/.test(key), sideboard = /sideboard/.test(key), wall = /media-wall/.test(key), shelf = /bookcase|shelving/.test(key), vanity = /cupboard/.test(key), low = /low-media/.test(key);
    let w = wardrobe ? 1.16 : chest ? 1.07 : sideboard ? 1.72 : wall ? 1.8 : shelf ? /salon/.test(key) ? 1.25 : .8 : vanity ? .58 : 1.2;
    let h = wardrobe ? 1.98 : chest ? .76 : sideboard ? .48 : wall ? 1.44 : shelf ? 1.57 : vanity ? .73 : .34, d = wardrobe ? .5 : chest ? .44 : sideboard ? .4 : .33;
    const base = sideboard || chest ? .07 : 0;
    if (/floating/.test(key)) {
        b.box([0, .027, 0], [1.04, .054, .25], wood, .01);
        return;
    }
    for (const x of [-1, 1])
        b.box([x * (w / 2 - .013), base + h / 2, 0], [.026, h, d], wood, .006);
    for (const y of [base + .014, base + h - .014])
        b.box([0, y, 0], [w - .03, .028, d], wood, .006);
    b.box([0, base + h / 2, -d / 2 + .007], [w - .04, h - .03, .014], dark, .003);
    if (chest || sideboard) {
        const rows = chest ? 3 : 1, cols = chest ? 2 : 3;
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                const x = -w / 2 + (c + .5) * w / cols, y = base + (r + .5) * h / rows;
                b.box([x, y, d / 2], [w / cols - .012, h / rows - .014, .025], wood, .009);
                b.box([x, y + h / rows * .28, d / 2 + .017], [.12, .018, .018], metal, .007);
            }
        b.legs(w - .13, d - .12, base);
    }
    else if (wardrobe) {
        b.box([.2, base + h * .5, 0], [.024, h - .05, d - .03], wood, .005);
        b.rod([-w / 2 + .035, h - .19, 0], [.17, h - .19, 0], .011, metal);
        for (let i = 0; i < 4; i++) {
            const x = -.44 + i * .14;
            const fabric = b.mat('fabric', i % 2 ? C.cream : C.sage);
            b.curve([[x - .07, h - .36, 0], [x, h - .28, 0], [x + .07, h - .36, 0]], .004, metal, 8);
            b.box([x, h - .63, 0], [.11, .49, .1], fabric, .025);
        }
        for (let i = 0; i < 3; i++)
            b.box([.38, .42 + i * .5, 0], [.3, .025, d - .03], wood, .004);
        for (let i = 0; i < 3; i++)
            b.box([-.25, .1 + i * .08, 0], [.52, .065, .42], b.mat('fabric', i % 2 ? C.linen : C.sage), .013);
    }
    else if (wall) {
        for (const x of [-w * .32, w * .32])
            b.box([x, h / 2, 0], [.025, h - .04, d - .03], wood, .005);
        for (const y of [.25, .62, .97, 1.24])
            for (const x of [-w * .41, w * .41])
                b.box([x, y, 0], [w * .16, .025, d - .03], wood, .005);
        b.box([0, .24, 0], [w, .025, d - .03], wood, .005);
        b.box([0, 1.23, 0], [w, .025, d - .03], wood, .005);
    }
    else if (vanity) {
        b.box([0, h * .65, d / 2], [w - .06, h * .61, .022], wood, .008);
        b.box([w * .33, h * .65, d / 2 + .022], [.014, .1, .018], metal, .005);
        b.box([0, .21, 0], [w - .04, .022, d - .02], wood, .004);
    }
    else {
        const count = shelf ? 4 : 1;
        for (let r = 1; r <= count; r++)
            b.box([0, base + r * h / (count + 1), 0], [w - .04, .023, d - .02], wood, .005);
        if (/salon/.test(key))
            for (let i = 0; i < 4; i++)
                b.box([(i % 2 ? .18 : -.21), h * (i + .5) / 4, 0], [.023, h / 4, d - .02], wood, .005);
        for (let i = 0; i < (shelf ? 5 : 2); i++) {
            const cm = b.mat('paint', [C.clay, C.sage, '#6b7b85'][i % 3]);
            b.box([-w * .34 + i * .055, h / (count + 1) + .12, .015], [.045, .21 - i % 2 * .025, d * .52], cm, .003);
        }
    }
}
function bed(b: FurnitureBuilder, color: string) { const wood = b.mat('wood', color), dark = b.mat('wood', C.dark), fabric = b.mat('fabric', C.cream), duvet = b.mat('fabric', C.sage), seam = b.mat('fabric', '#a4ad98'); b.box([0, .23, 0], [1.59, .39, 2.02], wood, .025); b.box([0, .69, -.99], [1.61, .52, .075], wood, .022); for (const x of [-1, 1]) {
    for (const z of [-.46, .47]) {
        b.box([x * .802, .23, z], [.018, .24, .84], wood, .007);
        b.box([x * .816, .27, z], [.015, .018, .22], dark, .004);
    }
} b.cushion([0, .46, 0], [1.48, .19, 1.95], fabric, fabric); b.cushion([0, .57, .29], [1.51, .15, 1.39], duvet, seam); b.box([0, .66, -.24], [1.51, .045, .17], fabric, .018); for (const x of [-.38, .38])
    b.cushion([x, .6, -.66], [.64, .17, .44], fabric, seam); for (let i = 0; i < 7; i++)
    b.rod([-.63 + i * .21, .648, .16], [-.63 + i * .21, .648, .79], .0025, seam, 4); }
function officeChair(b: FurnitureBuilder, color: string, timber = false) { const shell = b.mat(timber ? 'wood' : 'paint', color), metal = b.mat('metal', C.metal), fabric = b.mat('fabric', C.sage); b.cylinder([0, .27, 0], .022, .027, .35, metal, 12); for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, x = Math.cos(a) * .23, z = Math.sin(a) * .23;
    b.rod([0, .12, 0], [x, .065, z], .016, metal);
    const wheel = b.cylinder([x, .042, z], .033, .033, .035, metal, 10);
    wheel.rotation.z = Math.PI / 2;
} b.box([0, .46, .015], [.48, .065, .43], shell, .06); b.box([0, .66, -.19], [.46, .35, .045], shell, .07, [-.13, 0, 0]); b.rod([0, .38, -.15], [0, .62, -.22], .018, metal); if (!timber)
    b.cushion([0, .505, .025], [.43, .045, .36], fabric, fabric); }
function lamp(b: FurnitureBuilder, color: string, key: string) {
    const metal = b.mat('metal', C.metal), shade = b.mat('fabric', color), white = b.mat('paint', '#e8dfc8'), wood = b.mat('wood', C.wood);
    white.emissive.set('#e2c388');
    white.emissiveIntensity = .13;
    if (/vanity/.test(key)) {
        b.box([0, .06, 0], [.56, .035, .03], metal, .01);
        for (const x of [-.21, 0, .21]) {
            b.rod([x, .06, 0], [x, .06, .045], .012, metal);
            b.ball([x, .06, .06], [.048, .048, .048], white);
        }
        return;
    }
    if (/pebble/.test(key)) {
        b.lathe([[0, 0], [.07, 0], [.08, .02], [.065, .09], [.04, .105], [0, .105]], shade);
        b.ball([0, .18, 0], [.105, .105, .105], white);
        return;
    }
    if (/mushroom/.test(key)) {
        b.cylinder([0, .017, 0], .12, .12, .033, metal, 24);
        b.cylinder([0, .14, 0], .033, .045, .24, metal);
        b.lathe([[0, .385], [.045, .38], [.1, .35], [.145, .3], [.16, .26], [.158, .245], [.15, .25], [.125, .275], [0, .3]], shade);
        b.ball([0, .28, 0], [.05, .05, .05], white);
        return;
    }
    if (/paper/.test(key)) {
        for (let i = 0; i < 3; i++) {
            const a = i * Math.PI * 2 / 3;
            b.rod([0, .26, 0], [Math.cos(a) * .14, .015, Math.sin(a) * .14], .012, wood);
        }
        b.lathe([[0, .2], [.08, .2], [.145, .27], [.16, .47], [.16, 1.22], [.14, 1.4], [.07, 1.47], [0, 1.47]], shade);
        for (let y = .25; y < 1.45; y += .09) {
            const r = y < .4 ? .15 : y > 1.35 ? .11 : .16;
            const pts: V3[] = [];
            for (let i = 0; i < 24; i++) {
                const a = i * Math.PI / 12;
                pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
            }
            b.curve(pts, .002, white, 24, true);
        }
        return;
    }
    const task = /task/.test(key), h = task ? .42 : 1.6;
    b.cylinder([0, .018, 0], task ? .095 : .18, task ? .105 : .19, .035, metal, 24);
    if (task) {
        b.rod([0, .03, 0], [-.055, .24, -.02], .012, /timber/.test(key) ? wood : metal);
        b.rod([-.055, .24, -.02], [.06, .39, .04], .012, /timber/.test(key) ? wood : metal);
        for (const p of [[-.055, .24, -.02], [.06, .39, .04]] as V3[])
            b.ball(p, [.02, .02, .02], metal);
        const o = b.lathe([[.025, .06], [.04, .04], [.075, -.035], [.075, -.045], [.065, -.045], [.023, .045]], shade, [.06, .36, .08]);
        o.rotation.x = .4;
        b.ball([.06, .335, .085], [.024, .024, .024], white);
        b.curve([[0, .04, -.015], [-.07, .19, -.035], [-.06, .3, -.03], [.05, .37, .04]], .003, metal, 15);
    }
    else {
        b.cylinder([0, h * .45, 0], .012, .016, h * .87, metal, 12);
        b.lathe([[.14, h - .34], [.225, h - .34], [.15, h], [.14, h], [.215, h - .33], [.14, h - .33]], shade);
        b.ball([0, h - .22, 0], [.038, .05, .038], white);
        for (const x of [-.13, .13])
            b.rod([0, h - .29, 0], [x, h - .31, 0], .004, metal);
    }
}
function bowl(b: FurnitureBuilder, color: string, key: string) {
    const ceramic = b.mat('paint', color, .32), dark = b.mat('paint', '#72634c'), metal = b.mat('metal', '#acb0a7', .25);
    if (/cutlery/.test(key)) {
        for (let i = 0; i < 3; i++) {
            b.box([-.06 + i * .055, .01, -.02], [.013, .012, .1], metal, .006);
            if (i === 0)
                b.ball([-.06, .012, .055], [.022, .008, .032], metal);
            else if (i === 1) {
                for (let k = 0; k < 4; k++)
                    b.box([-.018 + k * .008, .01, .06], [.004, .008, .05], metal, .002);
            }
            else
                b.box([.05, .012, .04], [.02, .014, .07], metal, .007);
        }
        return;
    }
    if (/drinking/.test(key)) {
        b.lathe([[0, 0], [.039, 0], [.046, .015], [.05, .105], [.046, .111], [.04, .104], [.034, .012], [0, .012]], ceramic);
        return;
    }
    if (/plate/.test(key)) {
        b.lathe([[0, .007], [.072, .007], [.102, .019], [.115, .025], [.118, .019], [.105, .012], [.075, 0], [0, 0]], ceramic, undefined, 28);
        return;
    }
    const pet = /feeding/.test(key), r = pet ? .13 : .08, h = pet ? .09 : .067;
    b.lathe([[0, 0], [r * .72, 0], [r, .014], [r * .96, h], [r * .82, h], [r * .7, .017], [0, .017]], ceramic);
    if (pet) {
        b.cylinder([0, .035, 0], r * .7, r * .7, .012, dark);
        for (let i = 0; i < 16; i++) {
            const a = i * 2.4, rad = .018 + Math.sqrt(i / 16) * .06;
            b.ball([Math.cos(a) * rad, .044, Math.sin(a) * rad], [.009, .006, .007], dark);
        }
    }
}
function mirror(b: FurnitureBuilder, color: string, round = false) { const frame = b.mat(round ? 'metal' : 'wood', color), glass = b.mat('glass', '#bdc9c2', .11); glass.metalness = .78; if (round) {
    const edge = b.mesh(new THREE.TorusGeometry(.355, .012, 8, 48), frame, [0, .37, 0]);
    b.mesh(new THREE.CircleGeometry(.35, 48), glass, [0, .37, .003]);
    edge.rotation.set(0, 0, 0);
}
else {
    b.box([0, .81, 0], [.51, 1.58, .04], frame, .045);
    b.box([0, .82, .024], [.454, 1.51, .006], glass, .033);
    for (const x of [-.21, .21])
        b.rod([x, 1.3, -.02], [x, .025, -.34], .015, frame);
    b.rod([-.21, .08, -.31], [.21, .08, -.31], .012, frame);
} }
function pictures(b: FurnitureBuilder, color: string, pair = false) { const wood = b.mat('wood', color), paper = b.mat('paint', C.cream), accent = b.mat('paint', C.clay), ink = b.mat('paint', C.ink); const count = pair ? 2 : 3; for (let i = 0; i < count; i++) {
    const w = pair ? .49 : .21, h = pair ? .77 : .31 + i * .06, x = (i - (count - 1) / 2) * (pair ? .56 : .24);
    b.box([x, h / 2, 0], [w, h, .035], wood, .01);
    b.box([x, h / 2, .021], [w - .035, h - .035, .012], paper, .001);
    const disk = b.mesh(new THREE.CircleGeometry(w * .23, 24), accent, [x - .03, h * .63, .029]);
    disk.scale.y = 1.2;
    b.box([x + w * .12, h * .35, .032], [w * .12, h * .43, .006], ink, .01);
    b.box([x - w * .14, h * .23, .033], [w * .23, h * .13, .007], accent, .014);
} }
function vase(b: FurnitureBuilder, color: string, clear = false) { const m = b.mat(clear ? 'glass' : 'paint', color, clear ? .13 : .58); if (clear) {
    m.transparent = true;
    m.opacity = .45;
    m.depthWrite = false;
} b.lathe(clear ? [[0, 0], [.07, 0], [.073, .015], [.076, .24], [.085, .265], [.078, .27], [.068, .25], [.063, .014], [0, .014]] : [[0, 0], [.055, 0], [.094, .035], [.11, .1], [.102, .16], [.064, .22], [.045, .25], [.05, .32], [.046, .337], [.033, .335], [.032, .26], [.057, .21], [.088, .15], [.09, .08], [.04, .02], [0, .02]], m); }
function toy(b: FurnitureBuilder, color: string, key: string) {
    const wood = b.mat('wood', color), paint = b.mat('paint', C.sage), pink = b.mat('paint', C.clay), dark = b.mat('paint', C.ink);
    if (/rattle/.test(key)) {
        b.rod([-.055, .035, 0], [.055, .035, 0], .014, wood);
        for (const x of [-.065, .065])
            b.ball([x, .035, 0], [.023, .03, .03], wood);
        for (const x of [-.03, 0, .03]) {
            const ring = b.mesh(new THREE.TorusGeometry(.018, .005, 6, 12), paint, [x, .035, 0], [0, Math.PI / 2, 0]);
            ring.rotation.y = Math.PI / 2;
        }
        return;
    }
    if (/ring/.test(key)) {
        b.cylinder([0, .016, 0], .095, .095, .032, wood);
        b.cylinder([0, .135, 0], .009, .012, .23, wood);
        for (let i = 0; i < 5; i++) {
            const r = .073 - i * .011;
            b.mesh(new THREE.TorusGeometry(r, .018, 8, 20), i % 2 ? pink : paint, [0, .05 + i * .039, 0], [Math.PI / 2, 0, 0]);
        }
        b.ball([0, .25, 0], [.025, .025, .025], wood);
        return;
    }
    if (/animal/.test(key)) {
        b.box([0, .077, 0], [.24, .026, .12], wood, .012);
        for (const x of [-.09, .09])
            for (const z of [-.07, .07]) {
                const wheel = b.cylinder([x, .04, z], .036, .036, .018, paint, 16);
                wheel.rotation.x = Math.PI / 2;
            }
        b.ball([-.015, .142, 0], [.085, .06, .048], wood);
        b.ball([.07, .185, 0], [.044, .04, .036], wood);
        for (const z of [-.02, .02]) {
            b.ball([.075, .21, z], [.015, .027, .012], pink);
            b.ball([.1, .19, z * 1.6], [.006, .006, .003], dark);
        }
        b.curve([[-.085, .14, 0], [-.12, .17, 0], [-.115, .185, 0]], .007, wood, 10);
        b.curve([[.13, .09, 0], [.17, .035, .02], [.2, .015, .04]], .0025, dark, 10);
        return;
    }
    const cols = [wood, paint, pink, b.mat('paint', '#b9aa77')];
    for (let i = 0; i < 7; i++) {
        const x = (i % 3 - 1) * .11, z = (Math.floor(i / 3) - 1) * .095;
        if (i % 3 === 0)
            b.cylinder([x, .047, z], .038, .038, .094, cols[i % 4], 12);
        else
            b.box([x, .047, z], [.085, .09, .085], cols[i % 4], .009, [0, i * .2, 0]);
    }
}
function carton(b: FurnitureBuilder, color: string) { const board = b.mat('paint', color), tape = b.mat('paint', '#c8b891'), dark = b.mat('paint', '#66563e'); b.box([0, .2, 0], [.58, .4, .4], board, .008); b.box([0, .405, 0], [.065, .005, .4], tape, .001); for (const x of [-.25, .25])
    b.box([x, .407, 0], [.03, .003, .37], tape, .001); for (const z of [-.202, .202]) {
    b.box([0, .3, z], [.12, .027, .002], dark, .01);
    b.box([-.17, .17, z], [.05, .07, .003], tape, .002);
} }
function coatRack(b: FurnitureBuilder, color: string) { const m = b.mat('wood', color), metal = b.mat('metal', C.metal); b.cylinder([0, .023, 0], .22, .23, .045, metal, 24); b.rod([0, .04, 0], [0, 1.65, 0], .022, m, 12); for (let i = 0; i < 7; i++) {
    const a = i * 2.4, y = .9 + i * .105, x = Math.cos(a) * .18, z = Math.sin(a) * .18;
    b.curve([[0, y - .1, 0], [x * .8, y - .015, z * .8], [x, y + .035, z]], .012, m, 12);
    b.ball([x, y + .035, z], [.02, .02, .02], m);
} }
function wateringCan(b: FurnitureBuilder, color: string) { const metal = b.mat('metal', color, .44); b.lathe([[0, 0], [.068, 0], [.082, .025], [.08, .19], [.072, .21], [.06, .2], [.059, .025], [0, .025]], metal); b.curve([[-.065, .04, 0], [-.15, .08, 0], [-.16, .19, 0], [-.09, .25, 0], [.025, .22, 0]], .011, metal, 20); b.curve([[.06, .055, 0], [.11, .095, 0], [.16, .19, 0], [.2, .21, 0]], .013, metal, 18); const head = b.cylinder([.205, .212, 0], .026, .018, .018, metal, 12); head.rotation.z = -.7; }
function cornerShelves(b: FurnitureBuilder, color: string) { const m = b.mat('paint', color), metal = b.mat('metal', C.metal); for (let y = .025; y < .45; y += .19) {
    const shape = new THREE.Shape();
    shape.moveTo(-.145, -.145);
    shape.lineTo(.145, -.145);
    shape.absarc(-.145, -.145, .29, 0, Math.PI / 2, false);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: .018, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1, steps: 1, curveSegments: 12 });
    g.rotateX(-Math.PI / 2);
    b.mesh(g, m, [0, y, 0]);
} for (const [x, z] of [[-.13, -.13], [.12, -.13], [-.13, .12]])
    b.rod([x, 0, z], [x, .44, z], .008, metal); }
function sculpture(b: FurnitureBuilder, color: string) { const m = b.mat('paint', color); for (let i = 0; i < 3; i++) {
    const r = .07, h = .09 + i * .025, x = (i - 1) * .1;
    b.rod([x - r, .015, 0], [x - r, h, 0], .014, m);
    b.rod([x + r, .015, 0], [x + r, h, 0], .014, m);
    const pts: V3[] = [];
    for (let k = 0; k <= 16; k++) {
        const a = Math.PI * k / 16;
        pts.push([x + Math.cos(a) * r, h + Math.sin(a) * r, 0]);
    }
    b.curve(pts, .014, m, 16);
} b.box([0, .008, 0], [.33, .016, .085], m, .008); }
/** Every object owns its geometry/materials; shared map images belong to the library. */
export function createDakarFurniture(id: string, materials: DakarMaterialLibrary, color?: string, bevelSegments = 2): THREE.Group {
    const key = id.replace(/^furniture:/, ''), def = getFurnitureDefinition(key), tint = color ?? def?.defaultColor ?? C.linen;
    const b = new FurnitureBuilder(materials,bevelSegments);
    buildFurniture(b, key, tint);
    const group = b.finish(key);
    const bounds = new THREE.Box3().setFromObject(group), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
    for (const mesh of group.children as THREE.Mesh[]) {
        mesh.geometry.translate(-center.x, -bounds.min.y, -center.z);
        if (def)
            mesh.geometry.scale(def.dimensions[0] / size.x, def.dimensions[1] / size.y, def.dimensions[2] / size.z);
        mesh.userData.furnitureRole = (mesh.material as THREE.Material).userData.materialRole;
        projectFurnitureUV(mesh.geometry, mesh.userData.furnitureRole);
    }
    group.userData.dimensions = def?.dimensions ?? size.toArray();
    return group;
}
function plantConsole(b: FurnitureBuilder, color: string) { const metal = b.mat('metal', color); for (const x of [-.43, .43])
    for (const z of [-.135, .135])
        b.rod([x, .015, z], [x, .7, z], .009, metal); for (const y of [.12, .7]) {
    b.box([0, y, 0], [.91, .023, .31], metal, .009);
    for (const z of [-.15, .15])
        b.box([0, y + .019, z], [.91, .034, .012], metal, .005);
    for (const x of [-.45, .45])
        b.box([x, y + .019, 0], [.012, .034, .29], metal, .005);
} b.rod([-.43, .15, -.135], [.43, .68, -.135], .005, metal); }
function buildFurniture(b: FurnitureBuilder, key: string, tint: string) {
    if (buildBathroomFurniture(b, key, tint)) return;
    switch (key) {
        case 'courtyard-draped-armchair':
        case 'courtyard-armchair':
        case 'teranga-lounge-chair':
        case 'teranga-two-seat-sofa':
        case 'teranga-family-sofa':
        case 'cotton-slipcover-armchair':
        case 'cotton-slipcover-loveseat':
        case 'cotton-slipcover-sofa':
            sofa(b, tint, key);
            break;
        case 'timber-sling-lounge-chair':
            loungeChair(b, tint);
            break;
        case 'everyday-molded-desk-chair':
        case 'everyday-timber-desk-chair':
            officeChair(b, tint, /timber/.test(key));
            break;
        case 'woven-living-room-basket':
            basket(b, tint);
            break;
        case 'canvas-laundry-hamper':
            basket(b, tint, true);
            break;
        case 'market-carryall-bag':
            basket(b, tint, false, true);
            break;
        case 'folded-cotton-throws':
            cloth(b, tint, 'folded');
            break;
        case 'indigo-sofa-back-throw':
            cloth(b, tint, 'back');
            break;
        case 'sand-lounge-throw':
            cloth(b, tint);
            break;
        case 'evening-reading-stack':
        case 'reading-books-and-candle':
            books(b, key.includes('candle'));
            break;
        case 'family-scatter-cushions':
        case 'terracotta-square-cushion':
        case 'indigo-bolster-cushion':
        case 'heart-scatter-cushion':
            cushionProp(b, tint, key);
            break;
        case 'dakar-abstract-wall-pair':
        case 'family-photo-frame-group':
            pictures(b, tint, key.includes('pair'));
            break;
        case 'living-room-rubber-plant':
            plant(b, tint);
            break;
        case 'side-table-leafy-plant':
            plant(b, tint, true);
            break;
        case 'balcony-ceramic-planter':
            plant(b, tint, false, true);
            break;
        case 'woven-sand-family-rug':
        case 'large-woven-apartment-rug':
        case 'welcome-woven-doormat':
            rug(b, tint, key.includes('large'));
            break;
        case 'wooden-baby-rattle':
        case 'stacking-ring-toy':
        case 'pull-along-animal-toy':
        case 'wooden-play-blocks':
            toy(b, tint, key);
            break;
        case 'cotton-shade-floor-lamp':
        case 'pebble-bedside-lamp':
        case 'mushroom-reading-lamp':
        case 'compact-task-desk-lamp':
        case 'bathroom-vanity-lights':
        case 'paper-lantern-floor-lamp':
        case 'timber-task-lamp':
            lamp(b, tint, key);
            break;
        case 'companion-feeding-bowl':
        case 'family-cereal-bowl':
        case 'family-cutlery-set':
        case 'family-drinking-cup':
        case 'family-dinner-plate':
            bowl(b, tint, key);
            break;
        case 'large-companion-cushion':
        case 'small-companion-cushion':
            petBed(b, tint, key.includes('small'));
            break;
        case 'teranga-low-coffee-table':
            coffeeTable(b, tint, key);
            break;
        case 'everyday-low-coffee-table':
        case 'everyday-side-table':
        case 'apartment-dressing-table':
        case 'compact-dressing-console':
        case 'square-apartment-dining-table':
        case 'family-dining-table':
        case 'large-family-dining-table':
            table(b, tint, key);
            break;
        case 'teranga-media-sideboard':
        case 'apartment-open-wardrobe':
        case 'apartment-open-bookcase':
        case 'bathroom-wall-cupboard':
        case 'salon-display-shelving':
        case 'everyday-low-media-shelf':
        case 'everyday-floating-shelf':
        case 'apartment-media-wall':
        case 'apartment-six-drawer-chest':
            storage(b, tint, key);
            break;
        case 'balcony-plant-console':
            plantConsole(b, tint);
            break;
        case 'balcony-watering-can':
            wateringCan(b, tint);
            break;
        case 'apartment-standing-coat-rack':
            coatRack(b, tint);
            break;
        case 'bathroom-corner-shelves':
            cornerShelves(b, tint);
            break;
        case 'large-moving-carton':
        case 'small-moving-carton':
            carton(b, tint);
            break;
        case 'apartment-standing-mirror':
        case 'round-hallway-mirror':
            mirror(b, tint, key.includes('round'));
            break;
        case 'sculpted-terracotta-vase':
        case 'clear-flower-vase':
            vase(b, tint, key.includes('clear'));
            break;
        case 'home-shelf-sculpture':
            sculpture(b, tint);
            break;
        case 'apartment-storage-double-bed':
            bed(b, tint);
            break;
        default: throw new Error('Unknown Dakar furniture id: ' + key);
    }
}
function projectFurnitureUV(g: THREE.BufferGeometry, role: MaterialRole) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2), metres = role === 'fabric' ? .12 : role === 'wood' ? .9 : 1;
    for (let i = 0; i < p.count; i += 3) {
        const ax = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ay = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), az = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
        for (let j = i; j < i + 3; j++) {
            uv[j * 2] = (ay >= ax && ay >= az ? p.getX(j) : ax > az ? p.getZ(j) : p.getX(j)) / metres;
            uv[j * 2 + 1] = (ay >= ax && ay >= az ? -p.getZ(j) : p.getY(j)) / metres;
        }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeBoundingBox();
    g.computeBoundingSphere();
}
