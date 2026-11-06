"use client";
import dynamic from 'next/dynamic';
const DakarMapEditor=dynamic(()=>import('@/components/dakar-map-editor'),{ssr:false});
export default function Dakar2MapEditorPage(){return <DakarMapEditor city="dakar2"/>;}
