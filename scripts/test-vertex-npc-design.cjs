const assert=require('node:assert/strict'),load=require('./load-ts.cjs');
const {NPC_CAST}=load('lib/npc-catalog.ts'),{vertexNpcDesign}=load('lib/vertex-npc-design.ts');
let female=NPC_CAST.filter(x=>x.gender==='female'),male=NPC_CAST.filter(x=>x.gender==='male'),looks=new Set();
for(const p of female){const a=vertexNpcDesign(p),b=vertexNpcDesign(p);assert.deepEqual(a,b);assert(a.appearance.height>=1.45&&a.appearance.height<=1.9);assert(a.appearance.tone>=0&&a.appearance.tone<=4);assert(Object.values(a.appearance.values).every(x=>x>=0&&x<=.8));assert(['marieme','fatou'].includes(a.variant));looks.add(JSON.stringify(a));}
for(const p of male)assert.equal(vertexNpcDesign(p),null);
const wrappedService=female.filter(p=>p.wardrobe==='service'&&p.hair==='wrap');
assert(wrappedService.length>0);
for(const p of wrappedService)assert.equal(vertexNpcDesign(p).variant,'marieme','service headwrap must not force the market dress');
assert.notEqual(vertexNpcDesign(wrappedService[0]).top,vertexNpcDesign(wrappedService[1]).top,'wrapped service workers need distinct outfit colors');
for(const p of female){const d=vertexNpcDesign(p);assert.equal(!!d.gym,p.wardrobe==='sport'&&d.variant==='marieme','gym outfit is limited to sport studies');}
const theatre=vertexNpcDesign(female.find(p=>p.id==='grand-theatre'));
assert.equal(theatre.variant,'fatou','theatre host wears the fitted dress');
assert.equal(theatre.hair,'cornrows','dress and hairstyle are independent');
assert.equal(looks.size,female.length,'female studies should have distinct combinations');console.log(`PASS: ${female.length} individual female studies; ${male.length} male roles remain on existing representation`);
