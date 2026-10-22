const assert=require('node:assert/strict');
const load=require('./load-ts.cjs');
const {createDefaultEditorDocument}=load('lib/dakar-city-layout.ts');
const {codexMapStatus,startCodexMapJob,codexMapJob,cancelCodexMapJob}=load('lib/dakar-editor-codex-server.ts');
(async()=>{
 console.log(await codexMapStatus());
 const document=createDefaultEditorDocument();
 const start=await startCodexMapJob({prompt:'Move the selected cafe exactly 5 metres north and change its wall color to #38766e. Keep everything else unchanged.',document,selectedId:'cafe',history:[]});
 const deadline=Date.now()+240000;
 while(Date.now()<deadline){const job=codexMapJob(start.id);if(job.state==='complete'){const cafe=job.proposal.document.objects.find(o=>o.id==='cafe');assert.equal(cafe.position[2],-65);assert.equal(cafe.color.toLowerCase(),'#38766e');assert.equal(job.proposal.changes.length,1);console.log(JSON.stringify({liveCodex:true,summary:job.proposal.summary,changes:job.proposal.changes,cafe},null,2));return;}
 if(job.state!=='running')throw Error(job.error||job.message);await new Promise(r=>setTimeout(r,1000));}
 cancelCodexMapJob(start.id);throw Error('Live Codex check timed out.');
})().catch(error=>{console.error(error.message);process.exitCode=1;});
