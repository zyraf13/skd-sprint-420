import type { Subtest, TargetConfig, TryoutRecord } from '@/types/study';

export const PG: Record<Subtest, number> = { TWK: 65, TIU: 80, TKP: 166 };
export const TARGET: Record<Subtest, number> = { TWK: 100, TIU: 130, TKP: 190 };
export const MAX_SCORE: Record<Subtest, number> = { TWK: 150, TIU: 175, TKP: 225 };
export const QUESTION_COUNT: Record<Subtest, number> = { TWK: 30, TIU: 35, TKP: 45 };
export const TARGET_TOTAL = 420;
export const DEFAULT_TARGETS: TargetConfig = { total: 420, twk: 100, tiu: 130, tkp: 190 };
export const TARGET_DURATION = 92;
export const MAX_DURATION = 100;
export const SUBTESTS: Subtest[] = ['TWK', 'TIU', 'TKP'];

/** Hitung target subtes proporsional dari target total (350–550) */
export function computeSubtestTargets(rawTotal: number): TargetConfig {
  const total = Math.max(320, Math.min(550, Math.round(rawTotal)));
  // Baseline PG sum = 311, max sum = 550 (span = 239)
  const extra = Math.max(0, total - 311);
  // Proporsi realistis kenaikan dari PG: TWK 30%, TIU 40%, TKP 30%
  let twk = Math.min(MAX_SCORE.TWK, Math.max(PG.TWK, Math.round((PG.TWK + extra * 0.31) / 5) * 5));
  let tiu = Math.min(MAX_SCORE.TIU, Math.max(PG.TIU, Math.round((PG.TIU + extra * 0.42) / 5) * 5));
  let tkp = Math.min(MAX_SCORE.TKP, Math.max(PG.TKP, total - twk - tiu));
  // Sesuaikan bila tkp mentok di 225 atau di bawah 166
  const diff = total - (twk + tiu + tkp);
  if (diff !== 0) {
    tiu = Math.min(MAX_SCORE.TIU, Math.max(PG.TIU, tiu + diff));
    const rem = total - (twk + tiu + tkp);
    if (rem !== 0) twk = Math.min(MAX_SCORE.TWK, Math.max(PG.TWK, twk + rem));
  }
  return { total: twk + tiu + tkp, twk, tiu, tkp };
}

export function targetFor(targets: TargetConfig | undefined, sub: Subtest): number {
  const t = targets ?? DEFAULT_TARGETS;
  return sub === 'TWK' ? t.twk : sub === 'TIU' ? t.tiu : t.tkp;
}

export type Level = 'safe' | 'tight' | 'fail';

/** Hijau aman >= +15, kuning mepet 0..+14, merah tidak lulus */
export function levelFromMargin(margin: number): Level {
  if (margin >= 15) return 'safe';
  if (margin >= 0) return 'tight';
  return 'fail';
}

export function pgStatus(subtest: Subtest, score: number) {
  const margin = score - PG[subtest];
  return { margin, level: levelFromMargin(margin), pass: margin >= 0 };
}

export function hasBreakdown(t: TryoutRecord): t is TryoutRecord & { twk: number; tiu: number; tkp: number } {
  return t.twk !== null && t.tiu !== null && t.tkp !== null;
}

/** Perkiraan jumlah soal salah (untuk pengingat Error Log) */
export function estimateWrong(t: TryoutRecord): number {
  if (hasBreakdown(t)) {
    const twkWrong = Math.max(0, QUESTION_COUNT.TWK - Math.round(t.twk / 5));
    const tiuWrong = Math.max(0, QUESTION_COUNT.TIU - Math.round(t.tiu / 5));
    const tkpWrong = Math.max(0, Math.round((MAX_SCORE.TKP - t.tkp) / 2));
    return twkWrong + tiuWrong + tkpWrong;
  }
  if (t.accuracyPct !== undefined) return Math.round(110 * (1 - t.accuracyPct / 100));
  return Math.max(0, Math.round((550 - t.total) / 5));
}

export interface Diagnostic {
  pg: Record<Subtest, ReturnType<typeof pgStatus>> | null;
  passesAll: boolean | null;
  deltaTotal: number | null;
  deltaSubtests: Partial<Record<Subtest, number>> | null;
  previousName: string | null;
  weakest: Subtest | null;
  recommendations: string[];
  headline: string;
  tone: Level;
}

/** Auto-Diagnostic Engine */
export function diagnose(record: TryoutRecord, all: TryoutRecord[], targets: TargetConfig = DEFAULT_TARGETS): Diagnostic {
  const recs: string[] = [];
  const previous = all
    .filter((t) => t.id !== record.id && t.attemptType === 'NEW' && t.date <= record.date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const deltaTotal = previous ? record.total - previous.total : null;

  let pg: Diagnostic['pg'] = null;
  let passesAll: boolean | null = null;
  let weakest: Subtest | null = null;
  let deltaSubtests: Diagnostic['deltaSubtests'] = null;

  if (hasBreakdown(record)) {
    pg = {
      TWK: pgStatus('TWK', record.twk),
      TIU: pgStatus('TIU', record.tiu),
      TKP: pgStatus('TKP', record.tkp),
    };
    passesAll = SUBTESTS.every((s) => pg![s].pass);
    weakest = SUBTESTS.map((s) => ({
      s,
      gap: targetFor(targets, s) - (record[s.toLowerCase() as 'twk' | 'tiu' | 'tkp'] as number),
    })).sort((a, b) => b.gap - a.gap)[0].s;

    SUBTESTS.forEach((s) => {
      if (!pg![s].pass) recs.push(`KRITIS: ${s} ${record[s.toLowerCase() as 'twk' | 'tiu' | 'tkp']} di bawah PG ${PG[s]}. Jadikan prioritas utama di hari Bedah.`);
    });
    if (record.tiu! < 105) recs.push('TIU < 105 → prioritaskan latihan TIU di kartu Bedah: Figural (≤45 dtk/soal), Perbandingan, Kecukupan Data.');
    else if (record.tiu! < targets.tiu) recs.push(`TIU ${record.tiu} belum ${targets.tiu} → speed drill 20 soal pada topik dengan kode W/K terbanyak.`);
    if (record.twk! < targets.twk) recs.push(`TWK ${record.twk} < ${targets.twk} → latihan studi kasus Pilar Negara & Nasionalisme/Bela Negara/Integritas.`);
    if (record.tkp! < targets.tkp) recs.push(`TKP ${record.tkp} < ${targets.tkp} → buang opsi skor 1–2 dulu, latih beda opsi 4 vs 5.`);

    if (previous && hasBreakdown(previous)) {
      deltaSubtests = {
        TWK: record.twk - previous.twk,
        TIU: record.tiu - previous.tiu,
        TKP: record.tkp - previous.tkp,
      };
    }
  } else {
    recs.push('Rincian subtes tidak tersedia — isi skor TWK/TIU/TKP pada TO berikutnya agar diagnosis lebih tajam.');
  }

  if (record.durationMin > 95) recs.push(`Durasi ${record.durationMin} menit (> 95) → jadwalkan Speed Drill 60 detik & disiplin SKIP & FLAG.`);
  else if (record.durationMin > 92) recs.push(`Durasi ${record.durationMin} menit → target ≤ 92 menit; latih Speed Drill per soal.`);

  if (deltaTotal !== null && deltaTotal < 0) recs.push(`Skor turun ${Math.abs(deltaTotal)} poin dibanding ${previous!.packageName}. Cek Radar 4 Kesalahan untuk pembocor terbesar.`);
  if (record.total >= targets.total) recs.push(`Skor sudah mencapai target ${targets.total}+! Anda bisa menaikkan target atau fokus menjaga sisa waktu ≥ 8 menit.`);
  if (record.attemptType === 'REPEAT') recs.push('Pengulangan paket lama — tidak dihitung sebagai benchmark Paket Baru.');

  let tone: Level = 'safe';
  let headline = 'Semua subtes di atas PG.';
  if (passesAll === false) {
    tone = 'fail';
    headline = 'Ada subtes di bawah Passing Grade.';
  } else if (pg && SUBTESTS.some((s) => pg![s].level === 'tight')) {
    tone = 'tight';
    headline = 'Lulus PG, tetapi ada subtes yang mepet.';
  } else if (!pg) {
    tone = 'tight';
    headline = 'Rincian subtes tidak tersedia.';
  }

  return {
    pg,
    passesAll,
    deltaTotal,
    deltaSubtests,
    previousName: previous?.packageName ?? null,
    weakest,
    recommendations: recs,
    headline,
    tone,
  };
}

export function shortName(name: string): string {
  return name.replace('Try Out SKD ', '').replace('(Ulang ke-', '(R').replace(')', ')');
}

export function scoreFromCorrect(subtest: 'TWK' | 'TIU', correct: number): number {
  void subtest;
  return correct * 5;
}
