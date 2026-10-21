"use client";

import dynamic from "next/dynamic";

const CityStudy = dynamic(() => import("@/components/city-study"), {
  ssr: false,
  loading: () => <main className="grid h-[100dvh] place-items-center bg-[#344c48] text-[#efe0c1]">Opening Rue de la Teranga…</main>,
});

export default function CityStudyPage() { return <CityStudy />; }
