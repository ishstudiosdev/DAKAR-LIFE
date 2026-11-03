const assert=require('node:assert/strict');
const load=require('./load-ts.cjs');
const {NPC_CAST}=load('lib/npc-catalog.ts');
const {OUTFIT_STUDIES,OUTFIT_ASSIGNMENT_STUDIES}=load('lib/outfit-studies.ts');
assert.equal(OUTFIT_STUDIES.length,10);
assert.equal(OUTFIT_ASSIGNMENT_STUDIES.length,10);
assert.equal(new Set(OUTFIT_ASSIGNMENT_STUDIES.map(a=>a.outfitId)).size,10,'each outfit has one assignment');
assert.equal(new Set(OUTFIT_ASSIGNMENT_STUDIES.map(a=>a.npcId)).size,10,'each NPC has a distinct outfit');
for(const a of OUTFIT_ASSIGNMENT_STUDIES){
 const outfit=OUTFIT_STUDIES.find(o=>o.id===a.outfitId),npc=NPC_CAST.find(n=>n.id===a.npcId);
 assert.ok(outfit,`unknown outfit ${a.outfitId}`);
 assert.ok(npc,`unknown NPC ${a.npcId}`);
 assert.equal(npc.gender,'female',`${npc.name} is not in the female cast`);
 assert.equal(a.palette.length,3,`${outfit.id} needs three tint choices`);
 assert.equal(a.palette[0].toLowerCase(),'#ffffff',`${outfit.id} needs original color`);
 assert.ok(a.palette.every(c=>/^#[0-9a-f]{6}$/i.test(c)),`${outfit.id} has invalid colors`);
 assert.equal(new Set(a.palette.map(c=>c.toLowerCase())).size,3,`${outfit.id} colors duplicate`);
 console.log(`${npc.name}: ${outfit.label}`);
}
console.log('Ten distinct female NPC outfit plans and palettes validated; fitting remains pending.');
