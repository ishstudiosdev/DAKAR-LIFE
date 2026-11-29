import {NextRequest,NextResponse} from 'next/server';
import {progressionIdentity,progressionResponse} from '@/lib/progression-auth';
import {claimResidence} from '@/lib/housing-store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){try{const identity=await progressionIdentity(request);const state=await claimResidence(identity.owner,identity.live);return progressionResponse(identity,{...state,scope:identity.live?'online':'local'});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Housing unavailable'},{status:503});}}
