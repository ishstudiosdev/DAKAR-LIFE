import { NextRequest, NextResponse } from 'next/server';
import { localMapRequestAllowed } from '@/lib/dakar-editor-local';
import { readFurnitureRoom, saveFurnitureRoom } from '@/lib/furniture-room-store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const denied=()=>NextResponse.json({error:'Save room is available on the local authoring server only.'},{status:403});
export async function GET(request:NextRequest){
  if(!localMapRequestAllowed(request))return denied();
  try{return NextResponse.json({document:await readFurnitureRoom()},{headers:{'Cache-Control':'no-store'}});}
  catch{return NextResponse.json({error:'The project room could not be loaded. Your browser draft is preserved.'},{status:500});}
}
export async function PUT(request:NextRequest){
  if(!localMapRequestAllowed(request))return denied();
  try{const text=await request.text();if(text.length>300000)return NextResponse.json({error:'Room file is too large.'},{status:413});
    const document=await saveFurnitureRoom(JSON.parse(text));return NextResponse.json({ok:true,document});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'The room could not be saved. Try again.'},{status:400});}
}
