const fs=require("node:fs"),ts=require("typescript"),assert=require("node:assert/strict");
const code=ts.transpileModule(fs.readFileSync("lib/phone-apps.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,moduleBox={exports:{}};
new Function("module","exports","require",code)(moduleBox,moduleBox.exports,require);
const {PHONE_APPS,FOOD_ORDERS,invitationCode,sponsorSlots}=moduleBox.exports;
assert.equal(PHONE_APPS.length,9); assert.equal(new Set(PHONE_APPS.map(app=>app.id)).size,9);
assert.deepEqual(sponsorSlots(),["wallet","video","food","market","maps"]); assert.ok(FOOD_ORDERS.every(item=>item.cost>0&&item.hunger>0));
assert.match(invitationCode("Awa Ndiaye",123456),/^awa-ndiaye-[a-z0-9]+$/); assert.equal(invitationCode("",0),"joueur-0");
console.log("Game phone: nine unique apps, sponsor surfaces, food catalogue, and invitations passed.");
