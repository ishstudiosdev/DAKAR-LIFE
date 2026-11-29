import {readFile} from 'node:fs/promises';
import path from 'node:path';

export async function GET(request: Request) {
  if (!['localhost','127.0.0.1','[::1]'].includes(new URL(request.url).hostname)) return new Response('Local preview only', {status: 403});
  try {
    const file = new URL(request.url).searchParams.get('rigged') === '1' ? 'mamadou-rigged.glb' : 'mamadou-textured.glb';
    const bytes = await readFile(path.join(process.cwd(), '.local-data/meshy-npc', file));
    return new Response(bytes, {headers: {'Content-Type': 'model/gltf-binary', 'Cache-Control': 'no-store'}});
  } catch { return new Response('Mamadou model unavailable', {status: 404}); }
}
