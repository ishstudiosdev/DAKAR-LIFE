import { NextRequest,NextResponse } from 'next/server';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { localMapRequestAllowed } from '@/lib/dakar-editor-local';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const MAX_BYTES=8*1024*1024;
const MAX_SIDE=8192;
const directory=()=>path.join(process.cwd(),'public','textures','imports');

export async function POST(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Texture import is available only in the local developer editor.'},{status:403});
 try{
  if(Number(request.headers.get('content-length'))>MAX_BYTES+65536)return NextResponse.json({error:'Choose a PNG smaller than 8 MB.'},{status:413});
  const form=await request.formData(),file=form.get('file');
  if(!file||typeof file==='string'||!file.name.toLowerCase().endsWith('.png')||file.type!=='image/png'||file.size<24||file.size>MAX_BYTES)throw Error('Choose a PNG texture smaller than 8 MB.');
  const bytes=Buffer.from(await file.arrayBuffer());
  if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.subarray(12,16).toString('ascii')!=='IHDR')throw Error('This file is not a valid PNG image.');
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
  if(!width||!height||width>MAX_SIDE||height>MAX_SIDE||width*height>32_000_000)throw Error('PNG textures may be at most 8192 pixels on a side and 32 megapixels.');
  const name=file.name.replace(/\.png$/i,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,60)||'texture';
  const filename=randomUUID()+'-'+name+'.png';
  await mkdir(directory(),{recursive:true});await writeFile(path.join(directory(),filename),bytes,{flag:'wx'});
  return NextResponse.json({url:'/textures/imports/'+filename,name:file.name.replace(/\.png$/i,'').slice(0,120),size:bytes.length,width,height,createdAt:new Date().toISOString()});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not import the texture.'},{status:400});}
}
