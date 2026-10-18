'use client';
import dynamic from 'next/dynamic';
import {useMemo,useState} from 'react';
import {useGame} from '../game-provider';
import {Avatar,type AvatarAppearance} from '../avatar/avatar';
import {savedLayout} from '@/lib/home-layout';
import {resolveNeighborhood} from '@/lib/isometric-world';
import type {HomeCard} from '@/lib/dakar-journey';
const Scene=dynamic(()=>import('./scene'),{ssr:false});
const noop=()=>{};
export function JourneyHomeVisit({card}:{card:HomeCard}) {
  const {player}=useGame(),[angle,setAngle]=useState(0),[caption,setCaption]=useState('Clique sur le sol pour visiter. Les meubles restent chez ton ami.');
  const layout=useMemo(()=>savedLayout(card.layout,card.layout.map(f=>f.id)),[card]);
  const host=useMemo(()=>({...player,home:card.home,homeLayout:layout,inventory:card.layout.map(f=>f.id),homeLights:{},luxury:{},journey:undefined}),[player,card,layout]);
  return <><div className="flex items-center gap-3 py-2"><Avatar appearance={{skinTone:card.skinTone,outfit:card.outfit,outfitColor:card.outfitColor} as AvatarAppearance} size={35}/><span className="text-sm">Le style de {card.name}</span></div><div className="relative mt-4 h-[430px] overflow-hidden rounded-xl bg-[#ead8b8]">
    <Scene secondary homeOwner={card.name} player={host} layout={layout} angle={angle} zoom={.65} inside shop={false} shopKind="furniture" homeHood={resolveNeighborhood(card.neighborhood,'')} editing={false} candidate={null} placementIssue={null} onFloorPick={noop} ride={null} onRideStage={noop} outsideSpawn={{x:5,y:6}} shopSelection={null} onShopArrive={noop} focus={0} destination={null} disabled={false} peers={[]} onArrive={noop} onSelectPlace={noop} onPosition={noop} onHomePick={o=>setCaption(`Chez ${card.name} · ${o.name}`)} onHomeArrive={noop} onDecorPick={f=>setCaption(`Un meuble de ${card.name} : ${f.id.replace('iso-','')}.`)} onDecorArrive={noop} onBlocked={()=>setCaption('Passe par un espace libre pour continuer la visite.')} onExit={()=>setCaption('Utilise « Fin de la visite » pour revenir au carnet.')} questTarget={null} onGreet={noop} onPeerArrive={noop} activeFurniture={null} pose="idle"/>
    <button className="absolute bottom-3 right-3 min-h-11 rounded-lg bg-[#28533f] px-4 text-sm font-bold text-[#fff6e3]" onClick={()=>setAngle(a=>(a+1)%4)}>Tourner la vue</button>
  </div><p role="status">{caption}</p><p className="text-xs">Tenue partagée : {card.outfit} · {card.home}. Tu visites avec ton personnage.</p></>;
}
