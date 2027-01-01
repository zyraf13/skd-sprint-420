import type { PersistedData } from '@/store/useStudyStore';
import { computeStreak, todayISO } from './date';
import { PG, hasBreakdown, pgStatus } from './diagnostic';
import { getFocusDay, isMissed } from './roadmap';
import { MODE_LABEL } from '@/data/seedSchedule';
import type { MistakeCode } from '@/types/study';

const CODE_LABEL: Record<MistakeCode, string> = {
  K: 'Konsep',
  C: 'Ceroboh',
  W: 'Waktu/Asal',
  T: 'TKP Rendah',
};

/** Menyusun ringkasan progres terkini pengguna untuk disuntikkan ke systemInstruction Gemini */
export function buildProgressContext(data: PersistedData): string {
  const today = todayISO();
  const focus = getFocusDay(data.schedule, today);
  const doneDays = data.schedule.filter((d) => d.completed).length;
  const missed = data.schedule.filter((d) => isMissed(d, today));
  const streak = computeStreak(data.activityDates, today);

  const newTryouts = [...data.tryouts].filter((t) => t.attemptType === 'NEW').sort((a, b) => (a.date < b.date ? -1 : 1));
  const repeatTryouts = data.tryouts.filter((t) => t.attemptType === 'REPEAT');
  const bestNew = newTryouts.reduce<(typeof newTryouts)[number] | null>((a, t) => (!a || t.total > a.total ? t : a), null);
  const latestNew = [...newTryouts].reverse().find(hasBreakdown) ?? null;

  const lines: string[] = [];
  const { displayName, institution, formation, targets } = data.profile;
  lines.push(`Tanggal hari ini: ${today}`);
  lines.push(`Pengguna: ${displayName} — Instansi: ${institution} (${formation})`);
  lines.push(`Target skor: Total >= ${targets.total} (TWK >= ${targets.twk}, TIU >= ${targets.tiu}, TKP >= ${targets.tkp}), durasi <= 92 menit.`);
  lines.push('');

  // Roadmap
  lines.push('=== PROGRES ROADMAP 28 HARI ===');
  lines.push(`- Hari selesai: ${doneDays}/28 | Study Streak: ${streak} hari`);
  lines.push(`- Hari fokus aktif: Hari ${focus.dayNumber} (${focus.dayLabel}) — [${MODE_LABEL[focus.mode]}] ${focus.title}`);
  lines.push(`  Subtes: ${focus.subtests.join(', ')} | Target output: ${focus.targetOutput}`);
  lines.push(
    `  Blok hari ini: ${focus.blocks.map((b) => `${b.completed ? '[x]' : '[ ]'} ${b.label}`).join('; ')}`,
  );
  if (missed.length > 0) {
    lines.push(`- Hari terlewat (${missed.length}): Hari ${missed.map((m) => m.dayNumber).join(', ')}`);
  }
  lines.push('');

  // Try Outs
  lines.push('=== RIWAYAT TRY OUT ===');
  lines.push(`- Rekor Paket Baru Tertinggi: ${bestNew ? `${bestNew.total} (${bestNew.packageName}, selisih ${Math.max(0, targets.total - bestNew.total)} ke ${targets.total})` : 'belum ada'}`);
  if (latestNew) {
    const twkS = pgStatus('TWK', latestNew.twk);
    const tiuS = pgStatus('TIU', latestNew.tiu);
    const tkpS = pgStatus('TKP', latestNew.tkp);
    lines.push(
      `- Rincian Paket Baru terakhir (${latestNew.packageName}, ${latestNew.date}): TWK ${latestNew.twk} (PG ${PG.TWK}, ${twkS.margin >= 0 ? '+' : ''}${twkS.margin}), TIU ${latestNew.tiu} (PG ${PG.TIU}, ${tiuS.margin >= 0 ? '+' : ''}${tiuS.margin}), TKP ${latestNew.tkp} (PG ${PG.TKP}, ${tkpS.margin >= 0 ? '+' : ''}${tkpS.margin}), Total ${latestNew.total}, Durasi ${latestNew.durationMin} menit.`,
    );
  }
  if (newTryouts.length > 0) {
    lines.push('- Daftar Paket Baru:');
    newTryouts.slice(-8).forEach((t) => {
      lines.push(`  * ${t.date} | ${t.packageName}: Total ${t.total} (TWK ${t.twk ?? '-'}, TIU ${t.tiu ?? '-'}, TKP ${t.tkp ?? '-'}), ${t.durationMin}m${t.notes ? ` — ${t.notes}` : ''}`);
    });
  }
  if (repeatTryouts.length > 0) {
    lines.push(`- Pengulangan paket lama (${repeatTryouts.length}, tidak masuk rekor murni):`);
    repeatTryouts.slice(-3).forEach((t) => {
      lines.push(`  * ${t.date} | ${t.packageName}: Total ${t.total} (TWK ${t.twk ?? '-'}, TIU ${t.tiu ?? '-'}, TKP ${t.tkp ?? '-'}), ${t.durationMin}m`);
    });
  }
  lines.push('');

  // Error Log
  lines.push('=== ERROR LOG & POLA KESALAHAN (K/C/W/T) ===');
  const openErrors = data.errors.filter((e) => !e.mastered);
  lines.push(`- Total tercatat: ${data.errors.length} soal | Belum dikuasai: ${openErrors.length} soal`);
  if (data.errors.length > 0) {
    const codeCounts: Record<MistakeCode, number> = { K: 0, C: 0, W: 0, T: 0 };
    const topicCounts: Record<string, number> = {};
    data.errors.forEach((e) => {
      codeCounts[e.mistakeCode] += 1;
      const key = `${e.subtest} - ${e.topic}`;
      topicCounts[key] = (topicCounts[key] ?? 0) + 1;
    });
    lines.push(
      `- Distribusi kode: ${(['K', 'C', 'W', 'T'] as MistakeCode[]).map((c) => `${c} (${CODE_LABEL[c]}): ${codeCounts[c]}`).join(' | ')}`,
    );
    const topTopics = Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    lines.push(`- Topik tersering salah: ${topTopics.map(([k, n]) => `${k} (${n}x)`).join(', ')}`);
    if (openErrors.length > 0) {
      lines.push('- Daftar soal salah terbaru yang belum dikuasai:');
      openErrors.slice(0, 8).forEach((e) => {
        lines.push(`  * [${e.subtest} · ${e.topic} · Kode ${e.mistakeCode}] ${e.questionSummary} | Trik: ${e.quickTrick}`);
      });
    }
  }
  lines.push('');

  // Drill sessions
  if (data.drillSessions.length > 0) {
    lines.push('=== RIWAYAT DRILL TERAKHIR ===');
    data.drillSessions.slice(0, 5).forEach((s) => {
      lines.push(
        `- ${s.label}: ${s.correct !== undefined ? `${s.correct}/${s.questions} benar, ` : `${s.questions} soal, `}rata-rata ${s.avgSec} dtk/soal, ${s.skips} skip, ${s.overtime} overtime`,
      );
    });
  }

  return lines.join('\n');
}
