const assert = require('node:assert/strict');
const fs = require('node:fs');
const THREE = require('three');
const load = require('./load-ts.cjs');
global.window = { URL: { createObjectURL: () => '' } };
global.document = { createElementNS: () => ({ addEventListener(){}, removeEventListener(){}, set src(v){} }) };
global.fetch = async url => ({ok:true,json:async()=>JSON.parse(fs.readFileSync(`public${url.split('?')[0]}`))});

(async () => {
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const bytes = fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const parse = () => new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const { preparePlayerCustomization, applyPlayerCustomization } = load('lib/player-customization.ts');
  const { MARIEME_APPEARANCE: look, prepareMariemeHair, styleMarieme } = load('lib/marieme-character.ts');
  const player = parse(), npc = parse();
  await Promise.all([preparePlayerCustomization(player),preparePlayerCustomization(npc)]);
  applyPlayerCustomization(player,'braids','none','#9b5e3c','indigo-tank|dakar-print|leather-sandals');
  const playerColor = player.getObjectByName('modular-indigo-top').material.color.clone();
  const playerPositions = player.getObjectByName('Ch03').geometry.attributes.position.array.slice();
  const playerHair = player.getObjectByName('reference-cornrows').geometry.attributes.position.array.slice();
  await prepareMariemeHair(npc);
  applyPlayerCustomization(npc,look.hairStyle,look.accessory,look.skinTone,look.outfit,look.facialFeatures);
  styleMarieme(npc);
  const top = npc.getObjectByName('modular-indigo-top'), pants = npc.getObjectByName('modular-dakar-pants');
  assert.ok(top.visible && pants.visible);
  assert.ok(top.isSkinnedMesh && pants.isSkinnedMesh);
  assert.ok(top.material.color.equals(new THREE.Color('#64354e')));
  assert.ok(pants.material.color.equals(new THREE.Color('#292b36')));
  assert.equal(pants.material.map,null);
  assert.ok(npc.getObjectByName('reference-cornrows').visible);
  assert.equal(npc.getObjectByName('reference-cornrows').parent,npc.getObjectByName('mixamorigHead'));
  const hair=npc.getObjectByName('reference-cornrows');
  assert.equal(hair.userData.hairstyle,'marieme-braided-nape-bun');
  assert.ok(hair.geometry.attributes.position.array.some((v,i)=>Math.abs(v-playerHair[i])>1),'bun differs visibly from loose player braids');
  const attachment=hair.matrix.clone();
  const head=npc.getObjectByName('mixamorigHead');
  for(const pose of [[.4,0,0],[-.3,.6,0],[0,-.6,.25]]) {
    head.rotation.set(...pose);npc.updateMatrixWorld(true);
    const relative=head.matrixWorld.clone().invert().multiply(hair.matrixWorld);
    relative.elements.forEach((v,i)=>assert.ok(Math.abs(v-attachment.elements[i])<1e-5,'bun remains attached in head poses'));
  }
  assert.deepEqual(player.getObjectByName('reference-cornrows').geometry.attributes.position.array,playerHair,'player hairstyle is untouched');
  assert.equal(top.skeleton,npc.getObjectByName('Ch03').skeleton);
  assert.ok(npc.getObjectByName('Ch03').geometry.attributes.position.array.some((v,i)=>Math.abs(v-playerPositions[i])>.01),'face differs geometrically, not just a clothing recolour');
  styleMarieme(npc);
  assert.ok(player.getObjectByName('modular-indigo-top').material.color.equals(playerColor),'NPC styling never affects player materials');
  assert.deepEqual(player.getObjectByName('Ch03').geometry.attributes.position.array,playerPositions,'player face remains untouched');
  console.log('Marième: distinct facial geometry, fitted weighted outfit, head-bound cornrows, and independent player assets verified.');
})().catch(error=>{console.error(error);process.exitCode=1;});
