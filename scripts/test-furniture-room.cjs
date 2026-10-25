const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const load=require('./load-ts.cjs');const {readFurnitureRoom,saveFurnitureRoom}=load('lib/furniture-room-store.ts');
(async()=>{
  const parent=path.resolve(os.tmpdir()),root=await fs.mkdtemp(path.join(parent,'dakar-furniture-save-test-'));
  try{
    assert.equal(await readFurnitureRoom(root),null);
    const document={version:1,objects:[{id:'chair',sourceId:'furniture:courtyard-armchair',position:[1,0,-1],rotation:[0,.5,0],scale:[1,1,1],color:'#779080'}]};
    assert.deepEqual(await saveFurnitureRoom(document,root),document);assert.deepEqual(await readFurnitureRoom(root),document);
    const second=JSON.parse(JSON.stringify(document));second.objects[0].position[0]=2;
    await saveFurnitureRoom(second,root);assert.equal((await readFurnitureRoom(root)).objects[0].position[0],2);
    await assert.rejects(()=>saveFurnitureRoom({...document,objects:[{...document.objects[0],sourceId:'prop:bench'}]},root));
    assert.deepEqual(await readFurnitureRoom(root),second,'Rejected input does not overwrite the saved room');
    assert.deepEqual(await fs.readdir(path.join(root,'public','maps')),['furniture-room.json'],'No temporary files remain');
    await saveFurnitureRoom({version:1,objects:[]},root);assert.deepEqual(await readFurnitureRoom(root),{version:1,objects:[]});
    console.log('Furniture project saves: load, atomic replace, exact transforms and finishes, invalid-save preservation, empty rooms and temporary-file cleanup pass.');
  }finally{if(path.dirname(root)!==parent||!path.basename(root).startsWith('dakar-furniture-save-test-'))throw Error('Unexpected test directory');await fs.rm(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
