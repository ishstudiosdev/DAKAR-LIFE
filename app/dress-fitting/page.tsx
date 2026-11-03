'use client';
import dynamic from 'next/dynamic';
const DressStudy=dynamic(()=>import('@/components/dress-fitting-preview'),{ssr:false});
export default function Page(){return <DressStudy/>;}
