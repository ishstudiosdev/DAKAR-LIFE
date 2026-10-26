"use client";
import dynamic from "next/dynamic";
const DakarMapEditor = dynamic(() => import("@/components/dakar-map-editor"), { ssr: false });
export default function SecondTopographicMapEditorPage() { return <DakarMapEditor city="topoexport-0e170d" />; }
