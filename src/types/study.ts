export type Subtest = 'TWK' | 'TIU' | 'TKP';
export type DayMode = 'MATERI_0' | 'TRY_OUT' | 'BEDAH_TAMBAL' | 'TAMBAL_FOKUS' | 'EVALUASI_RINGAN';
export type MistakeCode = 'K' | 'C' | 'W' | 'T'; // Konsep, Ceroboh, Waktu/Asal, TKP Rendah

export interface TargetConfig {
  total: number;
  twk: number;
  tiu: number;
  tkp: number;
}

export interface UserProfile {
  displayName: string;
  institution: string;
  formation: string;
  startDate: string; // ISO YYYY-MM-DD
  targets: TargetConfig;
}

export interface StudyBlock {
  id: string;
  label: string; // e.g., "Pahami Konsep (25 mnt)"
  durationMin: number;
  completed: boolean;
}

export interface ScheduleDay {
  dayNumber: number; // 1 - 28
  week: 1 | 2 | 3 | 4;
  date: string; // ISO "2027-01-01"
  dayLabel: string; // "Jum, 1 Jan"
  mode: DayMode;
  subtests: Subtest[];
  title: string;
  description: string;
  targetOutput: string;
  blocks: StudyBlock[];
  completed: boolean;
  linkedTryoutId?: string;
  /** Rekomendasi otomatis dari Auto-Diagnostic (hanya untuk hari Bedah) */
  recommendations?: string[];
  recommendationSource?: string;
}

export interface TryoutRecord {
  id: string;
  date: string;
  packageName: string; // e.g., "Part 29"
  attemptType: 'NEW' | 'REPEAT';
  twk: number | null; // null jika rincian lama tidak tersedia
  tiu: number | null;
  tkp: number | null;
  total: number;
  durationMin: number;
  accuracyPct?: number;
  notes?: string;
}

export interface ErrorLogItem {
  id: string;
  createdAt: string;
  tryoutId?: string;
  subtest: Subtest;
  topic: string;
  mistakeCode: MistakeCode;
  questionSummary: string;
  imageDataUrl?: string; // Paste screenshot soal
  quickTrick: string;
  mastered: boolean;
  reviewCount: number;
  lastReviewedAt?: string;
}

/* ---------- Cheat sheet ---------- */
export interface CheatSection {
  heading?: string;
  lines?: string[];
  table?: { head: string[]; rows: string[][] };
  tip?: string;
}

export interface CheatSheetEntry {
  id: string;
  category: string; // e.g. "TIU Perbandingan"
  subtest: Subtest;
  title: string;
  summary: string;
  sections: CheatSection[];
  tags: string[];
  custom?: boolean;
}

/* ---------- Mini drill ---------- */
export interface DrillQuestion {
  id: string;
  subtest: Subtest;
  topic: string;
  question: string;
  options: string[];
  /** untuk TIU/TWK: index jawaban benar. Untuk TKP: index opsi skor tertinggi */
  answerIndex: number;
  /** khusus TKP: skor 1-5 tiap opsi */
  scores?: number[];
  timeLimitSec: number;
  steps: string[];
  quickTrick: string;
}

export interface DrillSessionRecord {
  id: string;
  at: string;
  kind: 'MINI_DRILL' | 'SPEED_DRILL';
  label: string;
  questions: number;
  correct?: number;
  avgSec: number;
  skips: number;
  overtime: number;
}
