import { NextRequest,NextResponse } from 'next/server';
import { localMapRequestAllowed } from '@/lib/dakar-editor-local';
import { codexMapStatus,codexMapJob,startCodexMapJob,cancelCodexMapJob } from '@/lib/dakar-editor-codex-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const denied=()=>NextResponse.json({error:'Codex map editing is available only on the local development server.'},{status:403});
export async function GET(request:NextRequest){
 if(!localMapRequestAllowed(request))return denied();
 const id=request.nextUrl.searchParams.get('id');if(!id)return NextResponse.json(await codexMapStatus(),{headers:{'Cache-Control':'no-store'}});
 const job=codexMapJob(id);return NextResponse.json(job??{error:'This request has expired. Ask Codex again.'},{status:job?200:404,headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:NextRequest){
 if(!localMapRequestAllowed(request))return denied();
 try{const text=await request.text();if(text.length>4000000)return NextResponse.json({error:'Map request is too large.'},{status:413});return NextResponse.json(await startCodexMapJob(JSON.parse(text)),{status:202});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not start Codex.'},{status:400});}
}
export async function DELETE(request:NextRequest){
 if(!localMapRequestAllowed(request))return denied();
 const id=request.nextUrl.searchParams.get('id');const job=id?cancelCodexMapJob(id):null;return NextResponse.json(job??{error:'Request not found.'},{status:job?200:404});
}
