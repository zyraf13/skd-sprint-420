import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type {
  CheatSheetEntry,
  DrillSessionRecord,
  ErrorLogItem,
  ScheduleDay,
  TargetConfig,
  TryoutRecord,
  UserProfile,
} from '@/types/study';
import { buildSchedule } from '@/data/seedSchedule';
import { seedTryouts } from '@/data/seedTryouts';
import { seedCheatsheets } from '@/data/seedCheatsheets';
import { addDays, dayLabel, todayISO } from '@/lib/date';
import { DEFAULT_TARGETS, computeSubtestTargets, diagnose } from '@/lib/diagnostic';
import {
  deleteErrorLogCloud,
  replaceErrorLogsCloud,
  saveUserDoc,
  scheduleUserDocSave,
  upsertErrorLogCloud,
} from '@/lib/firestoreSync';
import { toast } from './useToastStore';

export const STORE_KEY = 'skd-sprint-420:v1';
const acctKey = (id: string) => `skd-sprint-420:acct:${id}`;

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      toast('Penyimpanan browser penuh! Ekspor JSON lalu hapus gambar lama di Error Log.', 'error');
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* noop */
    }
  },
};

export const DEMO_PROFILE: UserProfile = {
  displayName: 'Pejuang CPNS',
  institution: 'Mahkamah Agung RI',
  formation: 'Penata Kelola Sistem & TI',
  startDate: '2027-01-01',
  targets: { ...DEFAULT_TARGETS },
};

export interface PersistedData {
  accountId: string;
  profile: UserProfile;
  schedule: ScheduleDay[];
  tryouts: TryoutRecord[];
  errors: ErrorLogItem[];
  customSheets: CheatSheetEntry[];
  drillSessions: DrillSessionRecord[];
  activityDates: string[];
}

export type NewTryoutInput = Omit<TryoutRecord, 'id'> & { linkDay?: number | null };
export type NewErrorInput = Omit<ErrorLogItem, 'id' | 'createdAt' | 'mastered' | 'reviewCount'>;
export type NewSheetInput = Omit<CheatSheetEntry, 'id' | 'custom'>;

interface StudyActions {
  cloudUid: string | null;
  setCloudUid: (uid: string | null) => void;
  hydrateFromCloud: (uid: string, data: PersistedData) => void;
  loadAccount: (accountId: string, opts?: { isDemo?: boolean }) => void;
  setupNewAccount: (accountId: string, profile: UserProfile, initialTryout?: Omit<TryoutRecord, 'id'>, isCloud?: boolean) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  bumpTarget: (delta?: number) => TargetConfig;
  toggleBlock: (dayNumber: number, blockId: string) => void;
  completeAllBlocks: (dayNumber: number) => void;
  setDayCompleted: (dayNumber: number, completed: boolean) => void;
  shiftSchedule: (fromDay: number, days: number) => void;
  addTryout: (input: NewTryoutInput) => string;
  updateTryout: (id: string, input: NewTryoutInput) => void;
  deleteTryout: (id: string) => void;
  addError: (input: NewErrorInput) => string;
  updateError: (id: string, patch: Partial<ErrorLogItem>) => void;
  deleteError: (id: string) => void;
  reviewError: (id: string, mastered: boolean) => void;
  addSheet: (input: NewSheetInput) => void;
  updateSheet: (id: string, input: NewSheetInput) => void;
  deleteSheet: (id: string) => void;
  addDrillSession: (s: Omit<DrillSessionRecord, 'id' | 'at'>) => void;
  exportData: () => string;
  importData: (json: string) => { ok: boolean; message: string };
  resetAll: () => void;
}

export type StudyState = PersistedData & StudyActions;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const withActivity = (dates: string[]): string[] => {
  const t = todayISO();
  return dates.includes(t) ? dates : [...dates, t];
};

const demoData = (accountId = 'demo-skd-420'): PersistedData => ({
  accountId,
  profile: { ...DEMO_PROFILE, targets: { ...DEFAULT_TARGETS } },
  schedule: buildSchedule('2027-01-01'),
  tryouts: seedTryouts,
  errors: [],
  customSheets: seedCheatsheets.filter((c) => c.custom),
  drillSessions: [],
  activityDates: [],
});

const blankUserData = (accountId: string, profile: UserProfile, initialTryout?: Omit<TryoutRecord, 'id'>): PersistedData => ({
  accountId,
  profile,
  schedule: buildSchedule(profile.startDate),
  tryouts: initialTryout ? [{ ...initialTryout, id: uid('to') }] : [],
  errors: [],
  customSheets: seedCheatsheets.filter((c) => c.custom),
  drillSessions: [],
  activityDates: [],
});

function pickData(s: PersistedData): PersistedData {
  return {
    accountId: s.accountId,
    profile: s.profile,
    schedule: s.schedule,
    tryouts: s.tryouts,
    errors: s.errors,
    customSheets: s.customSheets,
    drillSessions: s.drillSessions,
    activityDates: s.activityDates,
  };
}

function saveAccountSlot(data: PersistedData) {
  if (!data.accountId) return;
  try {
    localStorage.setItem(acctKey(data.accountId), JSON.stringify(pickData(data)));
  } catch {
    /* quota handled by safeStorage */
  }
}

function readAccountSlot(accountId: string): PersistedData | null {
  try {
    const raw = localStorage.getItem(acctKey(accountId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    if (!Array.isArray(parsed.schedule) || !Array.isArray(parsed.tryouts)) return null;
    return {
      accountId,
      profile: parsed.profile ?? { ...DEMO_PROFILE, targets: { ...DEFAULT_TARGETS } },
      schedule: parsed.schedule,
      tryouts: parsed.tryouts,
      errors: Array.isArray(parsed.errors) ? parsed.errors : [],
      customSheets: Array.isArray(parsed.customSheets) ? parsed.customSheets : seedCheatsheets.filter((c) => c.custom),
      drillSessions: Array.isArray(parsed.drillSessions) ? parsed.drillSessions : [],
      activityDates: Array.isArray(parsed.activityDates) ? parsed.activityDates : [],
    };
  } catch {
    return null;
  }
}

function mapDay(schedule: ScheduleDay[], n: number, fn: (d: ScheduleDay) => ScheduleDay) {
  return schedule.map((d) => (d.dayNumber === n ? fn(d) : d));
}

function applyRecommendations(
  schedule: ScheduleDay[],
  record: TryoutRecord,
  tryouts: TryoutRecord[],
  targets: TargetConfig,
  linkDay?: number | null,
) {
  if (record.attemptType !== 'NEW' && !linkDay) return schedule;
  if (!linkDay && schedule.length && record.date < schedule[0].date) return schedule;
  const diag = diagnose(record, tryouts, targets);
  const anchor = linkDay ? schedule.find((d) => d.dayNumber === linkDay) : undefined;
  const target = schedule.find(
    (d) =>
      d.mode === 'BEDAH_TAMBAL' &&
      (anchor ? d.dayNumber > anchor.dayNumber : d.date > record.date) &&
      !d.completed,
  );
  if (!target) return schedule;
  return mapDay(schedule, target.dayNumber, (d) => ({
    ...d,
    recommendations: diag.recommendations,
    recommendationSource: record.packageName,
  }));
}

export const useStudyStore = create<StudyState>()(
  persist(
    (set, get) => ({
      ...demoData(),
      cloudUid: null,

      setCloudUid: (cloudUid) => set({ cloudUid }),

      hydrateFromCloud: (uid, data) => {
        set({ ...data, accountId: uid, cloudUid: uid });
        saveAccountSlot({ ...data, accountId: uid });
      },

      loadAccount: (accountId, opts) => {
        const cur = get();
        if (cur.accountId && cur.accountId !== accountId) {
          saveAccountSlot(cur);
        }
        const saved = readAccountSlot(accountId);
        if (saved) {
          set({ ...saved, cloudUid: null });
        } else if (opts?.isDemo) {
          const fresh = demoData(accountId);
          set({ ...fresh, cloudUid: null });
          saveAccountSlot(fresh);
        } else {
          const fresh = blankUserData(accountId, {
            displayName: 'Pejuang CPNS',
            institution: '',
            formation: '',
            startDate: todayISO(),
            targets: { ...DEFAULT_TARGETS },
          });
          set({ ...fresh, cloudUid: null });
        }
      },

      setupNewAccount: async (accountId, profile, initialTryout, isCloud = false) => {
        const cur = get();
        if (cur.accountId && cur.accountId !== accountId) {
          saveAccountSlot(cur);
        }
        const fresh = blankUserData(accountId, profile, initialTryout);
        set({ ...fresh, cloudUid: isCloud ? accountId : null });
        saveAccountSlot(fresh);
        if (isCloud) {
          await saveUserDoc(accountId, fresh, true);
        }
      },

      updateProfile: (patch) =>
        set((s) => {
          const nextProfile: UserProfile = {
            ...s.profile,
            ...patch,
            targets: patch.targets ? { ...s.profile.targets, ...patch.targets } : s.profile.targets,
          };
          const next = { ...s, profile: nextProfile };
          saveAccountSlot(next);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(next), true);
          return { profile: nextProfile };
        }),

      bumpTarget: (delta = 20) => {
        const cur = get().profile.targets;
        const nextTotal = Math.min(550, cur.total + delta);
        const nextTargets = computeSubtestTargets(nextTotal);
        get().updateProfile({ targets: nextTargets });
        return nextTargets;
      },

      toggleBlock: (dayNumber, blockId) =>
        set((s) => {
          const next = {
            schedule: mapDay(s.schedule, dayNumber, (d) => ({
              ...d,
              blocks: d.blocks.map((b) => (b.id === blockId ? { ...b, completed: !b.completed } : b)),
            })),
            activityDates: withActivity(s.activityDates),
          };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return next;
        }),

      completeAllBlocks: (dayNumber) =>
        set((s) => {
          const next = {
            schedule: mapDay(s.schedule, dayNumber, (d) => ({ ...d, blocks: d.blocks.map((b) => ({ ...b, completed: true })) })),
            activityDates: withActivity(s.activityDates),
          };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return next;
        }),

      setDayCompleted: (dayNumber, completed) =>
        set((s) => {
          const next = {
            schedule: mapDay(s.schedule, dayNumber, (d) => ({ ...d, completed })),
            activityDates: completed ? withActivity(s.activityDates) : s.activityDates,
          };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return next;
        }),

      shiftSchedule: (fromDay, days) =>
        set((s) => {
          const schedule = s.schedule.map((d) => {
            if (d.dayNumber < fromDay) return d;
            const date = addDays(d.date, days);
            return { ...d, date, dayLabel: dayLabel(date) };
          });
          const merged = { ...s, schedule };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return { schedule };
        }),

      addTryout: (input) => {
        const id = uid('to');
        const { linkDay, ...rest } = input;
        const record: TryoutRecord = { ...rest, id };
        set((s) => {
          const tryouts = [...s.tryouts, record];
          let schedule = s.schedule;
          if (linkDay) {
            schedule = mapDay(schedule, linkDay, (d) => ({
              ...d,
              linkedTryoutId: id,
              completed: true,
              blocks: d.blocks.map((b) => ({ ...b, completed: true })),
            }));
          }
          schedule = applyRecommendations(schedule, record, tryouts, s.profile.targets, linkDay);
          const next = { tryouts, schedule, activityDates: withActivity(s.activityDates) };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return next;
        });
        return id;
      },

      updateTryout: (id, input) =>
        set((s) => {
          const { linkDay, ...rest } = input;
          const tryouts = s.tryouts.map((t) => (t.id === id ? { ...rest, id } : t));
          let schedule = s.schedule.map((d) => (d.linkedTryoutId === id && d.dayNumber !== linkDay ? { ...d, linkedTryoutId: undefined } : d));
          if (linkDay) schedule = mapDay(schedule, linkDay, (d) => ({ ...d, linkedTryoutId: id, completed: true }));
          const record = tryouts.find((t) => t.id === id)!;
          schedule = applyRecommendations(schedule, record, tryouts, s.profile.targets, linkDay);
          const merged = { ...s, tryouts, schedule };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return { tryouts, schedule };
        }),

      deleteTryout: (id) =>
        set((s) => {
          const next = {
            tryouts: s.tryouts.filter((t) => t.id !== id),
            schedule: s.schedule.map((d) => (d.linkedTryoutId === id ? { ...d, linkedTryoutId: undefined } : d)),
            errors: s.errors.map((e) => (e.tryoutId === id ? { ...e, tryoutId: undefined } : e)),
          };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return next;
        }),

      addError: (input) => {
        const id = uid('err');
        const item: ErrorLogItem = { ...input, id, createdAt: new Date().toISOString(), mastered: false, reviewCount: 0 };
        set((s) => {
          const next = { errors: [item, ...s.errors], activityDates: withActivity(s.activityDates) };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) {
            void upsertErrorLogCloud(s.cloudUid, item).catch(() => {});
            scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          }
          return next;
        });
        return id;
      },

      updateError: (id, patch) =>
        set((s) => {
          const errors = s.errors.map((e) => (e.id === id ? { ...e, ...patch } : e));
          saveAccountSlot({ ...s, errors });
          const updated = errors.find((e) => e.id === id);
          if (s.cloudUid && updated) void upsertErrorLogCloud(s.cloudUid, updated).catch(() => {});
          return { errors };
        }),

      deleteError: (id) =>
        set((s) => {
          const errors = s.errors.filter((e) => e.id !== id);
          saveAccountSlot({ ...s, errors });
          if (s.cloudUid) void deleteErrorLogCloud(s.cloudUid, id).catch(() => {});
          return { errors };
        }),

      reviewError: (id, mastered) =>
        set((s) => {
          const next = {
            errors: s.errors.map((e) =>
              e.id === id ? { ...e, mastered, reviewCount: e.reviewCount + 1, lastReviewedAt: new Date().toISOString() } : e,
            ),
            activityDates: withActivity(s.activityDates),
          };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          const updated = next.errors.find((e) => e.id === id);
          if (s.cloudUid) {
            if (updated) void upsertErrorLogCloud(s.cloudUid, updated).catch(() => {});
            scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          }
          return next;
        }),

      addSheet: (input) =>
        set((s) => {
          const customSheets = [{ ...input, id: uid('cs'), custom: true }, ...s.customSheets];
          const merged = { ...s, customSheets };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return { customSheets };
        }),
      updateSheet: (id, input) =>
        set((s) => {
          const customSheets = s.customSheets.map((c) => (c.id === id ? { ...c, ...input } : c));
          const merged = { ...s, customSheets };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return { customSheets };
        }),
      deleteSheet: (id) =>
        set((s) => {
          const customSheets = s.customSheets.filter((c) => c.id !== id);
          const merged = { ...s, customSheets };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return { customSheets };
        }),

      addDrillSession: (sess) =>
        set((s) => {
          const next = {
            drillSessions: [{ ...sess, id: uid('ds'), at: new Date().toISOString() }, ...s.drillSessions].slice(0, 50),
            activityDates: withActivity(s.activityDates),
          };
          const merged = { ...s, ...next };
          saveAccountSlot(merged);
          if (s.cloudUid) scheduleUserDocSave(s.cloudUid, pickData(merged), true);
          return next;
        }),

      exportData: () => {
        const data = pickData(get());
        return JSON.stringify(
          {
            app: 'skd-sprint-420',
            version: 2,
            exportedAt: new Date().toISOString(),
            data,
          },
          null,
          2,
        );
      },

      importData: (json) => {
        try {
          if (json.length > 5_000_000) return { ok: false, message: 'Ukuran file backup terlalu besar (maks 5 MB).' };
          const parsed = JSON.parse(json);
          if (parsed?.app !== 'skd-sprint-420' || typeof parsed.data !== 'object') {
            return { ok: false, message: 'Berkas bukan backup Belajar RIZZz.' };
          }
          const d = parsed.data as Partial<PersistedData>;
          if (!Array.isArray(d.schedule) || d.schedule.length === 0 || !Array.isArray(d.tryouts) || !Array.isArray(d.errors)) {
            return { ok: false, message: 'Struktur data tidak lengkap (schedule/tryouts/errors).' };
          }
          const safeImg = (u?: string) =>
            typeof u === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : undefined;
          const sanitizedErrors = d.errors.map((e) => ({ ...e, imageDataUrl: safeImg(e.imageDataUrl) }));
          const cur = get();
          const next: PersistedData = {
            accountId: cur.accountId,
            profile: d.profile ?? cur.profile,
            schedule: d.schedule,
            tryouts: d.tryouts,
            errors: sanitizedErrors,
            customSheets: Array.isArray(d.customSheets) ? d.customSheets : [],
            drillSessions: Array.isArray(d.drillSessions) ? d.drillSessions : [],
            activityDates: Array.isArray(d.activityDates) ? d.activityDates : [],
          };
          set(next);
          saveAccountSlot(next);
          if (cur.cloudUid) {
            void saveUserDoc(cur.cloudUid, next, true).catch(() => {});
            void replaceErrorLogsCloud(cur.cloudUid, next.errors).catch(() => {});
          }
          return {
            ok: true,
            message: `Impor berhasil: ${d.tryouts.length} Try Out, ${d.errors.length} catatan error.`,
          };
        } catch {
          return { ok: false, message: 'JSON tidak valid.' };
        }
      },

      resetAll: () => {
        const cur = get();
        const fresh =
          cur.accountId === 'demo-skd-420'
            ? demoData(cur.accountId)
            : blankUserData(cur.accountId, cur.profile);
        set(fresh);
        saveAccountSlot(fresh);
        if (cur.cloudUid) {
          void saveUserDoc(cur.cloudUid, fresh, true).catch(() => {});
          void replaceErrorLogsCloud(cur.cloudUid, []).catch(() => {});
        }
      },
    }),
    {
      name: STORE_KEY,
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      migrate: (persisted) => {
        const p = (persisted ?? {}) as Partial<PersistedData>;
        return {
          ...demoData(),
          ...p,
          accountId: p.accountId ?? 'demo-skd-420',
          profile: p.profile ?? { ...DEMO_PROFILE, targets: { ...DEFAULT_TARGETS } },
        };
      },
      partialize: (s) => pickData(s),
    },
  ),
);
