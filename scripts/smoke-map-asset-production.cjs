const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const base='http://127.0.0.1:3100';let ready=false;
 for(let n=0;n<40;n++){try{if((await fetch(base+'/api/dev/map/assets')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}assert.ok(ready,'local production asset endpoint is ready');
 const bytes=await fs.readFile('output/asset-import/qa-prop.glb'),form=new FormData();form.append('file',new File([bytes],'qa-production-'+Date.now()+'.glb',{type:'model/gltf-binary'}));
 let url;
 try{
  const response=await fetch(base+'/api/dev/map/assets',{method:'POST',body:form}),asset=await response.json();assert.equal(response.status,200,JSON.stringify(asset));url=asset.url;
  assert.match(url,/^\/models\/imports\/[0-9a-f-]{36}-qa-production-\d+\.glb$/);
  const model=await fetch(base+url);assert.equal(model.status,200,'a file created after server startup is immediately readable');assert.match(model.headers.get('content-type'),/model\/gltf-binary/);assert.deepEqual(Buffer.from(await model.arrayBuffer()),bytes,'model bytes survive upload and serving');
  const catalog=await(await fetch(base+'/api/dev/map/assets')).json();assert.ok(catalog.assets.some(a=>a.url===url));
  const editor=await fetch(base+'/dev/map');assert.equal(editor.status,200);
  await fs.writeFile('artifacts/map-asset-import/production-report.json',JSON.stringify({passed:true,base,checks:['compiled editor route','upload after server startup','new model serves immediately','correct MIME and complete GLB bytes','persistent library inventory'],testedUrl:url},null,2)+'\n');
  console.log('Production asset import passes: new upload, immediate model retrieval, GLB byte fidelity, library inventory and editor route.');
 }finally{if(url&&/^\/models\/imports\/[0-9a-f-]{36}-qa-production-\d+\.glb$/.test(url)){const directory=path.resolve('public/models/imports'),target=path.resolve(directory,path.basename(url));assert.equal(path.dirname(target),directory);for(const file of [target,target+'.json'])try{await fs.unlink(file);}catch(e){if(e.code!=='ENOENT')throw e;}}}
})().catch(e=>{console.error(e);process.exitCode=1;});
