"use client";
import dynamic from 'next/dynamic';
const FurnitureStudio=dynamic(()=>import('@/components/furniture-studio'),{ssr:false});
export default function FurniturePage(){return <FurnitureStudio/>;}
