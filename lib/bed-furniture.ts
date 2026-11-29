import * as THREE from 'three';
import spec from '../assets/furniture/bed-teranga-spec.json';
import support from '../assets/furniture/bed-sleep-support.json';

export const BED_ASSET = spec;
let template: Promise<THREE.Group> | undefined;
type PickUpdate = (added: THREE.Mesh[], removed: THREE.Mesh[]) => void;

/** Each room owns its clone: disposing a room must not dispose the cached asset. */
export function createBedFurniture(id: string, x: number, z: number, compact: boolean, updatePicks: PickUpdate) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.set((compact ? spec.minimumWidth : spec.width) / spec.width, 1, (compact ? spec.minimumDepth : spec.depth) / spec.depth);
  const fallback = new THREE.Mesh(new THREE.BoxGeometry(2.3, .24, 2.98), new THREE.MeshStandardMaterial({color: 0xead7b7, roughness: .9}));
  fallback.position.y = spec.mattressTop - .12;
  fallback.userData.homeObjectId = id;
  group.add(fallback); updatePicks([fallback], []);
  template ??= import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader}) => new GLTFLoader().loadAsync('/furniture/bed-teranga.glb')).then(gltf => gltf.scene).catch(error => { template = undefined; throw error; });
  void template.then(source => {
    if (group.userData.disposed) return;
    const clone = source.clone(true), meshes: THREE.Mesh[] = [];
    clone.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry = object.geometry.clone();
      object.material = Array.isArray(object.material) ? object.material.map(m => m.clone()) : object.material.clone();
      object.castShadow = true; object.receiveShadow = true;
      object.userData.homeObjectId = id; meshes.push(object);
    });
    group.remove(fallback); fallback.geometry.dispose(); fallback.material.dispose();
    group.add(clone); updatePicks(meshes, [fallback]);
  }).catch(error => { if (!group.userData.disposed) console.warn('Detailed bed unavailable; using mattress fallback.', error); });
  return group;
}

type Contact = { mesh: THREE.SkinnedMesh; vertices: number[] };
const contacts = new WeakMap<THREE.Object3D, Contact[]>();
const point = new THREE.Vector3();

/** Calibrated from 128 frames of the supplied sleep clip, not the rig's origin. */
export function alignSleepingAvatar(avatar: THREE.Group, surface = spec.sleepSurface) {
  let targets = contacts.get(avatar);
  if (!targets) {
    targets = [];
    const wanted = new Set(support.bodyIds);
    avatar.traverse(object => {
      if (!(object instanceof THREE.SkinnedMesh)) return;
      // The Vertex base has different vertex IDs from the original FBX. Sample
      // its central torso and pelvis, avoiding hair and hands when finding the mattress.
      if (avatar.userData.playerRig?.vertex) {
        if (!object.name.includes('Female_Basemesh') && !object.name.includes('Female Basemesh')) return;
        const position=object.geometry.getAttribute('position');
        const vertices:number[]=[];
        for(let i=0;i<position.count;i++){
          const x=position.getX(i),y=position.getY(i);
          if(y>.55 && y<1.32 && Math.abs(x)<.19)vertices.push(i);
        }
        if(vertices.length)targets!.push({mesh:object,vertices});return;
      }
      const maleSupport=object.geometry.getAttribute('maleSleepSupport');
      if(maleSupport){
        const vertices:number[]=[];for(let i=0;i<maleSupport.count;i++)if(maleSupport.getX(i)>.5)vertices.push(i);
        if(vertices.length)targets!.push({mesh:object,vertices});return;
      }
      const ids = object.geometry.getAttribute('sourceBodyIndex');
      if (!ids) return;
      const vertices: number[] = [], seen = new Set<number>();
      for (let i = 0; i < ids.count; i++) {
        const id = ids.getX(i);
        if (wanted.has(id) && !seen.has(id)) { seen.add(id); vertices.push(i); }
      }
      if (vertices.length) targets!.push({mesh: object, vertices});
    });
    if (targets.length) contacts.set(avatar, targets);
  }
  avatar.updateMatrixWorld(true);
  let lowest = Infinity;
  for (const {mesh, vertices} of targets) {
    if(!mesh.visible)continue;
    mesh.skeleton.update();
    for (const index of vertices) {
      mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld);
      lowest = Math.min(lowest, point.y);
    }
  }
  if (Number.isFinite(lowest)) { avatar.position.y += surface - lowest; avatar.updateMatrixWorld(true); }
  return avatar.position.y;
}

