import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

let shared: GLTFLoader | null = null;
let draco: DRACOLoader | null = null;
let ktx2: KTX2Loader | null = null;
let meshoptReady: Promise<void> | null = null;

function wireLoader(loader: GLTFLoader, renderer?: THREE.WebGLRenderer) {
  draco ??= new DRACOLoader();
  draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  if (renderer) {
    ktx2 ??= new KTX2Loader();
    ktx2.setTranscoderPath('https://www.gstatic.com/basis-universal/versioned/2021-04-15-ba1c3e4/');
    ktx2.detectSupport(renderer);
    loader.setKTX2Loader(ktx2);
  }
}

/** GLTF loader with Draco, Meshopt, and KTX2 when a WebGL renderer is available. */
export function createBrowserGLTFLoader(renderer?: THREE.WebGLRenderer): GLTFLoader {
  shared ??= new GLTFLoader();
  wireLoader(shared, renderer);
  return shared;
}

async function ensureMeshoptReady() {
  if (typeof window === 'undefined' || !MeshoptDecoder.supported) return;
  meshoptReady ??= MeshoptDecoder.ready.then(() => undefined);
  await meshoptReady;
}

export async function loadGLTF(url: string, renderer?: THREE.WebGLRenderer, timeoutMs = 120000) {
  await ensureMeshoptReady();
  const load = createBrowserGLTFLoader(renderer).loadAsync(url);
  if (!timeoutMs) return load;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    load,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`GLTF load timeout: ${url}`)), timeoutMs);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

if (typeof window !== 'undefined') {
  shared = new GLTFLoader();
  wireLoader(shared);
}
