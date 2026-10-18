'use client';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
const Hub = dynamic(() => import('@/components/isometric/luxury-hub').then(m => m.LuxuryHub), { ssr: false });
export default function Leaderboard() { const router = useRouter(); return <main className="relative h-dvh"><Hub initialView="board" onClose={() => router.push('/game')} onChallenge={id => router.push('/game?challenge=' + id)}/></main>; }
