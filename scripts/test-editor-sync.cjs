const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');const path=require('node:path');
const load=require('./load-ts.cjs');
const {readEditorSync,writeEditorSync}=load('lib/dakar-editor-sync.ts');
const {recordEditorMessage}=load('lib/dakar-editor-conversation-sync.ts');
const {linkedCodexConversation}=load('lib/dakar-codex-conversation.ts');
(async()=>{
 const original=process.cwd(),directory=await fs.mkdtemp(path.join(os.tmpdir(),'dakar-sync-test-'));
 process.chdir(directory);
 try{
  const document={version:1,cityId:'dakar',objects:[{id:'bench',sourceId:'prop:bench',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}]};
  assert.equal(await readEditorSync('dakar'),null);
  const first=await writeEditorSync('dakar',{baseRevision:null,document,selectedId:'bench'});
  assert.equal(first.selectedId,'bench');
  const writes=await Promise.allSettled([1,2].map(x=>writeEditorSync('dakar',{baseRevision:first.revision,document:{...document,objects:[{...document.objects[0],position:[x,0,0]}]}})));
  assert.equal(writes.filter(r=>r.status==='fulfilled').length,1,'concurrent writers cannot overwrite one another');
  assert.match(writes.find(r=>r.status==='rejected').reason.message,/SYNC_CONFLICT/);
  const current=await readEditorSync('dakar');assert.equal(current.document.objects[0].position[0],1);
  await assert.rejects(writeEditorSync('topoexport',{baseRevision:null,document}),/another map/);
  const input={prompt:'test',document,selectedId:'bench',history:[]};
  await Promise.all([recordEditorMessage(input,{role:'user',content:'Move the bench.'}),recordEditorMessage(input,{role:'assistant',content:'Proposal ready.'})]);
  const shared=await readEditorSync('dakar');
  assert.equal(shared.history.length,2);assert.equal(shared.document.objects[0].position[0],1,'conversation updates preserve the current live draft');
  await assert.rejects(writeEditorSync('dakar',{baseRevision:shared.revision,history:[{role:'system',content:'bad'}]}),/Invalid shared conversation/);
  assert.equal(await readEditorSync('topoexport'),null);
  const threadId='test-thread-12345',rolloutPath=path.join(directory,threadId+'.jsonl');
  const entry=(role,text,phase)=>JSON.stringify({type:'response_item',payload:{type:'message',role,phase,content:[{type:role==='user'?'input_text':'output_text',text}]}});
  await fs.writeFile(rolloutPath,[entry('user','Keep the original map.'),entry('assistant','Internal reasoning','commentary'),entry('developer','Private instructions'),entry('assistant','Map checked.','final_answer')].join('\n')+'\n');
  await fs.writeFile(path.join(directory,'.local-data/editor-sync/link.json'),JSON.stringify({threadId,rolloutPath}));
  const linked=await linkedCodexConversation({file:'unused',prefix:[]});
  assert.deepEqual(linked.messages,[{role:'user',content:'Keep the original map.'},{role:'assistant',content:'Map checked.'}]);
  console.log('Linked conversation: selected thread only; developer instructions and commentary excluded.');
  console.log('Shared drafts: revisions, competing writes, city isolation, selection and conversation persistence pass.');
 }finally{process.chdir(original);await fs.rm(directory,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1});
