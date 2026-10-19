import * as THREE from "three";
import { boubouDesign } from "./boubou-catalog";
import type { ActionSound } from "./action-presentation";

export type World3DAppearance = {
  skinTone: string;
  outfitColor: string;
  outfit?: string;
  hairStyle?: string;
  hairColor?: string;
  facialHair?: string;
  accessory?: string;
  bodyBuild?: string;
};

const tint = (value: string | undefined, fallback: number) => {
  try { return new THREE.Color(value || fallback); } catch { return new THREE.Color(fallback); }
};

function visual(group: THREE.Group, geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.83 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  return mesh;
}

function box(group: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation) {
  return visual(group, new THREE.BoxGeometry(w, h, d), color, x, y, z);
}

function drawAppearance(group: THREE.Group, appearance: World3DAppearance) {
  const skin = tint(appearance.skinTone, 0x9b5e3c);
  const cloth = tint(appearance.outfitColor, 0x2d6a4f);
  const hair = tint(appearance.hairColor, 0x211811);
  const outfit = appearance.outfit ?? "streetwear";
  const ceremonial = outfit === "boubou" || outfit.startsWith("boubou-");
  const formal = outfit === "business";
  const sport = outfit === "sport";
  const build = appearance.bodyBuild?.toLowerCase().includes("large") ? 1.12 : 1;
  const boubou = boubouDesign(outfit);
  const trim = tint(boubou?.thread, 0xe8c685);

  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.name = side < 0 ? "leg-left" : "leg-right";
    leg.position.set(side * 0.15, 0.68, 0); group.add(leg);
    box(leg, 0.13, 0.65, 0.14, 0, -0.31, 0, ceremonial ? cloth : formal ? 0x343c48 : 0x3e4140);
    box(leg, 0.17, 0.08, 0.25, 0, -0.635, 0.075, 0x302a29);
    const arm = new THREE.Group(); arm.name = side < 0 ? "arm-left" : "arm-right";
    arm.position.set(side * 0.32, 1.38, 0); group.add(arm);
    box(arm, 0.13, 0.62, 0.14, 0, -0.3, 0, ceremonial || formal ? cloth : skin);
    if (!ceremonial && !formal) box(arm, 0.16, 0.23, 0.19, 0, -0.03, 0, cloth);
    box(arm, 0.12, 0.13, 0.13, 0, -0.66, 0, skin);
  }
  if (ceremonial) {
    visual(group, new THREE.CylinderGeometry(0.27 * build, 0.4 * build, 1.12, 10), cloth, 0, 0.94, 0);
    box(group, 0.16, 0.57, 0.035, 0, 1.12, 0.282, trim);
    box(group, 0.3, 0.055, 0.045, 0, 1.31, 0.289, trim);
  } else {
    box(group, 0.46 * build, 0.72, 0.31, 0, 1.08, 0, cloth);
    if (formal) {
      box(group, 0.16, 0.47, 0.035, 0, 1.19, 0.177, 0xf6eedc);
      box(group, 0.055, 0.31, 0.04, 0, 1.23, 0.202, 0x553a40);
      for (const side of [-1, 1]) box(group, 0.1, 0.4, 0.04, side * 0.12, 1.21, 0.18, 0x283549);
    } else if (sport) {
      for (const side of [-1, 1]) box(group, 0.035, 0.53, 0.035, side * 0.18, 1.1, 0.178, 0xf5e9c9);
    }
  }
  const head = visual(group, new THREE.SphereGeometry(0.2, 12, 10), skin, 0, 1.63, 0);
  head.scale.set(1, 1.05, 0.94);
  for (const side of [-1, 1]) visual(group, new THREE.SphereGeometry(0.018, 7, 6), 0x201d1b, side * 0.073, 1.65, 0.181);
  const hairStyle = appearance.hairStyle ?? "short";
  if (hairStyle !== "bald") {
    const cap = visual(group, new THREE.SphereGeometry(hairStyle === "afro" ? 0.27 : 0.208, 10, 8), hair, 0, hairStyle === "afro" ? 1.81 : 1.77, -0.01);
    cap.scale.y = hairStyle === "afro" ? 0.78 : 0.45;
    if (hairStyle === "braids" || hairStyle === "dreads") for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const strand = visual(group, new THREE.CylinderGeometry(hairStyle === "dreads" ? 0.035 : 0.022, hairStyle === "dreads" ? 0.04 : 0.025, hairStyle === "dreads" ? 0.53 : 0.4, 6), hair, side * (0.12 + i * 0.042), 1.54 - i * 0.025, -0.02);
      strand.rotation.z = side * 0.13;
    }
  }
  if (appearance.facialHair && appearance.facialHair !== "none") {
    if (appearance.facialHair === "moustache" || appearance.facialHair === "beard") box(group, 0.14, 0.025, 0.025, 0, 1.55, 0.19, hair);
    if (appearance.facialHair === "goatee" || appearance.facialHair === "beard") box(group, 0.095, 0.065, 0.025, 0, 1.48, 0.17, hair);
  }
  if (appearance.accessory === "glasses") for (const side of [-1, 1]) {
    const lens = visual(group, new THREE.TorusGeometry(0.065, 0.009, 5, 10), 0x252221, side * 0.082, 1.65, 0.188);
    lens.rotation.x = 0;
  }
  if (appearance.accessory === "chain") visual(group, new THREE.TorusGeometry(0.13, 0.013, 5, 14, Math.PI), 0xd7b66b, 0, 1.42, 0.183);
  if (appearance.accessory === "earrings") for (const side of [-1, 1]) visual(group, new THREE.SphereGeometry(0.026, 8, 6), 0xe1bd65, side * 0.19, 1.57, 0.03);
  if (appearance.accessory === "cap") {
    visual(group, new THREE.CylinderGeometry(0.22, 0.22, 0.11, 12), 0x282521, 0, 1.82, 0);
    box(group, 0.24, 0.035, 0.2, 0, 1.77, 0.17, 0x282521);
  }
}

export function syncWorld3DAvatar(group: THREE.Group, appearance: World3DAppearance): void {
  const key = [appearance.skinTone, appearance.outfitColor, appearance.outfit, appearance.hairStyle,
    appearance.hairColor, appearance.facialHair, appearance.accessory, appearance.bodyBuild].join("|");
  if (group.userData.appearanceKey === key) return;
  group.traverse((part) => {
    if (part === group || !(part instanceof THREE.Mesh)) return;
    part.geometry.dispose();
    const materials = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of materials) material.dispose();
  });
  group.clear();
  drawAppearance(group, appearance);
  group.userData.appearanceKey = key;
}

export function createWorld3DAvatar(appearance: World3DAppearance): THREE.Group {
  const group = new THREE.Group();
  syncWorld3DAvatar(group, appearance);
  return group;
}

/** Animate existing pivots only; appearance changes can rebuild the meshes safely. */
export function poseWorld3DAvatar(group: THREE.Group, moving: boolean, action: ActionSound | null, time: number): void {
  const leftLeg = group.getObjectByName("leg-left");
  const rightLeg = group.getObjectByName("leg-right");
  const leftArm = group.getObjectByName("arm-left");
  const rightArm = group.getObjectByName("arm-right");
  if (!leftLeg || !rightLeg || !leftArm || !rightArm) return;
  const stride = moving ? Math.sin(time * 11) * 0.42 : 0;
  leftLeg.rotation.x = stride;
  rightLeg.rotation.x = -stride;
  leftArm.rotation.x = -stride * 0.7;
  rightArm.rotation.x = stride * 0.7;
  if (!action) return;
  leftLeg.rotation.x = 0;
  rightLeg.rotation.x = 0;
  const pulse = Math.sin(time * (action === "sleep" ? 2 : 7)) * 0.14;
  if (action === "eat" || action === "phone" || action === "water") {
    rightArm.rotation.x = -1.2 + pulse;
    leftArm.rotation.x = -0.25;
  } else if (action === "relax" || action === "sleep") {
    leftArm.rotation.x = 0.2 + pulse * 0.3;
    rightArm.rotation.x = 0.2 - pulse * 0.3;
  } else {
    leftArm.rotation.x = -0.5 + pulse;
    rightArm.rotation.x = -0.5 - pulse;
  }
}
