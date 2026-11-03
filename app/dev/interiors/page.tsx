"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { BUSINESS_IDENTITIES } from "@/lib/business-identity";
const Venue = dynamic(() => import("@/components/world-3d-venue").then(m => m.World3DVenue), { ssr: false });
export default function InteriorPreview() {
  const [id,setId]=useState("la-pointe");
  return <main className="relative h-[100dvh] overflow-hidden"><Venue vertexMarieme key={id} placeId={id} onLeave={()=>{}} onGoHome={()=>{}} onQuestEvent={()=>{}}/><label className="absolute left-4 bottom-4 z-[100] bg-white p-2 text-black">Preview venue <select aria-label="Preview venue" value={id} onChange={e=>setId(e.target.value)}>{Object.keys(BUSINESS_IDENTITIES).map(key=><option key={key} value={key}>{key}</option>)}</select></label></main>;
}
