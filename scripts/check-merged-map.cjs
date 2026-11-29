const assert=require('node:assert/strict');
(async()=>{
 const base='http://127.0.0.1:3000',results=[];
 for(const route of ['/dev/map','/dev/map/partner','/dev/map/dakar2','/game/dakar','/game/partner','/game/dakar2']){
  const r=await fetch(base+route,{redirect:'manual',signal:AbortSignal.timeout(120000)});
  const expected=route.startsWith('/dev/')?'/dev/map/merged':'/game/merged';
  assert.equal(r.status,307,route);assert.equal(r.headers.get('location'),expected,route);results.push({route,status:r.status,to:expected});await r.body?.cancel();
 }
 for(const route of ['/dev/map/merged','/game/merged']){const r=await fetch(base+route,{signal:AbortSignal.timeout(120000)});assert.equal(r.status,200,route);await r.text();results.push({route,status:200});}
 const saved=await(await fetch(base+'/api/dev/map?city=merged')).json(),sync=await(await fetch(base+'/api/dev/map/sync?city=merged')).json();
 assert.equal(saved.document.cityId,'merged');assert.deepEqual(saved.document,sync.shared.document);
 console.log(JSON.stringify({passed:true,objects:saved.document.objects.length,routes:results}));
})().catch(e=>{console.error(e);process.exitCode=1;});
