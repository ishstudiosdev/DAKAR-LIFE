const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
const mod={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/dakar-journey.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod,mod.exports);
const {CAREERS,PROJECTS,cityEvent,newJourney,journeyOf,recordActivity,actJourney,makeHomeCard,parseHomeCard,validateHomeCard,DAY}=mod.exports;
const now=Date.parse('2026-10-18T12:00:00Z');
const citizen=()=>({username:'Aminata',balance:100000,xp:0,reputation:0,inventory:[],social:50,fun:50,energy:90,hunger:90,hygiene:90,home:'Studio',neighborhood:'sandaga',outfit:'streetwear',outfitColor:'#286a4f',skinTone:'#9b5e3c',homeLayout:[],achievements:[]});
const act=(p,c,time=now)=>actJourney(p,c,time).player;
let count=0;
for(const career of CAREERS){
  let p=citizen();const original=structuredClone(p);
  assert.equal(journeyOf(p,now).version,1);assert.deepEqual(p,original,'reading an old save is pure');
  assert.throws(()=>act(p,{type:'open',id:career.id}),/chapitre/);
  p=act(p,{type:'choose',id:career.id});
  for(let i=0;i<3;i++)p=recordActivity(p,career.place,`${career.id}:first:${i}`,now+i);
  const repeated=recordActivity(p,career.place,`${career.id}:first:2`,now+99);assert.equal(repeated,p,'completion replay is harmless');
  p=act(p,{type:'milestone',id:career.id});assert.throws(()=>act(p,{type:'milestone',id:career.id}),/palier/);
  p=act(p,{type:'story',id:career.id,choice:'entraide'});assert.equal(p.journey.chapters[career.id],1);
  p=act(p,{type:'open',id:career.id});const opening=structuredClone(p);assert.throws(()=>act(p,{type:'open',id:career.id}),/déjà/);assert.deepEqual(p,opening);
  assert.throws(()=>act(p,{type:'strategy',id:career.id,strategy:'signature'}),/rang/);
  const before=p.balance;p=act(p,{type:'order',id:career.id});assert.equal(p.balance,before-650);
  assert.throws(()=>act(p,{type:'order',id:career.id}),/cours/);assert.throws(()=>act(p,{type:'deliver',id:career.id}),/prestations/);
  assert.throws(()=>act(p,{type:'strategy',id:career.id,strategy:'equilibre'}),/cours/);
  for(let i=0;i<2;i++)p=recordActivity(p,career.place,`${career.id}:order:${i}`,now+100+i);
  const order=p.journey.businesses[career.id].order,preDelivery=p.balance;
  p=act(p,{type:'deliver',id:career.id});assert.equal(p.balance,preDelivery+order.revenue);assert.equal(p.journey.businesses[career.id].earned,order.revenue-order.cost);
  assert.throws(()=>act(p,{type:'deliver',id:career.id}),/prestations/);
  // Earn all later chapters and upgrade through actual paid orders.
  for(let i=0;i<15;i++)p=recordActivity(p,career.place,`${career.id}:later:${i}`,now+200+i);
  p=act(p,{type:'story',id:career.id,choice:'savoir-faire'});p=act(p,{type:'story',id:career.id,choice:'entraide'});
  assert.throws(()=>act(p,{type:'story',id:career.id,choice:'entraide'}),/terminée/);
  for(let i=0;i<5;i++){p=act(p,{type:'order',id:career.id});for(let k=0;k<2;k++)p=recordActivity(p,career.place,`${career.id}:sale:${i}:${k}`,now+300+i*10+k);p=act(p,{type:'deliver',id:career.id});}
  p=act(p,{type:'upgrade',id:career.id});p=act(p,{type:'upgrade',id:career.id});assert.equal(p.journey.businesses[career.id].level,3);assert.throws(()=>act(p,{type:'upgrade',id:career.id}),/maximale/);
  p=act(p,{type:'strategy',id:career.id,strategy:'signature'});assert.equal(p.journey.businesses[career.id].strategy,'signature');
  const saved=JSON.parse(JSON.stringify(p));assert.deepEqual(journeyOf(saved,now+90*DAY),p.journey,'absence does not erase progress');
  count++;
}
let p=citizen();const event=cityEvent(now);
for(let i=0;i<5;i++)p=recordActivity(p,event.places[0],`event:${i}`,now+i);
p=act(p,{type:'event'});assert.ok(p.achievements.includes(event.reward));assert.throws(()=>act(p,{type:'event'}),/cinq/);
assert.equal(cityEvent(event.ends-1).key,event.key);assert.notEqual(cityEvent(event.ends).key,event.key);
assert.throws(()=>act(p,{type:'event'},event.ends),/cinq/);
p=recordActivity(p,cityEvent(event.ends).places[0],'new-event',event.ends);assert.equal(p.journey.event.done,1);
for(const project of PROJECTS){p=act(p,{type:'support',id:project.id});for(let i=0;i<project.goal;i++)p=recordActivity(p,project.places[0],`${project.id}:${i}`,now+i);assert.ok(p.journey.completed.includes(project.id));assert.ok(p.inventory.includes(project.reward));const balance=p.balance;assert.throws(()=>act(p,{type:'contribute',id:project.id}),/terminé/);assert.equal(p.balance,balance);}
p=act(p,{type:'personal',id:'quartier'});assert.throws(()=>act(p,{type:'personal',id:'quartier'}),/déjà/);
const poor={...p,balance:0};assert.throws(()=>act(poor,{type:'host'}),/VCFA/);assert.equal(poor.balance,0);
p=act(p,{type:'host'});assert.equal(p.journey.gatherings,1);assert.throws(()=>act(p,{type:'host'}),/déjà/);p=act(p,{type:'host'},now+DAY);assert.equal(p.journey.gatherings,2);
let receiver=act({...citizen(),username:'Moussa'},{type:'choose',id:'commerce'});const card=makeHomeCard(p,now);receiver=act(receiver,{type:'import',card});assert.equal(receiver.journey.friends.length,1);const contributions=receiver.journey.projects[card.project];receiver=act(receiver,{type:'import',card});assert.equal(receiver.journey.projects[card.project],contributions,'friend help is applied once');
assert.throws(()=>act(p,{type:'import',card}),/propre/);
assert.deepEqual(parseHomeCard(JSON.stringify(card)),card);assert.throws(()=>parseHomeCard('x'.repeat(12001)),/longue/);assert.throws(()=>parseHomeCard('{broken'),/invalide/);
assert.throws(()=>validateHomeCard({...card,layout:[{id:'script',x:1,y:1,rotation:0}]}),/Mobilier/);assert.throws(()=>validateHomeCard({...card,skinTone:'red'}),/Couleur/);assert.throws(()=>act(p,{type:'open',id:'__proto__'}),/inconnu/);
const once=act(citizen(),{type:'greet',id:'commerce'});assert.throws(()=>act(once,{type:'greet',id:'commerce'}),/déjà/);assert.equal(act(once,{type:'greet',id:'commerce'},now+DAY).journey.trust.commerce,6);
// Bounded save size after a long session; no unbounded activity log.
let long=citizen();for(let i=0;i<1500;i++)long=recordActivity(long,'sandaga-market',`long:${i}`,now+i);assert.equal(long.journey.receipts.length,256);assert.ok(long.journey.journal.length<=24);assert.ok(JSON.stringify(long).length<18000);
console.log(`Passed: ${count} complete careers/businesses, chapter choices, duplicate rewards, UTC event rollover, 3 projects, personal goals, hosting, invitation validation, cooperative deduplication, old saves and bounded persistence.`);
