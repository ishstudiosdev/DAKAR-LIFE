const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const {createWorld3DAvatar,syncWorld3DAvatar} = load('lib/world-3d-avatar.ts');

const base={skinTone:'#9b5e3c',outfitColor:'#2d6a4f',outfit:'streetwear',hairStyle:'short',hairColor:'#211811',accessory:'none'};
const avatar=createWorld3DAvatar(base);
const ordinaryParts=avatar.children.length;
assert.ok(ordinaryParts>=12,'saved player renders body and face parts');
syncWorld3DAvatar(avatar,base);
assert.equal(avatar.children.length,ordinaryParts,'unchanged player appearance is not rebuilt each frame');
syncWorld3DAvatar(avatar,{...base,outfit:'boubou',outfitColor:'#4b8f82',hairStyle:'afro',accessory:'glasses'});
assert.notEqual(avatar.userData.appearanceKey,[base.skinTone,base.outfitColor,base.outfit,base.hairStyle,base.hairColor,undefined,base.accessory,undefined].join('|'));
assert.ok(avatar.children.length>ordinaryParts,'boubou, afro and glasses are represented in 3D');
const ceremonialParts=avatar.children.length;
syncWorld3DAvatar(avatar,{...base,outfit:'boubou-ndar-white',outfitColor:'#fffaf0',hairStyle:'bald',accessory:'none'});
assert.ok(avatar.children.length<ceremonialParts,'bald choice removes hair and glasses');
console.log('3D avatar follows saved outfit, hair and accessory changes without rebuilding unchanged frames.');
