const assert=require('node:assert/strict'),fs=require('node:fs'),load=require('./load-ts.cjs');
const world=load('lib/isometric-world.ts'),art=load('lib/world-3d-dakar.ts');
assert.equal(world.SUBURBS.length,3);
for(const suburb of world.SUBURBS){
 const homes=world.RESIDENTIAL_LOTS.filter(p=>p.suburb===suburb.name);assert.equal(homes.length,8);
 for(const district of world.DISTRICTS){
  const map=world.buildCity(district.id),from=world.entrance(world.homePlace(district.id));
  const garden={x:suburb.park.x+6,y:suburb.park.y+6};
  assert.ok(world.cityPath(map,from,garden).length,`${district.id} reaches ${suburb.name} garden`);
  for(const house of homes){const door=world.entrance(house);assert.ok(world.pedestrianWalkable(map,door.x,door.y),'house frontage has pedestrian access');assert.ok(world.cityPath(map,from,door).length,`route to ${suburb.name} house`);}
 }
}
function document(dir){const bytes=fs.readFileSync(`public/models/${dir}/buildings.glb`);return JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));}
const businesses=document('buildings'),houses=document('houses');
assert.equal(businesses.images.length,8);assert.equal(houses.images.length,4);
for(const doc of [businesses,houses])for(const mesh of doc.meshes)for(const part of mesh.primitives){assert.ok(part.attributes.TEXCOORD_0!==undefined,'authored UVs preserved');assert.ok(doc.materials[part.material].pbrMetallicRoughness.baseColorTexture,'every facade has its supplied atlas');}
const placements=art.commercialAssetPlacements();
assert.ok(placements.length>=25,'most businesses use the building pack');
assert.ok(new Set(placements.map(p=>p.name.split('__')[1])).size>=7,'varied building textures are actually used');
for(const p of placements)assert.ok(businesses.nodes.some(n=>n.name===p.name),`packed model ${p.name} exists`);
console.log(`Three connected suburbs, 24 new houses, ${placements.length} textured businesses, 8 building and 4 house atlases verified.`);
