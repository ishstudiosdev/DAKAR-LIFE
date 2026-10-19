"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { isWorld3DReturn, worldReturnHref } from "@/lib/world-return";

const Hub = dynamic(() => import("@/components/isometric/luxury-hub").then((module) => module.LuxuryHub), { ssr: false });

export default function Leaderboard() {
  const router = useRouter();
  const [from3D, setFrom3D] = useState(false);
  useEffect(() => setFrom3D(isWorld3DReturn(window.location.search)), []);
  return <main className="relative h-dvh"><Hub initialView="board" onClose={() => router.push(worldReturnHref("/game", from3D))} onChallenge={(id) => router.push(worldReturnHref(`/game?challenge=${encodeURIComponent(id)}`, from3D))} /></main>;
}
