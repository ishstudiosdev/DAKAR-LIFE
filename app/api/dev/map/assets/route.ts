import { NextRequest,NextResponse } from 'next/server';
import { mkdir,writeFile,readdir,readFile,stat } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { localMapRequestAllowed } from '@/lib/dakar-editor-local';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const MAX_BYTES=32*1024*1024;
const directory=()=>path.join(process.cwd(),'public','models','imports');
export async function GET(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Asset import is available only in the local developer editor.'},{status:403});
 try{
  let files:string[];try{files=await readdir(directory());}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return NextResponse.json({assets:[]});throw error;}
  const assets=await Promise.all(files.filter(f=>/^[a-zA-Z0-9_-]+\.glb$/.test(f)).map(async filename=>{
   const info=await stat(path.join(directory(),filename));let name=filename.replace(/^[0-9a-f-]{36}-/i,'').replace(/\.glb$/i,'').replace(/-/g,' ');
   try{const data=JSON.parse(await readFile(path.join(directory(),filename+'.json'),'utf8'));if(typeof data.name==='string')name=data.name.slice(0,120);}catch{/* Earlier GLB imports have no sidecar; derive their label from the filename. */}
   return {url:'/models/imports/'+filename,name,size:info.size,createdAt:info.birthtime.toISOString()};
  }));
  return NextResponse.json({assets:assets.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))});
 }catch{return NextResponse.json({error:'Could not read the imported asset library.'},{status:500});}
}
export async function POST(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Asset import is available only in the local developer editor.'},{status:403});
 try{
  if(Number(request.headers.get('content-length'))>MAX_BYTES+65536)return NextResponse.json({error:'Choose a GLB smaller than 32 MB.'},{status:413});
  const form=await request.formData(),file=form.get('file');
  if(!file||typeof file==='string'||!file.name.toLowerCase().endsWith('.glb')||file.size<20||file.size>MAX_BYTES)throw Error('Choose a self-contained .glb model smaller than 32 MB.');
  const bytes=Buffer.from(await file.arrayBuffer());
  if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.readUInt32LE(16)!==0x4e4f534a)throw Error('This file is not a valid glTF 2 GLB.');
  const jsonLength=bytes.readUInt32LE(12);if(jsonLength>bytes.length-20)throw Error('The model has an invalid JSON chunk.');
  const gltf=JSON.parse(bytes.subarray(20,20+jsonLength).toString('utf8'));
  if(!gltf.asset?.version?.startsWith('2')||!Array.isArray(gltf.meshes)||!gltf.meshes.length)throw Error('The GLB must contain a 3D mesh.');
  for(const image of [...(gltf.images??[]),...(gltf.buffers??[])])if(image.uri&&!String(image.uri).startsWith('data:'))throw Error('Embed the model textures and buffers in the GLB before importing.');
  if((gltf.extensionsRequired??[]).some((name:string)=>['KHR_draco_mesh_compression','KHR_texture_basisu','EXT_meshopt_compression'].includes(name)))throw Error('Export an uncompressed GLB for this editor; this model needs a decoder.');
  const name=file.name.replace(/\.glb$/i,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,60)||'asset';
  const filename=randomUUID()+'-'+name+'.glb',label=file.name.replace(/\.glb$/i,'').slice(0,120),createdAt=new Date().toISOString();await mkdir(directory(),{recursive:true});await writeFile(path.join(directory(),filename),bytes,{flag:'wx'});
  await writeFile(path.join(directory(),filename+'.json'),JSON.stringify({name:label,createdAt}),{flag:'wx'});
  return NextResponse.json({url:'/models/imports/'+filename,sourceId:'prop:imported',name:label,size:bytes.length,createdAt});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not import the asset.'},{status:400});}
}
