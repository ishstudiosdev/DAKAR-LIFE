import {readFile} from 'node:fs/promises';
import path from 'node:path';
export async function GET(request:Request){
 const url=new URL(request.url);if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return new Response('Local preview only',{status:403});
 const npc=url.searchParams.get('npc'),clip=url.searchParams.get('clip');
 if(!/^[a-z][a-z0-9-]{0,39}$/.test(npc??'')||!['idle','shopIdle','yawn'].includes(clip??''))return new Response('Unknown clip',{status:404});
 try{return new Response(await readFile(path.join(process.cwd(),'.local-data/meshy-npc',`${npc}-${clip}.json`)),{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}catch{return new Response('Clip unavailable',{status:404});}
}
