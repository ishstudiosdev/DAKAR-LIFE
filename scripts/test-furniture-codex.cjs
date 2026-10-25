const assert=require('node:assert/strict');
const load=require('./load-ts.cjs');
const {furnitureDocument,furniturePlacements,parseFurnitureDocument,parseCodexFurnitureRequest,buildCodexFurnitureProposal,CODEX_FURNITURE_SCHEMA}=load('lib/furniture-codex.ts');
const placements=[{id:'sofa-1',sourceId:'teranga-family-sofa',position:[0,0,-2],rotation:0,scale:1},{id:'table-1',sourceId:'teranga-low-coffee-table',position:[0,0,0],rotation:0,scale:1}];
const base=furnitureDocument(placements);
assert.deepEqual(furniturePlacements(base),placements);
const input=parseCodexFurnitureRequest({prompt:' Recolor the sofa ',document:base,selectedId:'sofa-1',inspectedSourceId:'courtyard-armchair',history:[]});
assert.equal(input.prompt,'Recolor the sofa');assert.equal(input.selectedId,'sofa-1');assert.equal(input.inspectedSourceId,'furniture:courtyard-armchair');
assert.equal(parseCodexFurnitureRequest({...input,selectedId:'missing'}).selectedId,null);
assert.throws(()=>parseCodexFurnitureRequest({...input,prompt:''}));
const raw={summary:'Sage sofa and a reading lamp.',upserts:[{...base.objects[0],color:'#779080'}, {id:'lamp-new',sourceId:'furniture:cotton-shade-floor-lamp',position:[1.5,0,-2],rotation:[0,0,0],scale:[1,1,1],color:null}],removeIds:[]};
const result=buildCodexFurnitureProposal(base,raw);
assert.equal(result.document.objects.length,3);assert.deepEqual(result.changes.map(c=>c.kind),['updated','added']);assert.equal(result.document.objects[0].color,'#779080');
assert.deepEqual(base,furnitureDocument(placements),'Planning leaves the original room untouched');
assert.deepEqual(result.document.objects[1],base.objects[1],'Unrelated furniture preserved');
assert.equal(buildCodexFurnitureProposal(base,{summary:'Select a piece first.',upserts:[],removeIds:[]}).changes.length,0);
assert.equal(buildCodexFurnitureProposal(base,{summary:'Remove table.',upserts:[],removeIds:['table-1']}).document.objects.length,1);
for(const upserts of [
  [{...raw.upserts[0],sourceId:'prop:bench'}],
  [{...raw.upserts[0],sourceId:'furniture:imaginary-chair'}],
  [{...raw.upserts[0],rotation:[.1,0,0]}],
  [{...raw.upserts[0],scale:[1,2,1]}],
  [{...raw.upserts[0],scale:[11,11,11]}],
  [{...raw.upserts[0],position:[50,0,0]}],
  [{...raw.upserts[0],position:[NaN,0,0]}],
  [{...raw.upserts[0],color:'red'}],
  [{...raw.upserts[0],hidden:true}],
  [{...raw.upserts[0],assetUrl:'/models/imported.glb'}],
  [raw.upserts[0],raw.upserts[0]]
])assert.throws(()=>buildCodexFurnitureProposal(base,{...raw,upserts}));
assert.throws(()=>buildCodexFurnitureProposal(base,{...raw,removeIds:['unknown']}));
assert.throws(()=>buildCodexFurnitureProposal(base,{...raw,removeIds:['sofa-1']}));
assert.throws(()=>buildCodexFurnitureProposal(base,{...raw,mapAction:'duplicate-east'}));
assert.throws(()=>parseFurnitureDocument({...base,roads:[]}));
assert.throws(()=>parseFurnitureDocument({...base,cityId:'dakar'}));
const full=furnitureDocument(Array.from({length:150},(_,i)=>({...placements[0],id:'piece-'+i})));
assert.throws(()=>buildCodexFurnitureProposal(full,{...raw,upserts:[raw.upserts[1]]}));
assert.ok(buildCodexFurnitureProposal(base,{...raw,upserts:[{...raw.upserts[0],position:[4,0,0]}]}).warnings.length);
assert.deepEqual(CODEX_FURNITURE_SCHEMA.required,['summary','upserts','removeIds']);
console.log('Furniture Codex: catalog-only edits, add/update/remove, round trips, exact room snapshots, transforms, limits, room bounds and map isolation pass.');
