'use client';
import dynamic from 'next/dynamic';
const Test=dynamic(()=>import('@/components/vertex-city-test'),{ssr:false});
export default function Page(){return <Test/>;}
