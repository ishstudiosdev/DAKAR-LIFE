const fs=require('node:fs'),assert=require('node:assert/strict');
const root='.local-data/checkpoints/merged-map-20261111';
async function main(){
 const report=JSON.parse(fs.readFileSync(root+'/merge-report.json','utf8'));
 assert.equal(report.conflicts.length,0,'Resolve merge conflicts before saving.');
 const document=JSON.parse(fs.readFileSync(root+'/proposed.json','utf8'));
 const base='http://127.0.0.1:3000';
 const request=async(url,options)=>{const res=await fetch(base+url,{...options,signal:AbortSignal.timeout(120000)});const data=await res.json();assert.ok(res.ok,JSON.stringify(data));return data;};
 const {shared:partner}=await request('/api/dev/map/sync?city=partner');
 assert.equal(partner.revision,report.localRevision,'Partner draft changed during merge. Reconcile before saving.');
 const {shared:current}=await request('/api/dev/map/sync?city=merged');
 fs.writeFileSync(root+'/merged-sync-before.json',JSON.stringify(current,null,2)+'\n');
 const headers={'Content-Type':'application/json'};
 await request('/api/dev/map/sync?city=merged',{method:'PUT',headers,body:JSON.stringify({baseRevision:current?.revision??null,document})});
 await request('/api/dev/map?city=merged',{method:'PUT',headers,body:JSON.stringify(document)});
 fs.writeFileSync('public/maps/merged-editor.default.json',JSON.stringify(document,null,2)+'\n');
 fs.writeFileSync('public/maps/merged-source.json',JSON.stringify({...report,checkpoint:root},null,2)+'\n');
 console.log(JSON.stringify({saved:true,cityId:document.cityId,objects:document.objects.length,roads:document.roads.length}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
