"use client";
import dynamic from 'next/dynamic';
const DakarMapEditor=dynamic(()=>import('@/components/dakar-map-editor'),{ssr:false});
export default function MergedMapEditorPage(){return <DakarMapEditor city="merged"/>;}
