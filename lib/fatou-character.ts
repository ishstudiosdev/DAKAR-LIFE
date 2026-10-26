import * as THREE from 'three';
import type { World3DAppearance } from './world-3d-avatar';
import { attachModularTop, type ModularTopData } from './modular-top';
import { prepareFacialCustomization } from './facial-customization';

export const FATOU_APPEARANCE: World3DAppearance = {
  gender: 'Femme', skinTone: '#533022', outfitColor: '#185d55',
  hairStyle: 'bald', accessory: 'none',
  // Use the existing coverage masks; the NPC dress replaces those garment meshes.
  outfit: 'indigo-tank|dakar-print|leather-sandals',
  facialFeatures: { face: 'square', nose: 'rounded', mouth: 'wide', eyes: 'round' },
};

type FatouOutfit = ModularTopData & { panels: (ModularTopData['panels'][number] & {pattern?: boolean})[] };
let pending: Promise<FatouOutfit> | undefined;

export async function prepareFatouOutfit(model: THREE.Group): Promise<void> {
  const data = await (pending ??= fetch('/avatars/customization/fatou-outfit.json?v=1').then(async response => {
    if (!response.ok) throw new Error('Fatou outfit unavailable');
    return response.json() as Promise<FatouOutfit>;
  }).catch(error => { pending = undefined; throw error; }));
  if (data.id !== 'fatou-market-dress' || !data.panels.length) throw new Error('Invalid Fatou outfit');
  const body = model.getObjectByName('Ch03');
  if (!(body instanceof THREE.SkinnedMesh) || !body.parent) throw new Error('Fatou rig unavailable');
  const existing = new Set(body.parent.children);
  attachModularTop(body, data);
  const added = body.parent.children.filter(part => !existing.has(part));
  added.forEach((part, index) => {
    if (!(part instanceof THREE.SkinnedMesh)) return;
    const panel = data.panels[index];
    part.name = panel.name ?? `Fatou_Garment_${index}`;
    delete part.userData.modularTop;
    part.userData.fatouGarment = true;
    part.visible = true;
    const material = part.material as THREE.MeshStandardMaterial;
    if (panel.pattern) {
      material.color.set(0xffffff);
      const texture = new THREE.TextureLoader().load('/avatars/customization/fatou-fabric.png');
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 4;
      material.map = texture;
    }
  });
  delete model.userData.faceRig;
  prepareFacialCustomization(model, body);
}

/** Called after normal customization so the source clothing stays covered but
 * Marième/player clothing, materials and hairstyle catalogues remain untouched. */
export function styleFatou(model: THREE.Group): void {
  model.traverse(part => {
    if (part.userData.modularTop || part.userData.modularPants) part.visible = false;
    if (part.userData.fatouGarment) part.visible = true;
  });
}
