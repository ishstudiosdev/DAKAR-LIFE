'use client';
import { useEffect, useRef } from 'react';

/** Contain keyboard focus and return it to the control that opened the overlay. */
export function useGameDialog(close: () => void) {
  const root = useRef<HTMLDivElement>(null), latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); latest.current(); }
      if (event.key !== 'Tab') return;
      const controls = [...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],select:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex="0"]') ?? [])].filter(el => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (!first) return;
      if (event.shiftKey && (document.activeElement === first || !root.current?.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !root.current?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', keys);
    return () => { window.removeEventListener('keydown', keys); previous?.focus(); };
  }, []);
  return root;
}
