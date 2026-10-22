import { NextRequest,NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const runtime='nodejs';
export const dynamic='force-dynamic';
/** Serve textures created after a production server has already started. */
export async function GET(_request:NextRequest,{params}:{params:Promise<{filename:string}>}){
 const {filename}=await params;
 if(!/^[a-zA-Z0-9_-]+\.png$/.test(filename))return new NextResponse('Texture not found',{status:404});
 try{const bytes=await readFile(path.join(process.cwd(),'public','textures','imports',filename));return new NextResponse(new Uint8Array(bytes),{headers:{'Content-Type':'image/png','Content-Length':String(bytes.length),'Cache-Control':'public, max-age=31536000, immutable'}});}
 catch(error){return new NextResponse('Texture not found',{status:(error as NodeJS.ErrnoException).code==='ENOENT'?404:500});}
}
