import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDakarFurniture } from './dakar-furniture-art';
import type { DakarMaterialLibrary, MaterialRole } from './dakar-materials';
import { home3DBuiltIns, home3DWallSegments, type HomeRoom } from './home-3d-plan';
import type { HomeTheme } from './home-theme';

export type HomeArtWall = { mesh: THREE.Mesh; fullHeight: number; exterior: boolean; x: number; y: number; w: number; d: number };

/** A roofless, single-floor household kit in the same grid as home navigation.
 * The caller owns every added geometry and cloned material. Library maps remain borrowed.
 */
export function addHomeRoomArt(parent: THREE.Object3D, materials: DakarMaterialLibrary, rooms: HomeRoom[], theme: HomeTheme): { walls: HomeArtWall[]; pickMeshes: THREE.Mesh[]; decorCount: number } {
  const root = new THREE.Group(); root.name = 'Furnished home rooms'; parent.add(root);
  const pickMeshes: THREE.Mesh[] = [], walls: HomeArtWall[] = [];
  const materialCache = new Map<string, THREE.MeshStandardMaterial>();
  let decorCount = 0;
  const mat = (role: MaterialRole, color: string, furniture = false) => {
    const key = `${role}:${color}:${furniture}`;
    let value = materialCache.get(key);
    if (!value) {
      value = (furniture ? materials.furnitureMaterial(role, color) : materials.material(role, color)).clone();
      value.color.set(color); if(role!=='wood')value.map=null; value.name = `Home room ${role} ${color}`;
      materialCache.set(key, value);
    }
    return value;
  };
  const paint = mat('paint', '#e9e3d7'), trim = mat('paint', theme.skirting);
  const box = (x: number, height: number, y: number, w: number, h: number, d: number, material: THREE.Material, name: string) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x - 5, height, y - 5); mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); return mesh;
  };
  const furnish = (id: string, x: number, y: number, rotation = 0, height = 0, scale = 1, objectId?: string) => {
    const tints:Record<string,string>={'teranga-family-sofa':'#bb6a36','woven-sand-family-rug':'#254c79','apartment-storage-double-bed':'#915b35','terracotta-square-cushion':'#ce694f','coastal-patterned-tiles':'#268b88'};
    const group = createDakarFurniture(id, materials,tints[id],1);
    if(id==='apartment-storage-double-bed')group.traverse(node=>{if(node instanceof THREE.Mesh){const recolor=(m:THREE.Material)=>{if(m.userData.materialRole!=='fabric')return m;const copy=(m as THREE.MeshStandardMaterial).clone();copy.color.set('#36617f');copy.map=null;return copy;};node.material=Array.isArray(node.material)?node.material.map(recolor):recolor(node.material);}});
    group.position.set(x - 5, height, y - 5); group.rotation.y = rotation; group.scale.setScalar(scale);
    group.userData.roomDecor = true;
    if (objectId) group.userData.homeObjectId = objectId;
    group.traverse(node => {
      if (node instanceof THREE.Mesh && objectId) { node.userData.homeObjectId = objectId; pickMeshes.push(node); }
    });
    root.add(group); decorCount++; return group;
  };

  // Each room gets its own finish without a second slab or an upper storey.
  // Merge repeated floorboards by finish to keep the architectural draw count low.
  box(5, -.12, 5, 10.16, .2, 10.16, mat('paint', '#a59b87'), 'Single foundation');
  const boardColors = ['#a86d41', '#bc8450', '#985e35'];
  const woodMaterials = boardColors.map(color => mat('wood', color, true));
  for (const room of rooms) {
    const bath = room.name === 'Salle de bains', kitchen = room.x === 4.5 && room.y === 0;
    if (bath || kitchen) {
      box(room.x + room.w / 2, -.012, room.y + room.d / 2, room.w, .024, room.d,
        mat('paint', bath ? '#235d63' : '#e7c595'), bath ? 'Bathroom grout' : 'Empty kitchen floor');
      if (bath) {
        const pieces: THREE.BufferGeometry[] = [];
        for (let ix = 0; ix < 9; ix++) for (let iz = 0; iz < 9; iz++) {
          const geometry = new THREE.BoxGeometry(.489, .015, .489);
          geometry.translate(room.x + (ix + .5) * .5 - 5, .002, room.y + (iz + .5) * .5 - 5); pieces.push(geometry);
        }
        const geometry = mergeGeometries(pieces); pieces.forEach(g => g.dispose());
        if (geometry) { const mesh = new THREE.Mesh(geometry, mat('paint', '#66b9af')); mesh.name = 'Bathroom ceramic tile grid'; mesh.receiveShadow = true; root.add(mesh); }
      }
      continue;
    }
    const batches: THREE.BufferGeometry[][] = [[], [], []];
    const rows = Math.ceil(room.d / .22), depth = room.d / rows;
    for (let row = 0; row < rows; row++) {
      const offset = row % 2 ? .8 : 0;
      for (let start = -offset; start < room.w; start += 1.6) {
        const lo = Math.max(0, start), hi = Math.min(room.w, start + 1.6);
        if (hi - lo < .015) continue;
        const geometry = new THREE.BoxGeometry(hi - lo - .007, .025, depth - .006);
        const uv = geometry.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (hi - lo) / .9, uv.getY(i) * depth / .9);
        geometry.translate(room.x + (hi + lo) / 2 - 5, -.003, room.y + (row + .5) * depth - 5);
        batches[((row + Math.round(start * 10)) % 3 + 3) % 3].push(geometry);
      }
    }
    batches.forEach((pieces, i) => { if (!pieces.length) return; const geometry = mergeGeometries(pieces); pieces.forEach(g => g.dispose()); if (geometry) { const mesh = new THREE.Mesh(geometry, woodMaterials[i]); mesh.name = `${room.name} timber floor`; mesh.receiveShadow = true; root.add(mesh); } });
  }

  for (const segment of home3DWallSegments(rooms)) {
    const fullHeight = 2.5;
    const mesh = box(segment.x + segment.w / 2, .31, segment.y + segment.d / 2, segment.w, fullHeight, segment.d,
      mat('plaster', segment.id==='bedroom-bathroom'||segment.id==='bedroom-north'?'#345c7b':segment.id==='bathroom-south'?'#25827e':segment.id==='living-right'||segment.id==='entry-right'?'#c67b59':theme.wall[0]), `Wall ${segment.id}`);
    mesh.scale.y = .62 / fullHeight; mesh.userData.homeWall = segment.id;
    walls.push({ mesh, fullHeight, exterior: segment.exterior, x: segment.x, y: segment.y, w: segment.w, d: segment.d });
    box(segment.x + segment.w / 2, .055, segment.y + segment.d / 2, segment.w + .016, .11, segment.d + .016, trim, `Skirting ${segment.id}`);
  }
  // Thin threshold strips describe the openings without adding blocking door leaves.
  for (const [x, y, w, d] of [[4.5, 2, .17, 1.6], [4.5, 8, .17, 1.6], [6, 5.5, 1.6, .17], [5, 10, 1.6, .17]])
    box(x, .011, y, w, .02, d, mat('wood', '#b5a184', true), 'Open doorway threshold');

  // Windows are shallow wall-mounted dressing, well above walking space.
  const window = (x: number, width: number) => {
    box(x, 1.63, .1, width, 1.22, .035, mat('paint', '#a6bdba'), 'North window daylight');
    for (const sign of [-1, 1]) {
      box(x + sign * width / 2, 1.63, .14, .065, 1.36, .08, paint, 'Window jamb');
      box(x, 1.63 + sign * .64, .14, width + .08, .065, .08, paint, 'Window lintel and sill');
    }
    box(x, 1.63, .15, .045, 1.23, .04, paint, 'Window mullion');
    const curtain = mat('fabric', '#d89c44', true);
    for (const sign of [-1, 1]) for (let i = 0; i < 5; i++) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.037, .045, 1.66, 7), curtain);
      mesh.position.set(x + sign * (width / 2 + .1) + (i - 2) * .055 - 5, 1.55, -4.76 + i % 2 * .018);
      mesh.name = 'Linen window curtain'; mesh.castShadow = true; root.add(mesh);
    }
  };
  window(1.9, 1.55); window(7.5, 1.8);

  // Bed and all of its dressing stay inside the fixed 0..3 by 0..4 fixture.
  const bed = furnish('apartment-storage-double-bed', 1.5, 2, 0, 0, 1, 'bed');
  const bedSize = new THREE.Box3().setFromObject(bed).getSize(new THREE.Vector3());
  bed.scale.set(2.1 / bedSize.x, 1, 3.5 / bedSize.z);
  furnish('everyday-side-table', .22, .85, 0, 0, .65);
  furnish('pebble-bedside-lamp', .22, .85, 0, .312, .8);
  furnish('dakar-abstract-wall-pair', 3.5, .13, 0, 1.3, .8);

  // Bath fixtures share the fixed wash footprint; vanity has its own collider.
  furnish('heritage-footed-bathtub', 1.1, 8.3, Math.PI / 2, 0, 1, 'shower');
  furnish('heritage-ceramic-toilet', 2.25, 9.42, Math.PI, 0, 1, 'shower');
  furnish('heritage-paper-stand', 2.7, 9.3, 0, 0, 1, 'shower');
  furnish('heritage-towel-stand', 1.75, 6.8, 0, 0, .85);
  furnish('coastal-patterned-tiles', 2, 8.2, 0, .013, 1.3);
  const builtIns = home3DBuiltIns(rooms);
  const builtInId = (kind: string) => `built-in-${builtIns.findIndex(item => item.kind === kind)}`;
  const vanity = furnish('coastal-basin-vanity', .42, 6.5, Math.PI / 2, 0, 1, builtInId('vanity'));
  furnish('coastal-timber-mirror', .12, 6.5, Math.PI / 2, 1.15);
  furnish('coastal-globe-sconce', .13, 6.03, Math.PI / 2, 1.38);
  // Sample the authored counter beside the vessel instead of guessing a height
  // from the vanity's full bounds, which include the faucet and basin rim.
  vanity.updateMatrixWorld(true);
  const counterRay = new THREE.Raycaster(new THREE.Vector3(.45 - 5, 3, 6.14 - 5), new THREE.Vector3(0, -1, 0));
  const counterHeight = counterRay.intersectObject(vanity, true)[0]?.point.y ?? .78;
  furnish('coastal-soap-dispenser', .45, 6.14, Math.PI / 2, counterHeight, .8);

  // The living suite is contained by its navigation footprints; entry stays open.
  furnish('woven-sand-family-rug', 8.3, 8.2, 0, .013, 1.15);
  furnish('teranga-family-sofa', 9, 7.5, -Math.PI / 2, 0, 1, builtInId('sofa'));
  furnish('teranga-low-coffee-table', 7.5, 8.5, 0, 0, .75, builtInId('table'));
  furnish('reading-books-and-candle', 7.5, 8.5, 0, .32, .75);
  furnish('terracotta-square-cushion', 9.05, 6.8, -Math.PI / 2, .5, .8);
  furnish('dakar-abstract-wall-pair', 9.86, 7.5, -Math.PI / 2, 1.25, .85);
  // Curated textiles and accessories stay on furniture or against the walls.
  furnish('indigo-bolster-cushion',1.45,1.15,0,.65,.9);
  furnish('folded-cotton-throws',1.45,3.25,0,.62,.8);
  furnish('family-photo-frame-group',.22,.85,0,.32,.38);
  furnish('everyday-floating-shelf',3.4,5.25,0,1.45,.7);
  furnish('sculpted-terracotta-vase',3.25,5.23,0,1.5,.48);
  furnish('home-shelf-sculpture',3.8,5.23,0,1.5,.45);
  furnish('indigo-sofa-back-throw',9.35,7.7,-Math.PI/2,.55,.8);
  furnish('indigo-bolster-cushion',9.05,8.2,-Math.PI/2,.52,.85);
  furnish('family-photo-frame-group',7.65,8.35,0,.33,.4);
  furnish('woven-living-room-basket',8.55,6.2,0,0,.5);
  furnish('coastal-skincare-tray',.48,6.65,Math.PI/2,counterHeight,.55);
  furnish('coastal-shampoo-pair',.3,8.4,0,.6,.65);
  furnish('bathroom-wall-cupboard',.14,9.3,Math.PI/2,1.2,.65);
  furnish('living-room-rubber-plant',.2,3.7,0,0,.45);
  furnish('living-room-rubber-plant',8.25,6.3,0,0,.5);
  // Repeating woven bands reference strip-woven cloth without image downloads.
  for(let i=0;i<9;i++)box(8.3,.044,6.65+i*.34,2.7,.006,.045,mat('fabric',i%2?'#e6ad4a':'#cf7658',true),'Indigo rug woven stripe');
  for(let i=0;i<5;i++){const tile=box(.5+i*.8,.021,5.9,.16,.01,.16,mat('paint','#f0c071'),'Bathroom brass mosaic');tile.rotation.y=Math.PI/4;}
  return { walls, pickMeshes, decorCount };
}
