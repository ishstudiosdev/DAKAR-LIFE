import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { VEHICLE_EDITIONS, resolveVehicleId } from "@/lib/vehicle-catalog";
import { limitedClothingStore } from "@/lib/limited-clothing-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const cookieName = "dakarlife-demo-garage";
const store = limitedClothingStore(join(process.cwd(), ".local-data"), VEHICLE_EDITIONS, "vehicles", resolveVehicleId);
// Explicitly fail closed for production/Supabase until stock and currency
// can be committed together in an authenticated database transaction.
const enabled = () => process.env.NODE_ENV !== "production" &&
  !(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export async function GET(request: NextRequest) {
  if (!enabled()) return NextResponse.json({available: false, reason: "Les éditions limitées ne sont pas encore ouvertes sur ce serveur."});
  try {
    const response = NextResponse.json({available: true, scope: "local-server", stock: await store.stock()}, {headers: {"Cache-Control": "no-store"}});
    if (!request.cookies.get(cookieName)?.value)
      response.cookies.set(cookieName, randomUUID(), {httpOnly: true, sameSite: "strict", path: "/", maxAge: 31536000});
    return response;
  } catch {
    return NextResponse.json({available: false, reason: "Stock indisponible. Réessaie dans un instant."}, {status: 503});
  }
}

export async function POST(request: NextRequest) {
  if (!enabled()) return NextResponse.json({ok: false, reason: "Éditions limitées indisponibles sur ce serveur."}, {status: 503});
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin)
    return NextResponse.json({ok: false, reason: "Origine invalide."}, {status: 403});
  const owner = request.cookies.get(cookieName)?.value;
  if (!owner || !/^[0-9a-f-]{36}$/i.test(owner))
    return NextResponse.json({ok: false, reason: "Rouvre la boutique pour initialiser ta garage."}, {status: 400});
  let body;
  try { body = await request.json(); }
  catch { return NextResponse.json({ok: false, reason: "Achat invalide."}, {status: 400}); }
  if (typeof body?.itemId !== "string" || typeof body?.balance !== "number")
    return NextResponse.json({ok: false, reason: "Achat invalide."}, {status: 400});
  try {
    const result = await store.buy(owner, body.itemId, body.balance);
    // Owner identifiers never leave the httpOnly session/ledger.
    return NextResponse.json(result.ok ? {ok: true, serial: result.receipt.serial, stock: result.stock} : result, {status: result.ok ? 200 : 409});
  } catch {
    return NextResponse.json({ok: false, retry: true, reason: "Vérification en cours. Réessaie sans perdre ton achat."}, {status: 503});
  }
}
