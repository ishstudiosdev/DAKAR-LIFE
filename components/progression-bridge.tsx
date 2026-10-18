'use client';
import { useEffect, useRef } from 'react';
import { useGame } from './game-provider';
import { useProgression } from './progression-provider';
import { luxuryItem } from '@/lib/luxury';
import { vehicle } from '@/lib/garage';
export function ProgressionBridge() {
    const { account } = useProgression(), { hydrated, update } = useGame();
    const applied = useRef(-1);
    useEffect(() => {
        if (!hydrated || !account || applied.current === account.version)
            return;
        applied.current = account.version;
        update(current => {
            const prior = current.progressionApplied;
            if (prior && prior.version >= account.version)
                return {};
            const totals = prior?.totals ?? { money: 0, xp: 0, status: 0 }, equipped = account.equipped;
            const needs = Object.fromEntries((['hunger', 'energy', 'hygiene', 'fun', 'social'] as const).map(key => { const delta = prior ? account.needs[key] - prior.needs[key] : 0; return [key, prior && account.careAt !== (prior.careAt ?? 0) ? account.needs[key] : delta > 0 ? Math.min(100, current[key] + delta) : Math.min(current[key], account.needs[key])]; }));
            const outfit = equipped.boubou ? { outfit: equipped.boubou, outfitColor: luxuryItem(equipped.boubou)!.color } : prior?.equipped.boubou ? current.startingOutfit ?? { outfit: 'streetwear', outfitColor: '#2d6a4f' } : {};
            return { ...needs, ...outfit, balance: Math.max(0, current.balance + account.totals.money - totals.money), xp: current.xp + account.totals.xp - totals.xp, reputation: (current.reputation ?? 0) + account.totals.status - totals.status,
                inventory: [...new Set([...current.inventory, ...account.inventory])], luxury: equipped,
                ...(equipped.car ? { activeVehicle: equipped.car, vehicleColors: { ...current.vehicleColors, [equipped.car]: vehicle(equipped.car).color } } : {}),
                progressionApplied: { version: account.version, careAt: account.careAt, totals: account.totals, needs: account.needs, equipped },
            };
        });
    }, [account, hydrated, update]);
    return null;
}
