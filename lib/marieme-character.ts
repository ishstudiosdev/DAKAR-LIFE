import * as THREE from 'three';
import type { World3DAppearance } from './world-3d-avatar';
import { prepareFacialCustomization } from './facial-customization';

type MariemeHair = { id: string; position: number[]; normal: number[] };
let pendingHair: Promise<MariemeHair> | undefined;

/** Install before the first face morph, so the bun shares the face cage and
 * existing head bone. No player geometry or global hairstyle catalogue changes. */
export async function prepareMariemeHair(model: THREE.Group): Promise<void> {
  const data = await (pendingHair ??= fetch('/avatars/customization/marieme-hair.json?v=1').then(async response => {
    if (!response.ok) throw new Error('Marième hairstyle unavailable');
    return response.json() as Promise<MariemeHair>;
  }).catch(error => { pendingHair = undefined; throw error; }));
  const hair = model.getObjectByName('reference-cornrows');
  const body = model.getObjectByName('Ch03');
  if (!(hair instanceof THREE.Mesh) || !(body instanceof THREE.SkinnedMesh)) throw new Error('Marième head rig unavailable');
  if (data.id !== 'marieme-braided-nape-bun' || data.position.length !== data.normal.length || data.position.length % 9 || !data.position.every(Number.isFinite) || !data.normal.every(Number.isFinite)) throw new Error('Invalid Marième hair geometry');
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normal, 3));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  hair.geometry.dispose(); hair.geometry = geometry;
  hair.userData.hairstyle = data.id;
  // Re-capture the neutral surfaces after replacing the hair, not after posing.
  delete model.userData.faceRig;
  prepareFacialCustomization(model, body);
}

/** A named NPC preset, never persisted over the player's character choices. */
export const MARIEME_APPEARANCE: World3DAppearance = {
  gender: 'Femme', skinTone: '#70402b', outfitColor: '#64354e',
  hairStyle: 'braids', accessory: 'none',
  outfit: 'indigo-tank|dakar-print|leather-sandals',
  facialFeatures: { face: 'round', nose: 'wide', mouth: 'full', eyes: 'almond' },
};

/** Style only an independently cloned rig. Retain its fitted garment geometry,
 * original skin weights, head attachment and coordinated facial deformation. */
export function styleMarieme(model: THREE.Group): void {
  model.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    const color = part.name === 'modular-indigo-top' ? '#64354e'
      : part.name === 'modular-dakar-pants' ? '#292b36'
      : part.name === 'modular-indigo-trim' || part.name === 'modular-dakar-pants-trim' ? '#c79e58'
      : null;
    if (!color) return;
    for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      material.color.set(color);
      // The salon uniform has a plain charcoal trouser, not the player's wax print.
      if (material.map) { material.map.dispose(); material.map = null; }
      material.roughness = .9;
      material.needsUpdate = true;
    }
  });
}
