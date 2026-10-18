const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const mod={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/needs-effects.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(mod,mod.exports);
const {needsCondition,needsWalkMultiplier,quoteShift,finishShift,eligibleForMealAid}=mod.exports;
const healthy={hunger:60,energy:60,fun:60,social:60,hygiene:60};
const full={hunger:100,energy:100,fun:100,social:100,hygiene:100};
assert.deepEqual(quoteShift(healthy,1000),{allowed:true,reason:null,salary:1000,xp:25,duration:8000});
assert.equal(quoteShift({...full,username:'Awa',inventory:[]},1000).salary,1100,'extra player fields must not disable well-being bonus');
assert.equal(quoteShift(full,1000).xp,28);
assert.equal(quoteShift({...full,social:70},1000).salary,1100);
assert.equal(quoteShift({...full,social:69},1000).salary,1000,'all needs must meet the healthy bonus threshold');
for(const key of Object.keys(healthy)){
  let previous=needsCondition({...healthy,[key]:0});
  for(let value=1;value<=100;value++){
    const current=needsCondition({...healthy,[key]:value});
    assert.ok(current.payMultiplier>=previous.payMultiplier&&current.xpMultiplier>=previous.xpMultiplier&&current.walkMultiplier>=previous.walkMultiplier&&current.durationMultiplier<=previous.durationMultiplier,`${key}: recovery never makes penalties worse`);
    assert.ok(current.walkMultiplier>=.55&&current.walkMultiplier<=1,'walking always permits recovery travel');
    previous=current;
  }
}
for(const key of ['hunger','energy']){
  assert.equal(quoteShift({...healthy,[key]:9},1000).allowed,false,`${key} below 10 blocks new work`);
  assert.equal(quoteShift({...healthy,[key]:10},1000).allowed,true,`${key} at 10 permits work`);
}
assert.equal(quoteShift({...healthy,hunger:40},1000).salary,1000);
assert.ok(quoteShift({...healthy,hunger:39},1000).salary<1000);
assert.ok(quoteShift({...healthy,hunger:19},1000).salary<quoteShift({...healthy,hunger:20},1000).salary);
assert.ok(quoteShift({...healthy,energy:19},1000).duration>quoteShift({...healthy,energy:20},1000).duration);
for(const key of ['fun','social'])assert.ok(quoteShift({...healthy,[key]:19},1000).xp<25&&quoteShift({...healthy,[key]:19},1000).duration>8000,`${key} affects learning and pace`);
assert.ok(quoteShift({...healthy,hygiene:19},1000).salary<1000&&quoteShift({...healthy,hygiene:19},1000).duration>8000,'hygiene affects work');
const fragile={...healthy,hygiene:0,hunger:15};
assert.equal(needsCondition(fragile).fragile,true);
assert.equal(quoteShift(fragile,1000).allowed,false);
assert.equal(quoteShift({...fragile,hygiene:40},1000).allowed,true,'a free shower removes the combined condition');
assert.equal(quoteShift({...fragile,hygiene:10},1000).allowed,false,'low hygiene independently blocks customer-facing work');
assert.equal(quoteShift({...fragile,hygiene:20},1000).allowed,true,'a free shower reaches the work threshold');
assert.equal(quoteShift({...fragile,hunger:20},1000).allowed,false,'food does not remove hygiene denial');
const original={...healthy,balance:200,xp:100};
const quote=quoteShift(original,1000);
const completed=finishShift({...original,hunger:0,energy:0},quote);
assert.equal(completed.balance,1200,'promised reward survives a decay tick during work');
assert.equal(completed.xp,125);
assert.equal(completed.hunger,0);assert.equal(completed.energy,0,'costs cannot make needs negative');
assert.equal(completed.hygiene,57);assert.equal(completed.fun,56);assert.equal(completed.social,58);
assert.deepEqual(original,{...healthy,balance:200,xp:100},'settlement is pure');
assert.throws(()=>finishShift(original,quoteShift({...healthy,energy:0},1000)),'blocked work cannot pay');
assert.equal(eligibleForMealAid({hunger:19},499),true);
assert.equal(eligibleForMealAid({hunger:20},499),false);
assert.equal(eligibleForMealAid({hunger:19},500),false);
let broke={hunger:0,energy:0,hygiene:0,fun:0,social:0,balance:0,xp:0};
assert.equal(eligibleForMealAid(broke,broke.balance),true);
broke={...broke,hunger:broke.hunger+30,energy:broke.energy+35,hygiene:broke.hygiene+40};
assert.equal(quoteShift(broke,1000).allowed,true,'meal aid, rest and shower recover a zero-needs, zero-money player');
assert.ok(needsWalkMultiplier(broke)>needsWalkMultiplier({...full,hunger:0,energy:0,hygiene:0}));
console.log('Passed: all five needs, tier boundaries, healthy bonuses, monotonic recovery, combined neglect, guaranteed shift terms, bounded costs and zero-money recovery.');
