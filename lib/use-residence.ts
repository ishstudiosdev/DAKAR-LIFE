"use client";
import {useEffect,useState} from 'react';
import {ensureAuth} from './multiplayer';
import {getSupabase,isDemo} from './supabase';
import type {HousingStatus} from './home-addresses';
export function useResidence(){
 const [housing,setHousing]=useState<HousingStatus|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let cancelled=false;async function refresh(){try{const headers:Record<string,string>={};if(!isDemo){await ensureAuth();const client=await getSupabase();const session=await client?.auth.getSession();const token=session?.data.session?.access_token;if(!token)throw Error('Sign in to load your home.');headers.Authorization='Bearer '+token;}
 const response=await fetch('/api/housing',{headers,cache:'no-store'}),data=await response.json();if(!response.ok)throw Error(data.error||'Housing unavailable');if(!cancelled){setHousing(data);setError('');}}catch(e){if(!cancelled)setError(e instanceof Error?e.message:'Housing unavailable');}}
 void refresh();const timer=setInterval(refresh,30000);return()=>{cancelled=true;clearInterval(timer);};},[retry]);
 return {housing,error,retry:()=>setRetry(n=>n+1)};
}
