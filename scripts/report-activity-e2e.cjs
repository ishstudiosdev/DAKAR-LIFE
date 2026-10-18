const fs=require('node:fs'),path=require('node:path'),load=require('./load-ts.cjs');
const {CHALLENGES}=load('lib/cultural-challenges.ts'),directory=path.resolve('output/all-activities-e2e');
const records=new Map(),failedCases=new Map(),logFailures=[];
const logs=fs.readdirSync(directory).filter(name=>/^result-both-\d+\.log$/.test(name)).sort((a,b)=>fs.statSync(path.join(directory,a)).mtimeMs-fs.statSync(path.join(directory,b)).mtimeMs);
for(const name of logs){
 const text=fs.readFileSync(path.join(directory,name),'utf8').replace(/^\uFEFF/,''),match=text.match(/### Result\s*\r?\n([^\r\n]+)/);
 if(!match){logFailures.push({log:name,message:'Browser runner returned no JSON result'});continue;}
 const result=JSON.parse(match[1]);for(const record of result.results??[]){records.set(record.id,record);failedCases.delete(record.id);}for(const failure of result.failures??[]){failedCases.set(failure.id,{...failure,log:name});records.delete(failure.id);}
}
const failures=[...logFailures,...failedCases.values()];
const missing=CHALLENGES.filter(test=>!records.has(test.id)).map(test=>test.id);
const ordered=CHALLENGES.map(test=>records.get(test.id)).filter(Boolean),summary={expected:CHALLENGES.length,activities:ordered.length,timedMissions:ordered.filter(r=>r.mission).length,miniGames:ordered.filter(r=>r.challenge).length,mobile:ordered.filter(r=>r.mobile).length,desktop:ordered.filter(r=>!r.mobile).length,pageErrors:ordered.flatMap(r=>r.pageErrors).length,failures,missing};
fs.writeFileSync(path.join(directory,'report.json'),JSON.stringify({summary,results:ordered},null,2));
const lines=['# Activity E2E results','',`Completed ${summary.activities}/${summary.expected} locations; ${summary.timedMissions} timed missions and ${summary.miniGames} real-time mini-games.`, '', '| Activity | Input | Difficulty | Score | VCFA | XP | Status | Éclats | Mastery | Timed mission |','| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
for(const r of ordered){const c=r.challenge;lines.push(`| ${r.id} | ${r.mobile?'Touch':'Keyboard'} | ${c?.difficulty??''} | ${c?.score??''} | ${c?.money??''} | ${c?.xp??''} | ${c?.status??''} | ${c?.credits??''} | ${c?.mastery??''} | ${r.mission?'Passed':'Missing'} |`);}
fs.writeFileSync(path.join(directory,'report.md'),lines.join('\n')+'\n');console.log(JSON.stringify(summary));
if(failures.length||summary.pageErrors||process.argv.includes('--require-complete')&&(missing.length||summary.timedMissions!==40||summary.miniGames!==40))process.exitCode=1;
