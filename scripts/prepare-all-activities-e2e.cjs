// Builds a browser-runner manifest from the real activity catalogue, never a copied list.
const fs=require('node:fs'),path=require('node:path'),load=require('./load-ts.cjs');
const {CHALLENGES,REWARD_BANDS}=load('lib/cultural-challenges.ts');
const {CITY_ACTIVITIES}=load('lib/city-activities.ts');
const {findPlace}=load('lib/isometric-world.ts');
const options=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split('=')));
const offset=Number(options.offset||0),limit=Number(options.limit||40),mode=options.mode||'both';
if(!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||!['both','challenge','mission'].includes(mode))throw Error('Invalid E2E slice');
const cases=CHALLENGES.map((challenge,index)=>{
 const place=findPlace(challenge.placeId),mission=CITY_ACTIVITIES.find(a=>a.placeId===challenge.placeId);
 if(!place||!mission)throw Error('Missing activity destination '+challenge.id);
 return {...challenge,index,difficulty:1+index%3,placeName:place.place.name,seller:place.place.seller,hood:place.hood,mission,band:REWARD_BANDS[challenge.rewardBand]};
}).slice(offset,offset+limit);
const directory=path.resolve('output/all-activities-e2e');fs.mkdirSync(directory,{recursive:true});
const config={base:options.base||'http://localhost:3002',mode,offset,workers:2,cases};
const template=fs.readFileSync('scripts/check-all-activities.js','utf8');
if(!template.includes('/* E2E_CONFIG */{}'))throw Error('Missing manifest marker');
const target=path.join(directory,`run-${mode}-${offset}.js`);
fs.writeFileSync(target,template.replace('/* E2E_CONFIG */{}',JSON.stringify(config)));
console.log(JSON.stringify({runner:target,serverDataDirectory:directory,activities:cases.map(c=>c.id),mode}));
