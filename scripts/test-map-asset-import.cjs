const assert=require('node:assert/strict');
const THREE=require('three');
const {GLTFLoader}=require('three/addons/loaders/GLTFLoader.js');
const {GLTFExporter}=require('three/addons/exporters/GLTFExporter.js');
const {prepareMapAsset}=require('./load-ts.cjs')('lib/dakar-editor-asset-import.ts');
global.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}readAsDataURL(blob){blob.arrayBuffer().then(result=>{this.result='data:application/octet-stream;base64,'+Buffer.from(result).toString('base64');this.onloadend?.();});}};
global.ProgressEvent=class{constructor(type,options){this.type=type;Object.assign(this,options);}};
async function bounds(file){const model=(await new GLTFLoader().parseAsync(await file.arrayBuffer(),'')).scene;model.updateMatrixWorld(true);return new THREE.Box3().setFromObject(model,true);}
function centered(b,height){const c=b.getCenter(new THREE.Vector3());assert.ok(Math.abs(c.x)<1e-5&&Math.abs(c.z)<1e-5,'floor pivot is centered horizontally');assert.ok(Math.abs(b.min.y)<1e-5,'pivot is on the ground');assert.ok(Math.abs(b.getSize(new THREE.Vector3()).y-height)<1e-5,'requested metre height survives export');}
(async()=>{
 const obj=new File(['o Offset prop\nv 8 4 6\nv 10 4 6\nv 10 6 6\nv 8 6 6\nf 1 2 3\nf 1 3 4\n'],'test-offset.obj');
 const prepared=await prepareMapAsset([obj],obj,1.5);assert.equal(prepared.triangles,2);assert.deepEqual(prepared.dimensions,[1.5,1.5,0]);centered(await bounds(prepared.file),1.5);prepared.dispose();
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(2,4,2),new THREE.MeshStandardMaterial({color:'#658a6f'}));mesh.position.set(15,8,-7);const scene=new THREE.Group();scene.position.set(10,4,5);scene.add(mesh);
 const bytes=await new GLTFExporter().parseAsync(scene,{binary:true});const original=new File([bytes],'original-transformed.glb');const imported=await prepareMapAsset([original],original,2);centered(await bounds(imported.file),2);assert.equal(imported.triangles,12);imported.dispose();mesh.geometry.dispose();mesh.material.dispose();
 // A .gltf with a separate binary buffer must embed that buffer into the exported GLB.
 const source=Buffer.from(bytes),jsonLength=source.readUInt32LE(12),json=JSON.parse(source.subarray(20,20+jsonLength));const binAt=20+jsonLength,binLength=source.readUInt32LE(binAt);const bin=new File([source.subarray(binAt+8,binAt+8+binLength)],'external.bin');json.buffers[0].uri='external.bin';const gltf=new File([JSON.stringify(json)],'external.gltf');
 const external=await prepareMapAsset([gltf,bin],gltf);centered(await bounds(external.file),4);external.dispose();
 const nestedModel=new File([await gltf.text()],'external.gltf'),nestedBin=new File([await bin.arrayBuffer()],'external.bin'),otherBin=new File(['wrong binary'],'external.bin');Object.defineProperty(nestedModel,'webkitRelativePath',{value:'set-a/external.gltf'});Object.defineProperty(nestedBin,'webkitRelativePath',{value:'set-a/external.bin'});Object.defineProperty(otherBin,'webkitRelativePath',{value:'set-b/external.bin'});const nested=await prepareMapAsset([otherBin,nestedModel,nestedBin],nestedModel);centered(await bounds(nested.file),4);nested.dispose();
 const coloredObj=new File(['mtllib correct.mtl\n'+await obj.text()+'usemtl Clay\nf 1 2 3\n'],'colored.obj'),wrongMtl=new File(['newmtl Clay\nKd 0 1 0'],'wrong.mtl'),correctMtl=new File(['newmtl Clay\nKd 0.8 0.2 0.1'],'correct.mtl');const colored=await prepareMapAsset([wrongMtl,coloredObj,correctMtl],coloredObj);const coloredModel=(await new GLTFLoader().parseAsync(await colored.file.arrayBuffer(),'')).scene;let hasClay=false;coloredModel.traverse(o=>{if(o.isMesh){const mats=Array.isArray(o.material)?o.material:[o.material];hasClay ||= mats.some(m=>m.color.r>m.color.g*2);}});assert.ok(hasClay,'OBJ uses its named MTL rather than the first MTL in the folder');colored.dispose();
 await assert.rejects(prepareMapAsset([gltf],gltf),/Missing companion file/);
 const empty=new File(['o Empty'],'empty.obj');await assert.rejects(prepareMapAsset([empty],empty),/visible 3D mesh/);
 await assert.rejects(prepareMapAsset([new File(['x'],'file.blend')],new File(['x'],'file.blend')),/GLB, glTF, FBX or OBJ/);
 console.log('Asset imports pass: OBJ, transformed GLB, external-buffer glTF, embedded export, metre height/floor pivot, missing dependencies and invalid models.');
})().catch(e=>{console.error(e);process.exitCode=1;});
