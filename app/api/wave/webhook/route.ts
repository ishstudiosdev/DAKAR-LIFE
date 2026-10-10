import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// Wave webhook — https://docs.wave.com/business/api-checkout#webhooks
// Verifies the Wave-Signature header (HMAC-SHA256 over the raw body using
// WAVE_WEBHOOK_SECRET) before crediting VCFA, so a forged request can never
// top someone up. Never trust unverified webhook bodies.
function isValidSignature(rawBody: string, signatureHeader: string | null, secret: string) {
  if (!signatureHeader) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const given = signatureHeader.replace(/^sha256=/, "");
  if (expected.length !== given.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}

export async function POST(req: NextRequest) {
  const secret = process.env.WAVE_WEBHOOK_SECRET;
  if (!secret)
    return NextResponse.json({ error: "Webhook non configuré." }, { status: 503 });

  const rawBody = await req.text();
  const signature = req.headers.get("wave-signature");
  if (!isValidSignature(rawBody, signature, secret))
    return NextResponse.json({ error: "Signature invalide." }, { status: 401 });

  const event = JSON.parse(rawBody);
  if (event.type !== "checkout.session.completed")
    return NextResponse.json({ ok: true });

  const reference = event.data?.client_reference as string | undefined;
  if (!reference || !reference.includes(":"))
    return NextResponse.json({ error: "Référence manquante." }, { status: 400 });
  const [playerId, vcfaStr] = reference.split(":");
  const vcfa = Number(vcfaStr);

  const admin = getSupabaseAdmin();
  if (!admin)
    return NextResponse.json({ error: "Supabase non configuré." }, { status: 503 });

  const { data: player } = await admin
    .from("players")
    .select("cfa_balance")
    .eq("id", playerId)
    .maybeSingle();
  if (!player) return NextResponse.json({ error: "Joueur introuvable." }, { status: 404 });

  await admin
    .from("players")
    .update({ cfa_balance: player.cfa_balance + vcfa })
    .eq("id", playerId);

  await admin.from("transactions").insert({
    player_id: playerId,
    amount: vcfa,
    type: "topup",
    description: `Recharge Wave · session ${event.data?.id ?? ""}`,
  });

  return NextResponse.json({ ok: true });
}
