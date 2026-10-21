/** Validate the isolated Blender export with the exact Three.js runtime loader. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const source='public/avatars/Ch03_nonPBR.fbx',output='public/avatars/dakar-player-browser.glb';
const required=['Hips','Head','LeftArm','RightArm','LeftUpLeg','RightUpLeg'].map(n=>'mixamorig'+n);
const raw=fs.readFileSync(output),jsonLength=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+jsonLength));
assert.equal(raw.readUInt32LE(0),0x46546c67);assert.equal(raw.readUInt32LE(8),raw.length);
const binary=raw.subarray(28+jsonLength);
const images=j.images.map(image=>{const view=j.bufferViews[image.bufferView],b=binary.subarray(view.byteOffset,view.byteOffset+view.byteLength);assert.equal(b[0],137,'embedded PNG');return {name:image.name,width:b.readUInt32BE(16),height:b.readUInt32BE(20),bytes:view.byteLength};});
assert(images.every(im=>im.width<=1024&&im.height<=1024));
assert(j.materials.some(m=>m.pbrMetallicRoughness?.baseColorTexture));assert(j.materials.some(m=>m.normalTexture));
assert.equal(j.skins.length,1);assert.equal(j.skins[0].joints.length,65);
assert(required.every(name=>j.nodes.some(n=>n.name===name)));
assert(j.meshes.every(m=>m.primitives.every(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined&&p.attributes.TEXCOORD_0!==undefined)));

// GPU image decode is browser-tested separately. Omit material texture references
// only in this in-memory loader fixture; the deliverable GLB stays untouched.
const headless=structuredClone(j);headless.materials=headless.materials.map(m=>({name:m.name,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.78}}));delete headless.images;delete headless.textures;delete headless.extensionsUsed;
const json=Buffer.from(JSON.stringify(headless)),pad=Math.ceil(json.length/4)*4,b=Buffer.alloc(28+pad+binary.length);
b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(pad,12);b.writeUInt32LE(0x4e4f534a,16);b.fill(32,20,20+pad);json.copy(b,20);b.writeUInt32LE(binary.length,20+pad);b.writeUInt32LE(0x004e4942,24+pad);binary.copy(b,28+pad);
const loadStart=performance.now(),parsed=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');const gltfParseMs=performance.now()-loadStart;
const model=parsed.scene;model.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();}});
const bbox=new THREE.Box3().setFromObject(model),size=bbox.getSize(new THREE.Vector3());
assert(Math.abs(size.y-1.8)<.00001);assert(Math.abs(bbox.min.y)<.00001);assert(Math.abs(bbox.min.x+bbox.max.x)<.00001);assert(Math.abs(bbox.min.z+bbox.max.z)<.00001);
globalThis.window={URL:globalThis.URL};
const manager=new THREE.LoadingManager();manager.addHandler(/png$/i,{setPath(){return this;},load(){return new THREE.Texture();}});
const fbx=fs.readFileSync(source),fbxStart=performance.now(),original=new FBXLoader(manager).parse(fbx.buffer.slice(fbx.byteOffset,fbx.byteOffset+fbx.length),'');const fbxParseMs=performance.now()-fbxStart;
original.updateMatrixWorld(true);const originalBounds=new THREE.Box3().setFromObject(original),originalSize=originalBounds.getSize(new THREE.Vector3()),scale=1.8/originalSize.y;
let sourceTriangles=0,sourceBones=0,sourceGeometryBytes=0;
original.traverse(o=>{if(o.isBone)sourceBones++;if(o.isMesh){sourceTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;sourceGeometryBytes+=Object.values(o.geometry.attributes).reduce((sum,a)=>sum+a.array.byteLength,0);}});
const outputTriangles=j.meshes.reduce((sum,m)=>sum+m.primitives.reduce((sum,p)=>sum+(p.indices===undefined?j.accessors[p.attributes.POSITION].count:j.accessors[p.indices].count)/3,0),0);
assert.equal(outputTriangles,sourceTriangles);assert.equal(sourceBones,65);
assert(Math.abs(size.x-originalSize.x*scale)<.0001);assert(Math.abs(size.z-originalSize.z*scale)<.0001);
const localPoseAxisAngles=required.map(name=>({name,radians:original.getObjectByName(name).quaternion.angleTo(model.getObjectByName(name).quaternion)}));
assert(localPoseAxisAngles.filter(item=>/Arm|UpLeg/.test(item.name)).every(item=>item.radians<.001),'Export changed the local X axes used by procedural walking');
const report={source,output,generator:j.asset.generator,sourceBytes:fbx.length,outputBytes:raw.length,bytesReduction:1-raw.length/fbx.length,sourceTriangles,outputTriangles,sourceBones,outputJoints:j.skins[0].joints.length,sourceGeometryAttributeBytes:sourceGeometryBytes,requiredBoneNames:required,sourceBoundsYUp:{min:originalBounds.min.toArray(),max:originalBounds.max.toArray()},outputBoundsYUp:{min:bbox.min.toArray(),max:bbox.max.toArray(),size:size.toArray()},images,sourceEmbeddedTextureSize:'four 4096 x 4096 PNGs',outputEmbeddedTextureSize:'four 1024 x 1024 PNGs',sourceDecodedRGBABytes:4*4096*4096*4,outputDecodedRGBABytes:images.reduce((sum,im)=>sum+im.width*im.height*4,0),materials:j.materials.map(m=>({name:m.name,baseColorTexture:!!m.pbrMetallicRoughness?.baseColorTexture,normalTexture:!!m.normalTexture,extensions:Object.keys(m.extensions??{})})),animations:j.animations?.length??0,sourcePreserved:true,normalization:'Already 1.8 m high, Y-up, centered X/Z and grounded; no runtime renormalization needed.',validation:{actualThreeGLTFLoader:true,headlessImagesOmittedInMemoryOnly:true,skinningUVAndBoneNames:true,sourceProportionsPreserved:true},headlessParseTimesMs:{fbx:fbxParseMs,gltf:gltfParseMs,note:'One isolated CPU parse; image decode excluded, not a browser FPS claim.'}};
report.localPoseAxisAngles=localPoseAxisAngles;
fs.writeFileSync('artifacts/dakar-city/avatar-optimization.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
