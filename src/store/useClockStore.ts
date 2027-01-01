import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface Clock {
  running: boolean;
  startedAt: number | null; // epoch ms saat terakhir dijalankan
  accMs: number; // akumulasi saat dijeda
}

export type CatSubtest = 'TIU' | 'TWK' | 'TKP';
export type DrillPresetKey = 'FIGURAL' | 'TIU' | 'TWKTKP';

export const DRILL_PRESETS: Record<DrillPresetKey, { label: string; sec: number }> = {
  FIGURAL: { label: 'Figural', sec: 45 },
  TIU: { label: 'TIU Hitungan/Logika', sec: 70 },
  TWKTKP: { label: 'TWK / TKP', sec: 45 },
};

export interface DrillSession {
  preset: DrillPresetKey;
  active: boolean;
  finished: boolean;
  times: number[]; // detik per soal
  skips: number;
  overtime: number;
  saved: boolean;
}

export const IDLE_CLOCK: Clock = { running: false, startedAt: null, accMs: 0 };

export const emptyDrill = (preset: DrillPresetKey = 'FIGURAL'): DrillSession => ({
  preset,
  active: false,
  finished: false,
  times: [],
  skips: 0,
  overtime: 0,
  saved: false,
});

interface ClockState {
  clocks: Record<string, Clock>;
  soundOn: boolean;
  catOrder: CatSubtest[];
  catMinutes: Record<CatSubtest | 'REVIEW', number>;
  catSplits: number[]; // ms elapsed saat tiap subtes ditandai selesai
  catFlags: number[]; // ms elapsed tiap flag
  catFinishedMs: number | null;
  studyFlags: number[];
  drill: DrillSession;
  pendingDurationMin: number | null;

  startClock: (key: string) => void;
  pauseClock: (key: string) => void;
  toggleClock: (key: string) => void;
  resetClock: (key: string) => void;
  restartClock: (key: string) => void;
  seekClock: (key: string, ms: number) => void;
  setSound: (v: boolean) => void;
  setCatOrder: (o: CatSubtest[]) => void;
  setCatMinutes: (k: CatSubtest | 'REVIEW', m: number) => void;
  markCatSplit: (ms: number) => void;
  addCatFlag: (ms: number) => void;
  finishCat: (ms: number) => void;
  resetCat: () => void;
  addStudyFlag: (ms: number) => void;
  clearStudyFlags: () => void;
  setDrill: (patch: Partial<DrillSession>) => void;
  resetDrill: (preset?: DrillPresetKey) => void;
  setPendingDuration: (m: number | null) => void;
}

export const useClockStore = create<ClockState>()(
  persist(
    (set) => ({
      clocks: {},
      soundOn: true,
      catOrder: ['TIU', 'TWK', 'TKP'],
      catMinutes: { TIU: 35, TWK: 25, TKP: 33, REVIEW: 7 },
      catSplits: [],
      catFlags: [],
      catFinishedMs: null,
      studyFlags: [],
      drill: emptyDrill(),
      pendingDurationMin: null,

      startClock: (key) =>
        set((s) => {
          const c = s.clocks[key] ?? IDLE_CLOCK;
          if (c.running) return s;
          return { clocks: { ...s.clocks, [key]: { running: true, startedAt: Date.now(), accMs: c.accMs } } };
        }),
      pauseClock: (key) =>
        set((s) => {
          const c = s.clocks[key] ?? IDLE_CLOCK;
          if (!c.running || c.startedAt === null) return s;
          return { clocks: { ...s.clocks, [key]: { running: false, startedAt: null, accMs: c.accMs + (Date.now() - c.startedAt) } } };
        }),
      toggleClock: (key) =>
        set((s) => {
          const c = s.clocks[key] ?? IDLE_CLOCK;
          const next: Clock =
            c.running && c.startedAt !== null
              ? { running: false, startedAt: null, accMs: c.accMs + (Date.now() - c.startedAt) }
              : { running: true, startedAt: Date.now(), accMs: c.accMs };
          return { clocks: { ...s.clocks, [key]: next } };
        }),
      resetClock: (key) => set((s) => ({ clocks: { ...s.clocks, [key]: IDLE_CLOCK } })),
      restartClock: (key) => set((s) => ({ clocks: { ...s.clocks, [key]: { running: true, startedAt: Date.now(), accMs: 0 } } })),
      seekClock: (key, ms) =>
        set((s) => {
          const c = s.clocks[key] ?? IDLE_CLOCK;
          return { clocks: { ...s.clocks, [key]: { running: c.running, startedAt: c.running ? Date.now() : null, accMs: ms } } };
        }),

      setSound: (v) => set({ soundOn: v }),
      setCatOrder: (o) => set({ catOrder: o }),
      setCatMinutes: (k, m) => set((s) => ({ catMinutes: { ...s.catMinutes, [k]: Math.max(1, Math.min(100, Math.round(m) || 1)) } })),
      markCatSplit: (ms) => set((s) => ({ catSplits: [...s.catSplits, ms] })),
      addCatFlag: (ms) => set((s) => ({ catFlags: [...s.catFlags, ms] })),
      finishCat: (ms) => set({ catFinishedMs: ms }),
      resetCat: () =>
        set((s) => ({
          clocks: { ...s.clocks, cat: IDLE_CLOCK },
          catSplits: [],
          catFlags: [],
          catFinishedMs: null,
        })),
      addStudyFlag: (ms) => set((s) => ({ studyFlags: [...s.studyFlags, ms] })),
      clearStudyFlags: () => set({ studyFlags: [] }),
      setDrill: (patch) => set((s) => ({ drill: { ...s.drill, ...patch } })),
      resetDrill: (preset) =>
        set((s) => ({
          drill: emptyDrill(preset ?? s.drill.preset),
          clocks: { ...s.clocks, 'drill-q': IDLE_CLOCK },
        })),
      setPendingDuration: (m) => set({ pendingDurationMin: m }),
    }),
    {
      name: 'skd-sprint-420:clock:v1',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
