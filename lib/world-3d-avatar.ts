import * as THREE from "three";
import {faceKey,decodeFace,type FacialFeatures} from './facial-features';
import { preparePlayerCustomization, applyPlayerCustomization } from "./player-customization";
import { boubouDesign } from "./boubou-catalog";
import type { ActionSound } from "./action-presentation";
import { World3DAvatarAnimator } from "./world-3d-avatar-animator";
import type { AvatarAnimationId } from "./world-3d-animation-catalog";
import { MARIEME_APPEARANCE, prepareMariemeHair, styleMarieme } from './marieme-character';
import { FATOU_APPEARANCE, prepareFatouOutfit, styleFatou } from './fatou-character';
import { npcById } from './npc-catalog';
import { prepareNpcWardrobe, styleNpcWardrobe } from './npc-wardrobe';
import {MALE_ASSET_ROOT,MALE_PLAYER_URL,isMalePlayer,loadMaleSkinImages,loadMaleHeadImages,prepareMaleCustomization,prepareMaleClothShader,applyMaleCustomization,loadMaleAnimation} from './male-customization';

import {loadVertexPlayer,loadDakarDressTest,loadVertexAnimation,loadFatouAnimation} from './vertex-player';
import type {VertexTestAppearance} from './vertex-test-appearance';
import {vertexNpcDesign} from './vertex-npc-design';
import {loadVertexShopIdle} from './vertex-npc-animation';
export type World3DAppearance = {
  vertexAppearance?:VertexTestAppearance;
  facialFeatures?: Partial<FacialFeatures>;
  eyeShape?: string;
  gender?: string;
  skinTone: string;
  outfitColor: string;
  outfit?: string;
  hairStyle?: string;
  hairColor?: string;
  facialHair?: string;
  accessory?: string;
  bodyBuild?: string;
};

type RigBone = { bone: THREE.Bone; rest: THREE.Quaternion };
type PlayerRig = {
  male?:boolean;
  vertex?:boolean;
  updateHair?:(dt:number)=>void;
  lastHairTime?:number;
  model: THREE.Group;
  bones: Map<string, RigBone>;
  animator: World3DAvatarAnimator;
};
const PLAYER_MODEL_URL = "/avatars/dakar-player-browser.glb";
const PLAYER_MODEL_FBX = "/avatars/Ch03_nonPBR.fbx";
const playerAxis = new THREE.Vector3(1, 0, 0);
const playerSwing = new THREE.Quaternion();
let playerTemplatePromise: Promise<{ model: THREE.Group; clone: (source: THREE.Object3D) => THREE.Object3D }> | null = null;
let maleTemplatePromise:ReturnType<typeof playerTemplate>|null=null;
function maleTemplate(){
  if(!maleTemplatePromise)maleTemplatePromise=Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),import('three/addons/utils/SkeletonUtils.js'),loadMaleSkinImages(),loadMaleHeadImages(),
  ]).then(async([{GLTFLoader},{clone},skinImages,headImages])=>{
    const [gltf,clothMask]=await Promise.all([new GLTFLoader().loadAsync(MALE_PLAYER_URL),new THREE.TextureLoader().loadAsync(`${MALE_ASSET_ROOT}/cloth-mask.png`)]);
    clothMask.flipY=false;clothMask.colorSpace=THREE.NoColorSpace;
    const source=gltf.scene;
    const model=new THREE.Group();model.add(source);model.userData.maleSkinImages=skinImages;
    model.userData.maleHeadImages=headImages;
    // Store only image data in cloneable userData; each avatar owns its GPU mask.
    model.userData.maleClothMaskImage=clothMask.image;clothMask.dispose();
    return {model,clone};
  }).catch(error=>{maleTemplatePromise=null;throw error;});
  return maleTemplatePromise;
}

/** Game movement owns world position; the clip only poses the skeleton in place. */
export function inPlaceWalkClip(clip: THREE.AnimationClip): THREE.AnimationClip {
  return new THREE.AnimationClip("female-walk-in-place", clip.duration,
    clip.tracks.filter((track) => track.name !== "mixamorigHips.position"));
}

function playerTemplate() {
  if (!playerTemplatePromise) playerTemplatePromise = Promise.all([
    import("three/addons/loaders/GLTFLoader.js"),
    import("three/addons/utils/SkeletonUtils.js"),
    import("./gltf-browser-loader"),
  ]).then(async ([, { clone }, { loadGLTF }]) => {
    let source: THREE.Object3D;
    try {
      source = (await loadGLTF(PLAYER_MODEL_URL)).scene;
    } catch {
      const { FBXLoader } = await import("three/addons/loaders/FBXLoader.js");
      source = await new FBXLoader().loadAsync(PLAYER_MODEL_FBX);
      source.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(source);
      const height = bounds.max.y - bounds.min.y;
      if (!Number.isFinite(height) || height <= 0) throw new Error("Invalid FBX character dimensions");
      const scale = 1.8 / height;
      source.scale.setScalar(scale);
      source.position.set(-(bounds.min.x + bounds.max.x) * scale / 2, -bounds.min.y * scale, -(bounds.min.z + bounds.max.z) * scale / 2);
    }
    source.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(source);
    const height = bounds.max.y - bounds.min.y;
    if (height > 2.2 || height < 1.5) {
      const scale = 1.8 / height;
      source.scale.setScalar(scale);
      source.position.set(-(bounds.min.x + bounds.max.x) * scale / 2, -bounds.min.y * scale, -(bounds.min.z + bounds.max.z) * scale / 2);
      source.updateMatrixWorld(true);
    }
    const model = new THREE.Group();
    model.add(source);
    return { model, clone };
  }).catch((error) => { playerTemplatePromise = null; throw error; });
  return playerTemplatePromise;
}

function independentPlayerCopy(source: THREE.Object3D): THREE.Group {
  const model = source as THREE.Group;
  const textures = new Map<THREE.Texture, THREE.Texture>();
  model.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    part.geometry = part.geometry.clone();
    const copyMaterial = (material: THREE.Material) => {
      const copy = material.clone();
      for (const key of Object.keys(copy)) {
        const properties = copy as unknown as Record<string, unknown>;
        const value = properties[key];
        if (!(value instanceof THREE.Texture)) continue;
        let texture = textures.get(value);
        if (!texture) { texture = value.clone(); texture.needsUpdate = true; textures.set(value, texture); }
        properties[key] = texture;
      }
      return copy;
    };
    part.material = Array.isArray(part.material) ? part.material.map(copyMaterial) : copyMaterial(part.material);
    part.castShadow = true;
    part.receiveShadow = true;
  });
  return model;
}

function releaseCharacterVisuals(root:THREE.Object3D){
  const textures=new Set<THREE.Texture>();
  root.traverse(part=>{if(part instanceof THREE.Mesh){
    part.geometry.dispose();
    for(const material of Array.isArray(part.material)?part.material:[part.material]){
      for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);
      material.dispose();
    }
  }});
  for(const texture of textures)texture.dispose();
}

/** Reuse the player skeleton for a named character while keeping their styling independent. */
export function createWorld3DCharacterAvatar(appearance: World3DAppearance, character = "player", onError?: () => void, onReady?:()=>void, vertexMarieme=false, shopHost=false): THREE.Group {
  const profile=npcById(character);
  if(profile)appearance=profile.appearance;
  if (character === 'marieme') appearance = MARIEME_APPEARANCE;
  if (character === 'fatou') appearance = FATOU_APPEARANCE;
  appearance={...appearance,facialFeatures:appearance.facialFeatures??decodeFace(appearance.eyeShape)};
  const group = createWorld3DAvatar(appearance);
  group.userData.character = character;
  if(profile?.assetStatus==='male-integration-pending'){
    group.userData.assetPending='male-integration';
    return group; // Never render the female FBX as a claimed male character.
  }
  const npcDesign=vertexMarieme&&profile?vertexNpcDesign(profile):null;
  if((character==='player' && appearance.vertexAppearance && !isMalePlayer(appearance.gender)) || npcDesign){
    const vertexReady=loadVertexPlayer(npcDesign?.appearance??appearance.vertexAppearance!,npcDesign?.variant??'player',npcDesign??undefined).then(({model,updateHair})=>{
      if(group.userData.disposed){releaseCharacterVisuals(model);return;}
      group.traverse(part=>{if(part instanceof THREE.Mesh){part.geometry.dispose();for(const mat of Array.isArray(part.material)?part.material:[part.material])mat.dispose();}});
      group.clear();group.add(model);
      const baseLoader=npcDesign?.variant==='fatou'?loadFatouAnimation:loadVertexAnimation;
      const loader=shopHost?(id:AvatarAnimationId)=>id==='idle'?loadVertexShopIdle():baseLoader(id):baseLoader;
      const rig:PlayerRig={model,bones:new Map(),vertex:true,updateHair,animator:new World3DAvatarAnimator(model,'Femme',loader,shopHost)};
      group.userData.playerRig=rig;
      const pending=group.userData.pendingAnimation as AvatarAnimationId|undefined;if(pending){rig.animator.trigger(pending);delete group.userData.pendingAnimation;}
      const posture=group.userData.pendingPosture as 'sit'|'sleep'|undefined;if(posture){rig.animator.hold(posture);delete group.userData.pendingPosture;}onReady?.();
    }).catch(async error=>{
      if(!npcDesign||group.userData.disposed)throw error;
      // Local purchased files may be unavailable on another machine. Keep the
      // existing host functional until the new assets are provisioned there.
      console.warn('New NPC asset unavailable; loading the existing character.',error);
      const fallback=createWorld3DCharacterAvatar(appearance,character,undefined,undefined,false);
      await fallback.userData.ready;
      const rig=fallback.userData.playerRig as PlayerRig|undefined;if(!rig)throw error;
      if(group.userData.disposed){releaseCharacterVisuals(rig.model);return;}
      group.traverse(part=>{if(part instanceof THREE.Mesh){part.geometry.dispose();for(const mat of Array.isArray(part.material)?part.material:[part.material])mat.dispose();}});
      group.clear();group.add(rig.model);group.userData.playerRig=rig;
      const pending=group.userData.pendingAnimation as AvatarAnimationId|undefined;
      if(pending){rig.animator.trigger(pending);delete group.userData.pendingAnimation;}
      const posture=group.userData.pendingPosture as 'sit'|'sleep'|undefined;
      if(posture){rig.animator.hold(posture);delete group.userData.pendingPosture;}
      onReady?.();
    });
    group.userData.ready=vertexReady;void vertexReady.catch(error=>{if(!group.userData.disposed){console.error('Vertex player load failed',error);onError?.();}});return group;
  }
  const male=character==='player'&&isMalePlayer(appearance.gender);
  const ready=(male?maleTemplate():playerTemplate()).then(async ({ model, clone }) => {
    if (group.userData.disposed) return;
    const figure = independentPlayerCopy(clone(model));
    if(male){
      prepareMaleCustomization(figure,model.userData.maleSkinImages,model.userData.maleHeadImages);
      const mask=new THREE.Texture(model.userData.maleClothMaskImage);mask.flipY=false;mask.minFilter=THREE.LinearFilter;mask.generateMipmaps=false;mask.needsUpdate=true;
      prepareMaleClothShader(figure,mask);
      // Existing avatar disposal walks material texture properties.
      figure.traverse(part=>{if(part instanceof THREE.Mesh)for(const material of Array.isArray(part.material)?part.material:[part.material])Object.assign(material,{maleClothMask:mask});});
    }
    else await preparePlayerCustomization(figure);
    if (character === 'marieme') await prepareMariemeHair(figure);
    if (character === 'fatou') await prepareFatouOutfit(figure);
    if(profile && character!=='marieme' && character!=='fatou')await prepareNpcWardrobe(figure,profile);
    if (group.userData.disposed) {
      figure.traverse(part=>{if(part instanceof THREE.Mesh){part.geometry.dispose();for(const material of Array.isArray(part.material)?part.material:[part.material]){for(const value of Object.values(material))if(value instanceof THREE.Texture)value.dispose();material.dispose();}}});
      return;
    }
    if(male)applyMaleCustomization(figure,appearance);
    else applyPlayerCustomization(figure, appearance.hairStyle, appearance.accessory, appearance.skinTone, appearance.outfit, appearance.facialFeatures);
    if (character === 'marieme') styleMarieme(figure);
    if (character === 'fatou') styleFatou(figure);
    if(profile && character!=='marieme' && character!=='fatou')styleNpcWardrobe(figure,profile);
    const bones = new Map<string, RigBone>();
    figure.traverse((part) => {
      if (part instanceof THREE.Bone) bones.set(part.name, { bone: part, rest: part.quaternion.clone() });
    });
    group.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      part.geometry.dispose();
      const materials = Array.isArray(part.material) ? part.material : [part.material];
      for (const material of materials) material.dispose();
    });
    group.clear();
    group.add(figure);
    const rig: PlayerRig = { model: figure, bones, male, animator: new World3DAvatarAnimator(figure, appearance.gender, male?loadMaleAnimation:undefined) };
    group.userData.playerRig = rig;
    const pending = group.userData.pendingAnimation as AvatarAnimationId | undefined;
    if (pending) { rig.animator.trigger(pending); delete group.userData.pendingAnimation; }
    const pendingPosture = group.userData.pendingPosture as "sit" | "sleep" | undefined;
    if (pendingPosture) { rig.animator.hold(pendingPosture); delete group.userData.pendingPosture; }
    onReady?.();
  });
  group.userData.ready=ready;
  void ready.catch((error) => { if(group.userData.disposed)return;console.error("Dakar Life character failed to load", error); onError?.(); });
  return group;
}

export function createWorld3DPlayerAvatar(appearance: World3DAppearance, onError?: () => void): THREE.Group {
  return createWorld3DCharacterAvatar(appearance, "player", onError);
}

async function mountBrowserPlayerRig(group: THREE.Group, appearance: World3DAppearance): Promise<void> {
  const { model, clone } = await playerTemplate();
  const figure = independentPlayerCopy(clone(model));
  await preparePlayerCustomization(figure);
  applyPlayerCustomization(figure, appearance.hairStyle, appearance.accessory, appearance.skinTone, appearance.outfit, appearance.facialFeatures);
  const bones = new Map<string, RigBone>();
  figure.traverse((part) => {
    if (part instanceof THREE.Bone) bones.set(part.name, { bone: part, rest: part.quaternion.clone() });
  });
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    part.geometry.dispose();
    for (const mat of Array.isArray(part.material) ? part.material : [part.material]) mat.dispose();
  });
  group.clear();
  group.add(figure);
  const rig: PlayerRig = { model: figure, bones, animator: new World3DAvatarAnimator(figure, appearance.gender, undefined) };
  group.userData.playerRig = rig;
  const pending = group.userData.pendingAnimation as AvatarAnimationId | undefined;
  if (pending) { rig.animator.trigger(pending); delete group.userData.pendingAnimation; }
  const posture = group.userData.pendingPosture as 'sit' | 'sleep' | undefined;
  if (posture) { rig.animator.hold(posture); delete group.userData.pendingPosture; }
}

/** Temporary Meshy dress fitting on the Vertex player for Original Dakar. */
export function createDakarTestPlayerAvatar(appearance: World3DAppearance, onError?: () => void): THREE.Group {
  const group=createWorld3DAvatar(appearance);
  group.userData.character='player';
  const ready=loadDakarDressTest().then(({model,updateHair})=>{
    if(group.userData.disposed){releaseCharacterVisuals(model);return;}
    group.traverse(part=>{if(part instanceof THREE.Mesh){part.geometry.dispose();for(const mat of Array.isArray(part.material)?part.material:[part.material])mat.dispose();}});
    group.clear();group.add(model);
    const rig:PlayerRig={model,bones:new Map(),vertex:true,updateHair,animator:new World3DAvatarAnimator(model,'Femme',loadVertexAnimation)};
    group.userData.playerRig=rig;
    const pending=group.userData.pendingAnimation as AvatarAnimationId|undefined;if(pending){rig.animator.trigger(pending);delete group.userData.pendingAnimation;}
    const posture=group.userData.pendingPosture as 'sit'|'sleep'|undefined;if(posture){rig.animator.hold(posture);delete group.userData.pendingPosture;}
  }).catch(async (error) => {
    if (group.userData.disposed) return;
    console.warn('Dakar dress study unavailable; using browser player GLB', error);
    try { await mountBrowserPlayerRig(group, appearance); }
    catch (fallbackError) { console.error('Browser player GLB failed', fallbackError); onError?.(); throw fallbackError; }
  });
  group.userData.ready=ready;
  return group;
}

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
  appearance={...appearance,facialFeatures:appearance.facialFeatures??decodeFace(appearance.eyeShape)};
  const profile=npcById(group.userData.character);
  if(profile)appearance=profile.appearance;
  if (group.userData.character === 'marieme') appearance = MARIEME_APPEARANCE;
  if (group.userData.character === 'fatou') appearance = FATOU_APPEARANCE;
  if(group.userData.rigReloading)return;
  const previous=group.userData.playerRig as PlayerRig|undefined;
  if(previous?.vertex){return;} 
  if(previous&&group.userData.character==='player'&&!!previous.male!==isMalePlayer(appearance.gender)){
    if(group.userData.rigReloadFailed===appearance.gender)return;
    group.userData.rigReloading=true;
    // A model change replaces the complete private rig. Never apply a male
    // deformation cage to the female mesh, or keep both figures in the scene.
    const replacement=createWorld3DCharacterAvatar(appearance,'player',()=>{
      group.userData.rigReloading=false;group.userData.rigReloadFailed=appearance.gender;
    },()=>{
      const next=replacement.userData.playerRig as PlayerRig;
      if(group.userData.disposed){releaseCharacterVisuals(next.model);return;}
      previous.animator.mixer.stopAllAction();previous.animator.mixer.uncacheRoot(previous.model);
      releaseCharacterVisuals(previous.model);group.clear();group.add(next.model);
      group.userData.playerRig=next;group.userData.rigAppearanceKey=undefined;
      group.userData.rigReloading=false;group.userData.rigReloadFailed=undefined;
    });
    return;
  }
  if (group.userData.playerRig) {
    const key = `${appearance.gender}|${appearance.skinTone}|${appearance.hairStyle}|${appearance.accessory}|${appearance.outfit}|${faceKey(appearance.facialFeatures)}`;
    if (group.userData.rigAppearanceKey !== key) {
      if(group.userData.playerRig.male)applyMaleCustomization(group.userData.playerRig.model,appearance);
      else applyPlayerCustomization(group.userData.playerRig.model, appearance.hairStyle, appearance.accessory, appearance.skinTone, appearance.outfit, appearance.facialFeatures);
      if (group.userData.character === 'marieme') styleMarieme(group.userData.playerRig.model);
      if (group.userData.character === 'fatou') styleFatou(group.userData.playerRig.model);
      if(profile && profile.id!=='marieme' && profile.id!=='fatou')styleNpcWardrobe(group.userData.playerRig.model,profile);
      group.userData.rigAppearanceKey = key;
    }
    return;
  }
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

export function triggerWorld3DAvatarAnimation(group: THREE.Group, id: AvatarAnimationId): boolean {
  const rig = group.userData.playerRig as PlayerRig | undefined;
  if (!rig) { group.userData.pendingAnimation = id; return true; }
  return rig.animator.trigger(id);
}

export function holdWorld3DAvatarPosture(group: THREE.Group, posture: "sit" | "sleep"): void {
  const rig = group.userData.playerRig as PlayerRig | undefined;
  if (rig) rig.animator.hold(posture);
  else group.userData.pendingPosture = posture;
}

export function standWorld3DAvatarUp(group: THREE.Group): void {
  const rig = group.userData.playerRig as PlayerRig | undefined;
  delete group.userData.pendingPosture;
  rig?.animator.standUp();
}

export function world3DAvatarLocked(group: THREE.Group): boolean {
  return !!group.userData.pendingPosture || !!(group.userData.playerRig as PlayerRig | undefined)?.animator.locked;
}

export function world3DAvatarRunning(group: THREE.Group): boolean {
  return !!(group.userData.playerRig as PlayerRig | undefined)?.animator.running;
}

export function world3DAvatarState(group: THREE.Group): string {
  return (group.userData.playerRig as PlayerRig | undefined)?.animator.state ?? "loading-model";
}

/** Animate existing pivots only; appearance changes can rebuild the meshes safely. */
export function poseWorld3DAvatar(group: THREE.Group, moving: boolean, action: ActionSound | null, time: number): void {
  const rig = group.userData.playerRig as PlayerRig | undefined;
  if (rig) {
    // Residents stroll at their existing fixed route speed. The player's timed
    // walk-to-run rule must not turn that same slow NPC route into a running pose.
    if (rig.animator.update(moving, action, time, !!npcById(group.userData.character))) { if(rig.updateHair){const dt=rig.lastHairTime===undefined?0:Math.max(0,Math.min(.05,time-rig.lastHairTime));rig.lastHairTime=time;rig.updateHair(dt);} rig.model.position.y = 0; return; }
    const stride = moving ? Math.sin(time * 10) * 0.34 : 0;
    const rotate = (name: string, angle: number) => {
      const joint = rig.bones.get(`mixamorig${name}`);
      if (joint) joint.bone.quaternion.copy(joint.rest).multiply(playerSwing.setFromAxisAngle(playerAxis, angle));
    };
    rotate("LeftUpLeg", action ? 0 : stride);
    rotate("RightUpLeg", action ? 0 : -stride);
    rotate("LeftArm", 1.12 + (action === "eat" || action === "phone" ? -0.65 : -stride * 0.65));
    rotate("RightArm", 1.12 + (action === "eat" || action === "phone" ? -0.65 : stride * 0.65));
    rig.model.position.y = moving ? Math.abs(Math.sin(time * 10)) * 0.018 : 0;
    return;
  }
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





