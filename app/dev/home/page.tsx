"use client";
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
const Home=dynamic(()=>import('@/components/world-3d-home').then(m=>m.World3DHome),{ssr:false});
export default function HomePreview(){const router=useRouter();return <main className="relative h-[100dvh] overflow-hidden"><Home onLeave={()=>router.push('/game/dakar')} onQuestEvent={()=>{}}/></main>;}
