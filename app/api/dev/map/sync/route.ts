import {NextRequest,NextResponse} from 'next/server';
import {localMapRequestAllowed} from '@/lib/dakar-editor-local';
import {parseCityKey} from '@/lib/dakar-city-profiles';
import {readEditorSync,writeEditorSync} from '@/lib/dakar-editor-sync';
import {recordEditorMessage} from '@/lib/dakar-editor-conversation-sync';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Local editor only.'},{status:403});
 try{return NextResponse.json({shared:await readEditorSync(parseCityKey(request.nextUrl.searchParams.get('city')))},{headers:{'Cache-Control':'no-store'}});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Sync failed.'},{status:400});}
}
export async function PUT(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Local editor only.'},{status:403});
 try{const text=await request.text();if(text.length>4500000)return NextResponse.json({error:'Shared draft is too large.'},{status:413});
 const input=JSON.parse(text);if(input.baseRevision!==null&&typeof input.baseRevision!=='string')throw Error('A draft revision is required.');
 return NextResponse.json({shared:await writeEditorSync(parseCityKey(request.nextUrl.searchParams.get('city')),input)});}
 catch(error){const message=error instanceof Error?error.message:'Sync failed.';return NextResponse.json({error:message},{status:message==='SYNC_CONFLICT'?409:400});}
}
export async function POST(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Local editor only.'},{status:403});
 try{const text=await request.text();if(text.length>18000)throw Error('Message is too large.');
 const message=JSON.parse(text),shared=await readEditorSync(parseCityKey(request.nextUrl.searchParams.get('city')));
 if(!shared)throw Error('Share the draft before recording a message.');
 await recordEditorMessage({prompt:'Editor update',document:shared.document,selectedId:shared.selectedId,history:[]},message);
 return NextResponse.json({ok:true});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not share the update.'},{status:400});}
}
