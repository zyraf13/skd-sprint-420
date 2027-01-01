import type { ErrorLogItem, ScheduleDay, TryoutRecord } from '@/types/study';
import { estimateWrong } from './diagnostic';

/** Hari fokus: tanggal hari ini; jika di luar jadwal → hari belum selesai pertama */
export function getFocusDay(schedule: ScheduleDay[], today: string): ScheduleDay {
  const exact = schedule.find((d) => d.date === today);
  if (exact) return exact;
  const firstIncomplete = schedule.find((d) => !d.completed);
  return firstIncomplete ?? schedule[schedule.length - 1];
}

export function isMissed(d: ScheduleDay, today: string) {
  return !d.completed && d.date < today;
}

export function dayProgress(d: ScheduleDay): number {
  if (d.completed) return 1;
  if (!d.blocks.length) return 0;
  return d.blocks.filter((b) => b.completed).length / d.blocks.length;
}

export function weekProgress(schedule: ScheduleDay[], week: number) {
  const days = schedule.filter((d) => d.week === week);
  const done = days.filter((d) => d.completed).length;
  return { done, total: days.length, ratio: days.length ? done / days.length : 0 };
}

export interface ToReminder {
  tryout: TryoutRecord | null;
  sourceDay: ScheduleDay;
  estimated: number;
  logged: number;
  remaining: number;
}

/** Aturan wajib: hari Bedah setelah TRY OUT → ingatkan soal salah yang belum dicatat */
export function getBedahReminder(
  day: ScheduleDay,
  schedule: ScheduleDay[],
  tryouts: TryoutRecord[],
  errors: ErrorLogItem[],
): ToReminder | null {
  if (day.mode !== 'BEDAH_TAMBAL') return null;
  const prev = schedule.find((d) => d.dayNumber === day.dayNumber - 1);
  if (!prev || prev.mode !== 'TRY_OUT') return null;
  const tryout = tryouts.find((t) => t.id === prev.linkedTryoutId) ?? null;
  const logged = tryout ? errors.filter((e) => e.tryoutId === tryout.id).length : 0;
  const estimated = tryout ? estimateWrong(tryout) : 0;
  return { tryout, sourceDay: prev, estimated, logged, remaining: Math.max(0, estimated - logged) };
}

export function toNumber(day: ScheduleDay): number | null {
  const m = day.title.match(/TRY OUT (\d+)/);
  return m ? Number(m[1]) : null;
}
