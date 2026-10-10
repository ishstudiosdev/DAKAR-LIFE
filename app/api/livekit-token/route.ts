import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.NEXT_PUBLIC_LIVEKIT_URL;
  if (!apiKey || !apiSecret || !url) {
    return NextResponse.json(
      { error: "Voice chat is not configured on this server." },
      { status: 503 },
    );
  }
  const room = req.nextUrl.searchParams.get("room");
  const identity = req.nextUrl.searchParams.get("identity");
  if (!room || !identity) {
    return NextResponse.json(
      { error: "Missing room or identity." },
      { status: 400 },
    );
  }
  const roomName = `dakarlife-${room}`;
  const at = new AccessToken(apiKey, apiSecret, {
    identity,
    name: identity,
    ttl: "1h",
  });
  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
  });
  const token = await at.toJwt();
  return NextResponse.json({ token, url, room: roomName });
}
