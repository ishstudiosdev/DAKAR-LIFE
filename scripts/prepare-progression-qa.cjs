// Fixture for an isolated QA server only. Never points at the normal .local-data ledger.
const fs=require('node:fs'),path=require('node:path');
const {newProgression}=require('./load-ts.cjs')('lib/progression.ts');
const directory=path.resolve('output/progression-qa-data');
fs.mkdirSync(directory,{recursive:true});
const account=newProgression(Date.now());account.credits=10000;account.mastery=1000;account.name='Luxury Fixture';
fs.writeFileSync(path.join(directory,'progression-v1.json'),JSON.stringify({version:1,accounts:{'00000000-0000-0000-0000-000000000099':account},scores:[],payments:{}}));
console.log('Prepared isolated QA fixture: '+directory);
