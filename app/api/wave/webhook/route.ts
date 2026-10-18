import { NextRequest, NextResponse } from 'next/server';
import { verifyWaveSignature, completedWavePack } from '@/lib/wave-payments';
import { creditProgression } from '@/lib/progression-store';
export async function POST(request: NextRequest) {
    const secret = process.env.WAVE_WEBHOOK_SECRET;
    if (!secret)
        return NextResponse.json({ error: 'Webhook non configuré.' }, { status: 503 });
    const raw = await request.text();
    if (raw.length > 32000 || !verifyWaveSignature(raw, request.headers.get('wave-signature'), secret))
        return NextResponse.json({ error: 'Signature invalide.' }, { status: 401 });
    let payment;
    try {
        payment = completedWavePack(JSON.parse(raw));
    }
    catch {
        return NextResponse.json({ error: 'Événement invalide.' }, { status: 400 });
    }
    if (!payment)
        return NextResponse.json({ ok: true });
    try {
        await creditProgression(payment.owner, payment.packId, payment.receipt);
        return NextResponse.json({ ok: true });
    }
    catch {
        return NextResponse.json({ error: 'Crédit en attente. Réessaie la notification.' }, { status: 503 });
    }
}
