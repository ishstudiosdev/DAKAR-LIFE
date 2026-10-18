import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { progressionIdentity, requireSameOrigin } from '@/lib/progression-auth';
import { CREDIT_PACKS } from '@/lib/luxury';
export async function POST(request: NextRequest) {
    try {
        requireSameOrigin(request);
        const key = process.env.WAVE_API_KEY;
        if (!key)
            return NextResponse.json({ error: 'Les recharges réelles ne sont pas encore ouvertes. Tous les objets restent accessibles en jouant.' }, { status: 503 });
        const identity = await progressionIdentity(request, false);
        if (!identity.live)
            throw Error('Connecte-toi à ton compte en ligne pour effectuer un paiement réel.');
        const body = await request.json(), pack = CREDIT_PACKS.find(p => p.id === body.packId);
        if (!pack)
            throw Error('Recharge inconnue.');
        const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
        const response = await fetch('https://api.wave.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: String(pack.fcfa), currency: 'XOF', client_reference: `${identity.owner}:${pack.id}:${randomUUID()}`, success_url: origin + '/topup?status=pending', error_url: origin + '/topup?status=cancelled' }), signal: AbortSignal.timeout(15000) }), data = await response.json();
        if (!response.ok || typeof data.wave_launch_url !== 'string')
            return NextResponse.json({ error: 'Wave est momentanément indisponible.' }, { status: 502 });
        const launch = new URL(data.wave_launch_url);
        if (launch.protocol !== 'https:' || !['wave.com', 'pay.wave.com'].some(host => launch.hostname === host || launch.hostname.endsWith('.' + host)))
            throw Error('Lien de paiement invalide.');
        return NextResponse.json({ launchUrl: launch.href });
    }
    catch (e) {
        return NextResponse.json({ error: e instanceof Error ? e.message : 'Paiement indisponible.' }, { status: 400 });
    }
}
