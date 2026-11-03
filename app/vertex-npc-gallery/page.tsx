'use client';
import dynamic from 'next/dynamic';
const Gallery=dynamic(()=>import('@/components/vertex-npc-gallery'),{ssr:false});
export default function Page(){return <Gallery/>;}
