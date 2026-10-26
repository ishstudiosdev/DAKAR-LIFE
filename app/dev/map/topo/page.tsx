"use client";
import dynamic from "next/dynamic";
const DakarMapEditor = dynamic(() => import("@/components/dakar-map-editor"), { ssr: false });
export default function TopographicMapEditorPage() { return <DakarMapEditor city="topoexport" />; }
