import { createHmac, timingSafeEqual } from 'node:crypto';
import { CREDIT_PACKS } from './luxury';
export function verifyWaveSignature(raw: string, header: string | null, secret: string, now = Date.now()) {
    if (!header)
        return false;
    const pieces = header.split(',').map(p => p.trim()), time = pieces.find(p => p.startsWith('t='))?.slice(2);
    if (!time || !/^\d+$/.test(time) || Math.abs(now / 1000 - Number(time)) > 300)
        return false;
    const expected = createHmac('sha256', secret).update(time + raw).digest();
    return pieces.filter(p => p.startsWith('v1=')).some(p => { const hex = p.slice(3); return /^[0-9a-f]{64}$/i.test(hex) && timingSafeEqual(expected, Buffer.from(hex, 'hex')); });
}
export function completedWavePack(event: {
    type?: string;
    data?: {
        id?: string;
        client_reference?: string;
        amount?: string;
        currency?: string;
        payment_status?: string;
    };
}) {
    if (event.type !== 'checkout.session.completed')
        return null;
    const data = event.data, parts = data?.client_reference?.split(':') ?? [], [owner, packId, nonce] = parts, pack = CREDIT_PACKS.find(p => p.id === packId);
    if (!data?.id || !/^cos-[\w-]+$/.test(data.id) || parts.length !== 3 || !pack || !owner || !/^[0-9a-f-]{36}$/i.test(owner) || !nonce || !/^[0-9a-f-]{36}$/i.test(nonce) || data.currency !== 'XOF' || Number(data.amount) !== pack.fcfa || data.payment_status !== 'succeeded')
        throw Error('Paiement incohérent.');
    return { owner, packId: pack.id, receipt: data.id };
}
