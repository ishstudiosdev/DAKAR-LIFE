import {NextRequest,NextResponse} from 'next/server';
import {localMapRequestAllowed} from '@/lib/dakar-editor-local';
import {localCodexCommand} from '@/lib/dakar-editor-codex-server';
import {linkedCodexConversation} from '@/lib/dakar-codex-conversation';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(!localMapRequestAllowed(request))return NextResponse.json({error:'Local editor only.'},{status:403});
 try{const command=localCodexCommand();if(!command)throw Error('Codex CLI unavailable.');return NextResponse.json(await linkedCodexConversation(command),{headers:{'Cache-Control':'no-store'}});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Linked conversation unavailable.'},{status:503});}
}
