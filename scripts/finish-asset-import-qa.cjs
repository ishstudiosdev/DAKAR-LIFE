const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const log=await fs.readFile('output/playwright/asset-import-final.log','utf8');const match=log.match(/### Result\s*(\{[^\r\n]+\})/);if(!match)throw Error('No successful browser report.');const report=JSON.parse(match[1]);if(!report.passed||report.runtimeErrors.length)throw Error('Browser checks did not pass.');await fs.mkdir('artifacts/map-asset-import',{recursive:true});await fs.writeFile('artifacts/map-asset-import/browser-report.json',JSON.stringify(report,null,2)+'\n');
 const directory=path.resolve('public/models/imports');for(const url of report.cleanupUrls){if(!/^\/models\/imports\/[0-9a-f-]{36}-qa-textured\.glb$/.test(url))throw Error('Unexpected cleanup URL.');const target=path.resolve(directory,path.basename(url));if(path.dirname(target)!==directory)throw Error('Cleanup target escaped the imports directory.');for(const file of [target,target+'.json'])try{await fs.unlink(file);}catch(e){if(e.code!=='ENOENT')throw e;}}
 console.log('Saved browser evidence and removed only the two generated QA imports.');
})().catch(e=>{console.error(e);process.exitCode=1;});
