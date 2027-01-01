'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { IDLE_CLOCK, useClockStore } from '@/store/useClockStore';

/**
 * Timer berbasis selisih timestamp (Date.now()), bukan hitungan tick —
 * tetap akurat saat tab di background / interval di-throttle browser, dan
 * bertahan saat pindah halaman atau reload (state di localStorage).
 */
export function useClock(key: string) {
  const clock = useClockStore((s) => s.clocks[key]) ?? IDLE_CLOCK;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!clock.running) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 200);
    const onVis = () => tick();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, [clock.running, clock.startedAt]);

  const elapsedMs = clock.accMs + (clock.running && clock.startedAt !== null ? Math.max(0, now - clock.startedAt) : 0);
  return { elapsedMs, running: clock.running };
}

/** Pintasan keyboard global (diabaikan saat mengetik di input/textarea/select) */
export function useHotkeys(map: Record<string, () => void>, enabled = true) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const fn = ref.current[key];
      if (fn) {
        e.preventDefault();
        if (t && t.tagName === 'BUTTON') (t as HTMLButtonElement).blur();
        fn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** Memanggil callback sekali setiap indeks segmen berubah (naik) */
export function useOnChange<T>(value: T, cb: (prev: T, next: T) => void) {
  const prev = useRef(value);
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    if (prev.current !== value) {
      cbRef.current(prev.current, value);
      prev.current = value;
    }
  }, [value]);
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  const cb = useCallback(() => setNow(Date.now()), []);
  useEffect(() => {
    const id = setInterval(cb, intervalMs);
    return () => clearInterval(id);
  }, [cb, intervalMs]);
  return now;
}
