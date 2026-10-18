'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSupabase, isDemo } from '@/lib/supabase';
import { ensureAuth } from '@/lib/multiplayer';
import type { Progression, ProgressionCommand, RankedScore } from '@/lib/progression';
type Context = {
    account: Progression | null;
    scope: string;
    busy: boolean;
    error: string;
    act: (command: ProgressionCommand) => Promise<Progression | null>;
    refresh: () => Promise<void>;
    board: (challenge?: string, difficulty?: number) => Promise<(Omit<RankedScore, 'owner'> & {
        mine: boolean;
    })[]>;
};
const ProgressionContext = createContext<Context | null>(null);
export function ProgressionProvider({ children }: {
    children: React.ReactNode;
}) {
    const [account, setAccount] = useState<Progression | null>(null), [scope, setScope] = useState('local'), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const locked = useRef(false), mounted = useRef(true), version = useRef(-1);
    const request = useCallback(async (path: string, command?: ProgressionCommand) => {
        const headers: Record<string, string> = {};
        if (command)
            headers['Content-Type'] = 'application/json';
        if (!isDemo) {
            await ensureAuth();
            const client = await getSupabase(), session = await client?.auth.getSession();
            if (session?.data.session)
                headers.Authorization = `Bearer ${session.data.session.access_token}`;
        }
        const response = await fetch('/api/progression' + path, { method: command ? 'POST' : 'GET', headers, body: command ? JSON.stringify(command) : undefined, cache: 'no-store' }), data = await response.json();
        if (!response.ok)
            throw Error(data.error || 'Progression indisponible.');
        if (mounted.current) {
            if (data.account && data.account.version >= version.current) {
                version.current = data.account.version;
                setAccount(data.account);
            }
            if (data.scope)
                setScope(data.scope);
            setError('');
        }
        return data;
    }, []);
    const refresh = useCallback(async () => { try {
        await request('');
    }
    catch (e) {
        if (mounted.current)
            setError(e instanceof Error ? e.message : 'Connexion interrompue.');
    } }, [request]);
    const act = useCallback(async (command: ProgressionCommand) => { if (locked.current)
        return null; locked.current = true; setBusy(true); try {
        return (await request('', command)).account as Progression;
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Action impossible.');
        return null;
    }
    finally {
        locked.current = false;
        if (mounted.current)
            setBusy(false);
    } }, [request]);
    useEffect(() => { mounted.current = true; void refresh(); const onVisible = () => { if (!document.hidden)
        void refresh(); }; document.addEventListener('visibilitychange', onVisible); return () => { mounted.current = false; document.removeEventListener('visibilitychange', onVisible); }; }, [refresh]);
    return <ProgressionContext.Provider value={{ account, scope, busy, error, act, refresh, board: async (challenge, difficulty) => { const params = new URLSearchParams({ board: '1' }); if (challenge)
            params.set('challenge', challenge); if (difficulty)
            params.set('difficulty', String(difficulty)); return (await request('?' + params)).rows; } }}>{children}</ProgressionContext.Provider>;
}
export function useProgression() { const context = useContext(ProgressionContext); if (!context)
    throw Error('ProgressionProvider absent'); return context; }
