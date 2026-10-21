"use client";
import dynamic from 'next/dynamic';
const DakarCity=dynamic(()=>import('@/components/dakar-city'),{ssr:false});
export default function DakarCityPreview(){return <main className="relative h-[100dvh] overflow-hidden bg-[#a9b5ae] text-white"><DakarCity/></main>;}
