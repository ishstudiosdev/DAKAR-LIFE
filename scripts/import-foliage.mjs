// Usage: node scripts/import-foliage.mjs "path/to/3D env assets"
// Converts the supplied FBX vegetation into one self-contained, texture-embedded GLB.
// Source downloads stay untouched; only optimized derivatives enter public/.
import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import sharp from 'sharp';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const source = process.argv[2];
if (!source) throw new Error('Pass the folder containing the outdoor FBX and texture packs.');
const output = path.resolve('public/models/foliage');
await fs.mkdir(output, { recursive: true });
const models = ['PalmTree_1', 'PalmTree_2', 'PalmTree_3', 'NormalTree_3', 'NormalTree_5',
  'Bush', 'Bush_Small', 'Bush_Flowers', 'Grass_Large', 'Grass_Small', 'Grass_Large_Extruded',
  'Plant_1', 'Flower_1_Clump', 'Flower_2_Clump'];

// Parse mesh data in Node without trying to load the author's absolute image paths.
THREE.TextureLoader.prototype.load = () => new THREE.Texture();
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); }); }
};
const scene = new THREE.Scene();
const materials = new Map();
for (const name of models) {
  const bytes = await fs.readFile(path.join(source, 'FBX Inddor assets 2', 'FBX', name + '.fbx'));
  const fbx = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  fbx.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(fbx, true);
  const center = bounds.getCenter(new THREE.Vector3());
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) throw new Error(`Invalid bounds: ${name}`);
  const normalize = new THREE.Matrix4().makeScale(1 / height, 1 / height, 1 / height)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));
  const group = new THREE.Group(); group.name = name;
  fbx.traverse(object => {
    if (!object.isMesh) return;
    const geometry = object.geometry.clone().applyMatrix4(normalize.clone().multiply(object.matrixWorld));
    if (!geometry.getAttribute('uv')) {
      // The pack's large grass clump has no UV layer. Map its supplied green gradient
      // by blade height rather than exporting an untextured/default-white surface.
      const positions = geometry.getAttribute('position');
      const uv = new Float32Array(positions.count * 2);
      for (let i = 0; i < positions.count; i++) {
        uv[i * 2] = 0.5 + positions.getX(i) * 0.35;
        uv[i * 2 + 1] = Math.max(0, Math.min(1, positions.getY(i)));
      }
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    // FBX skin/color data is unnecessary for static foliage and can tint the supplied textures.
    for (const key of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(key)) geometry.deleteAttribute(key);
    const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
    const converted = sourceMaterials.map(original => {
      const materialName = original.name === '__DEFAULT' && name.startsWith('Grass') ? 'Grass' : original.name;
      if (!materials.has(materialName)) materials.set(materialName, new THREE.MeshStandardMaterial({
        name: materialName, color: 0xffffff, roughness: 0.95, metalness: 0, side: THREE.DoubleSide,
      }));
      return materials.get(materialName);
    });
    const mesh = new THREE.Mesh(geometry, Array.isArray(object.material) ? converted : converted[0]);
    mesh.name = name + '_mesh'; group.add(mesh);
  });
  scene.add(group);
}
const exported = Buffer.from(await new GLTFExporter().parseAsync(scene, { binary: true }));
const jsonLength = exported.readUInt32LE(12);
const document = JSON.parse(exported.subarray(20, 20 + jsonLength).toString());
const binaryStart = 20 + jsonLength + 8;
const chunks = [exported.subarray(binaryStart)];
let offset = chunks[0].length;
document.images = []; document.textures = [];
document.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
const imageIndices = new Map();
const textureRoot = path.join(source, 'Outdoor textures', 'Textures');
async function texture(name, normal = false) {
  if (imageIndices.has(name)) return imageIndices.get(name);
  const input = path.join(textureRoot, name + '.png');
  const metadata = await sharp(input).metadata();
  const transparent = metadata.hasAlpha;
  const size = normal ? 512 : transparent ? 1024 : name === 'Grass' ? 512 : 1024;
  // FBX textures use flipY=true; GLTFLoader uses flipY=false. Bake that flip into
  // the embedded image to preserve the original UV-to-image relationship.
  const pipeline = sharp(input).flip().resize(size, size, { fit: 'inside', withoutEnlargement: true });
  const bytes = await (transparent ? pipeline.png({ compressionLevel: 9, palette: true, quality: 95 }) : pipeline.jpeg({ quality: 85 })).toBuffer();
  const padding = (4 - offset % 4) % 4;
  if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding; }
  const view = document.bufferViews.length;
  document.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length });
  chunks.push(bytes); offset += bytes.length;
  const image = document.images.length;
  document.images.push({ name, bufferView: view, mimeType: transparent ? 'image/png' : 'image/jpeg' });
  const index = document.textures.length;
  document.textures.push({ source: image, sampler: 0 });
  imageIndices.set(name, index);
  return index;
}
for (const material of document.materials) {
  material.pbrMetallicRoughness.baseColorTexture = { index: await texture(material.name) };
  material.pbrMetallicRoughness.baseColorFactor = [1, 1, 1, 1];
  if (/Leaves|Flowers/.test(material.name)) { material.alphaMode = 'MASK'; material.alphaCutoff = 0.4; }
  if (/Bark|Trunk/.test(material.name)) material.normalTexture = { index: await texture(material.name + '_Normal', true), scale: 0.65 };
}
document.buffers[0].byteLength = offset;
const binary = Buffer.concat(chunks);
const binaryPadding = Buffer.alloc((4 - binary.length % 4) % 4);
const json = Buffer.from(JSON.stringify(document));
const jsonPadding = Buffer.alloc((4 - json.length % 4) % 4, 0x20);
const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + jsonPadding.length + 8 + binary.length + binaryPadding.length, 8);
const jsonHeader = Buffer.alloc(8); jsonHeader.writeUInt32LE(json.length + jsonPadding.length); jsonHeader.writeUInt32LE(0x4e4f534a, 4);
const binaryHeader = Buffer.alloc(8); binaryHeader.writeUInt32LE(binary.length + binaryPadding.length); binaryHeader.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([header, jsonHeader, json, jsonPadding, binaryHeader, binary, binaryPadding]);
await fs.writeFile(path.join(output, 'outdoor.glb'), glb);
// The same supplied grass texture replaces the plain green lawn surfaces.
await sharp(path.join(textureRoot, 'Grass.png')).resize(512, 512).jpeg({ quality: 85 }).toFile(path.join(output, 'grass.jpg'));
await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify({
  source: 'User-supplied outdoor FBX and texture packs',
  model: 'outdoor.glb', models, materials: [...materials.keys()], bytes: glb.length,
  normalization: 'Each model has unit height, is centered on X/Z, and rests at Y=0.',
}, null, 2) + '\n');
console.log(`Imported ${models.length} models, ${document.textures.length} embedded textures: ${(glb.length / 1024 / 1024).toFixed(2)} MB.`);
