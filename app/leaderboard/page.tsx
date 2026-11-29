"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { isWorld3DReturn, worldReturnHref } from "@/lib/world-return";

const Hub = dynamic(() => import("@/components/isometric/luxury-hub").then((module) => module.LuxuryHub), { ssr: false });

export default function Leaderboard() {
  const router = useRouter();
  const [from3D, setFrom3D] = useState(false);
  const [itemId, setItemId] = useState('');
  const [view, setView] = useState<'board' | 'collection' | null>(null);
  useEffect(() => {
    setFrom3D(isWorld3DReturn(window.location.search));
    const params = new URLSearchParams(window.location.search);
    setItemId(params.get('item') ?? '');
    setView(params.get('view') === 'collection' ? 'collection' : 'board');
  }, []);
  if (!view) return null;
  return <main className="relative h-dvh"><Hub initialView={view} initialItemId={itemId} onClose={() => router.push(worldReturnHref("/game", from3D))} /></main>;
}
