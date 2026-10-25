import { NextRequest,NextResponse } from 'next/server';
import { localMapRequestAllowed } from '@/lib/dakar-editor-local';
import { codexFurnitureStatus,codexFurnitureJob,startCodexFurnitureJob,cancelCodexFurnitureJob } from '@/lib/furniture-codex-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const denied=()=>NextResponse.json({error:'Codex furniture editing is available on the local authoring server only.'},{status:403});
export async function GET(request:NextRequest){
  if(!localMapRequestAllowed(request))return denied();
  const id=request.nextUrl.searchParams.get('id');
  if(!id)return NextResponse.json(await codexFurnitureStatus(),{headers:{'Cache-Control':'no-store'}});
  const job=codexFurnitureJob(id);return NextResponse.json(job??{error:'This request expired. Ask Codex again.'},{status:job?200:404,headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:NextRequest){
  if(!localMapRequestAllowed(request))return denied();
  try{const text=await request.text();if(text.length>300000)return NextResponse.json({error:'Furniture request is too large.'},{status:413});return NextResponse.json(await startCodexFurnitureJob(JSON.parse(text)),{status:202});}
  catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not start Codex.'},{status:400});}
}
export async function DELETE(request:NextRequest){
  if(!localMapRequestAllowed(request))return denied();
  const id=request.nextUrl.searchParams.get('id');const job=id?cancelCodexFurnitureJob(id):null;
  return NextResponse.json(job??{error:'Request not found.'},{status:job?200:404});
}
