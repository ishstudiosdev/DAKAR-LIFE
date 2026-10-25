import { readFile, writeFile, mkdir, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { parseFurnitureDocument } from './furniture-codex';

const filename=(root:string)=>path.join(root,'public','maps','furniture-room.json');
export async function readFurnitureRoom(root=process.cwd()){
  try{return parseFurnitureDocument(JSON.parse(await readFile(filename(root),'utf8')));}
  catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error;}
}
export async function saveFurnitureRoom(raw:unknown,root=process.cwd()){
  const document=parseFurnitureDocument(raw),target=filename(root),temp=target+'.'+randomUUID()+'.tmp';
  await mkdir(path.dirname(target),{recursive:true});
  try{await writeFile(temp,JSON.stringify(document,null,2)+'\n','utf8');await rename(temp,target);}
  finally{await unlink(temp).catch(()=>{});}
  return document;
}
