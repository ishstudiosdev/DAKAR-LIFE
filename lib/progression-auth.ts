import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getSupabaseAdmin } from './supabase-admin';
export async function progressionIdentity(request: NextRequest, allowCreate = true) {
    const live = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
    if (live) {
        const token = request.headers.get('authorization')?.replace(/^Bearer /, '');
        const admin = getSupabaseAdmin();
        if (!token || !admin)
            throw Error('Connecte-toi pour enregistrer ta progression.');
        const { data, error } = await admin.auth.getUser(token);
        if (error || !data.user)
            throw Error('Session expirée. Reconnecte-toi.');
        return { owner: data.user.id, live: true, created: false };
    }
    if (process.env.NODE_ENV === 'production' && process.env.DAKARLIFE_LOCAL_DEMO !== '1')
        throw Error('Active le mode démo local ou configure la progression en ligne.');
    const cookie = request.cookies.get('dakarlife-progression')?.value, valid = cookie && /^[0-9a-f-]{36}$/i.test(cookie);
    if (!valid && !allowCreate)
        throw Error('Rouvre le jeu pour initialiser ta progression.');
    return { owner: valid ? cookie! : randomUUID(), live: false, created: !valid };
}
export function progressionResponse(identity: Awaited<ReturnType<typeof progressionIdentity>>, data: unknown) { const response = NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } }); if (identity.created)
    response.cookies.set('dakarlife-progression', identity.owner, { httpOnly: true, sameSite: 'strict', secure: identity.live, path: '/', maxAge: 31536000 }); return response; }
export function requireSameOrigin(request: NextRequest) { if (request.headers.get('origin') !== request.nextUrl.origin)
    throw Error('Origine de la requête invalide.'); }
