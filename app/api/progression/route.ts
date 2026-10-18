import { NextRequest, NextResponse } from 'next/server';
import { progressionIdentity, progressionResponse, requireSameOrigin } from '@/lib/progression-auth';
import { executeProgression, progressionBoard } from '@/lib/progression-store';
import type { ProgressionCommand } from '@/lib/progression';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
    try {
        const identity = await progressionIdentity(request), params = request.nextUrl.searchParams;
        if (params.has('board')) {
            const rows = await progressionBoard(identity.live, params.get('challenge') || undefined, Number(params.get('difficulty')) || undefined);
            return progressionResponse(identity, { rows: rows.map(({ owner, ...row }) => ({ ...row, mine: owner === identity.owner })), scope: identity.live ? 'online' : 'local' });
        }
        const account = await executeProgression(identity.owner, identity.live, { action: 'profile' });
        return progressionResponse(identity, { account, scope: identity.live ? 'online' : 'local' });
    }
    catch (e) {
        return NextResponse.json({ error: e instanceof Error ? e.message : 'Progression indisponible.' }, { status: 503 });
    }
}
export async function POST(request: NextRequest) {
    try {
        requireSameOrigin(request);
        if (Number(request.headers.get('content-length') ?? 0) > 16000)
            throw Error('Requête trop volumineuse.');
        const raw = await request.text();
        if (raw.length > 16000)
            throw Error('Requête trop volumineuse.');
        const identity = await progressionIdentity(request, false), command: ProgressionCommand = JSON.parse(raw);
        if (!command || typeof command.action !== 'string')
            throw Error('Action invalide.');
        const account = await executeProgression(identity.owner, identity.live, command);
        return progressionResponse(identity, { account, scope: identity.live ? 'online' : 'local' });
    }
    catch (e) {
        return NextResponse.json({ error: e instanceof Error ? e.message : 'Action impossible.' }, { status: 400 });
    }
}
