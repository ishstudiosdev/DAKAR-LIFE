import { NextRequest, NextResponse } from "next/server";

// Wave Checkout API — https://docs.wave.com/business/api-checkout
// Creates a hosted checkout session and returns the launch URL to redirect
// the player to. Requires a real Wave merchant account; falls back to a
// clear "not configured" response in demo mode so the client can simulate
// the top-up locally instead.
const PACKS: Record<string, number> = {
  "1000": 100000,
  "2000": 250000,
  "5000": 700000,
};

export async function POST(req: NextRequest) {
  const apiKey = process.env.WAVE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Wave n'est pas configuré sur ce serveur.", demo: true },
      { status: 503 },
    );
  }
  const { amountFcfa, playerId } = (await req.json()) as {
    amountFcfa?: number;
    playerId?: string;
  };
  const vcfa = amountFcfa ? PACKS[String(amountFcfa)] : undefined;
  if (!amountFcfa || !vcfa || !playerId) {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  try {
    const res = await fetch("https://api.wave.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: String(amountFcfa),
        currency: "XOF",
        error_url: `${appUrl}/topup?status=error`,
        success_url: `${appUrl}/topup?status=success`,
        client_reference: `${playerId}:${vcfa}`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.message || "Le paiement Wave a échoué." },
        { status: 502 },
      );
    }
    return NextResponse.json({ launchUrl: data.wave_launch_url, sessionId: data.id });
  } catch {
    return NextResponse.json(
      { error: "Impossible de joindre Wave." },
      { status: 502 },
    );
  }
}
