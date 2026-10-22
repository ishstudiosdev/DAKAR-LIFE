import { NextRequest } from 'next/server';
/** Only the local authoring server can start Codex jobs or write project scenes. */
export function localMapRequestAllowed(request:NextRequest){
 if(!['localhost','127.0.0.1','[::1]'].includes(request.nextUrl.hostname))return false;
 if(process.env.NODE_ENV!=='development'&&process.env.DAKARLIFE_LOCAL_DEMO!=='1')return false;
 const origin=request.headers.get('origin');
 return !origin||origin===`${request.nextUrl.protocol}//${request.headers.get('host')}`;
}
