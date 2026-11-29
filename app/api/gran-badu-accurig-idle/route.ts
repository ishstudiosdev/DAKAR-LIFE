import {readFile} from 'node:fs/promises';
import path from 'node:path';
export async function GET(request: Request) {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(request.url).hostname)) return new Response('Local preview only', {status: 403});
  try {return new Response(await readFile(path.join(process.cwd(), '.local-data/meshy-npc/gran-badu-accurig-lookaround.json')), {headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});} catch {return new Response('Animation unavailable', {status: 404});}
}
