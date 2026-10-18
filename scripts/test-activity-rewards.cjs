const assert=require('node:assert/strict'),load=require('./load-ts.cjs');
const {CHALLENGES,challengeRewards,challengePrompts,challengeDuration}=load('lib/cultural-challenges.ts');
const {newProgression,applyProgression}=load('lib/progression.ts');
const byId=id=>CHALLENGES.find(c=>c.id===id);
assert.equal(new Set(CHALLENGES.map(c=>c.rewardBand)).size,4);
for(const challenge of CHALLENGES)for(const difficulty of [1,2,3]){
 let prior={money:0,xp:0,status:0,credits:0,mastery:0};
 for(const score of [0,199,200,499,500,750,1000]){
  const reward=challengeRewards(challenge,difficulty,score);
  for(const key of Object.keys(reward)){assert.ok(Number.isInteger(reward[key])&&reward[key]>=prior[key],`${challenge.id}/${difficulty}/${score}: monotonic ${key}`);}
  if(score<200)assert.equal(reward.credits,0);if(score<500)assert.equal(reward.mastery,0);
  prior=reward;
 }
 const now=10000,state=newProgression(now);
 applyProgression(state,{action:'start',challengeId:challenge.id,difficulty},now,()=>challenge.id,()=>123);
 const result=applyProgression(state,{action:'finish',runId:challenge.id,inputs:challengePrompts(123,difficulty).map(p=>({at:p.at,lane:p.lane}))},now+challengeDuration(difficulty)+100,()=>'',()=>123);
 const quote=challengeRewards(challenge,difficulty,1000);
 assert.equal(result.money,Math.round(quote.money*1.1));assert.equal(result.xp,quote.xp);assert.equal(result.status,quote.status);assert.equal(result.mastery,quote.mastery);
 assert.equal(result.credits,quote.credits+(difficulty===3?20:0));
 const old=state.credits;applyProgression(state,{action:'finish',runId:challenge.id,inputs:[]},now+40000,()=>'',()=>123);assert.equal(state.credits,old);
}
for(const difficulty of [1,2,3]){
 const cafe=challengeRewards(byId('cafe'),difficulty,1000),theatre=challengeRewards(byId('grand-theatre'),difficulty,1000);
 for(const key of ['money','xp','status','credits','mastery'])assert.ok(theatre[key]>cafe[key],`headline beats everyday ${key}`);
 const community=challengeRewards(byId('city-hall'),difficulty,1000),garage=challengeRewards(byId('car'),difficulty,1000);
 assert.ok(community.status>garage.status&&community.money<garage.money,'community work rewards status, trade rewards cash');
}
console.log('Passed: 40 activity-specific rewards at all three difficulties; four reward bands, score thresholds, monotonic payouts, specialties, actual settlement and replay protection.');
