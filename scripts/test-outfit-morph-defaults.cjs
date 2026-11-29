const fs=require('fs'),assert=require('node:assert/strict');
for(const id of ['wax','sunflower','beige','jumpsuit','burgundy','leopard','navy','jilbab','shopkeeper-a','shopkeeper-b']){
 const b=fs.readFileSync(`.local-data/vertex-pack/outfit-${id}-morph-study.glb`);const len=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+len));const mesh=j.meshes.find(m=>m.extras?.targetNames?.includes('Large Hips'));assert.ok(mesh,`${id}: body morph names missing`);assert.equal(mesh.weights.length,13);assert.ok(mesh.weights.every(w=>w===0),`${id}: default outfit must keep all morphs off`);console.log(`${id}: 13 named garment morphs have neutral defaults`);
}
