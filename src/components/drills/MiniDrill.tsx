'use client';

import clsx from 'clsx';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, Play, RotateCcw, Send, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Card, Field, inputCls } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { seedDrills } from '@/data/seedDrills';
import { CODE_DEFAULT } from '@/data/topics';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { DrillQuestion, Subtest } from '@/types/study';

interface Answer {
  qid: string;
  chosen: number | null; // null = waktu habis tanpa jawab
  correct: boolean;
  sec: number;
  overtime: boolean;
  sent: boolean;
}

function isCorrect(q: DrillQuestion, chosen: number): boolean {
  if (q.scores) return q.scores[chosen] >= 4;
  return chosen === q.answerIndex;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function MiniDrill() {
  const addError = useStudyStore((s) => s.addError);
  const addSession = useStudyStore((s) => s.addDrillSession);
  const sessions = useStudyStore((s) => s.drillSessions);

  const [phase, setPhase] = useState<'setup' | 'play' | 'done'>('setup');
  const [count, setCount] = useState(10);
  const [filter, setFilter] = useState<Subtest | 'ALL'>('ALL');
  const [queue, setQueue] = useState<DrillQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const qStart = useRef(Date.now());
  const savedSession = useRef(false);

  const pool = useMemo(() => seedDrills.filter((q) => filter === 'ALL' || q.subtest === filter), [filter]);

  const q = queue[idx];
  const revealed = chosen !== null || (answers[idx]?.chosen === null && answers[idx] !== undefined);
  const elapsed = (now - qStart.current) / 1000;

  useEffect(() => {
    if (phase !== 'play' || revealed) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase, revealed, idx]);

  const start = () => {
    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
    setQueue(picked);
    setIdx(0);
    setChosen(null);
    setAnswers([]);
    savedSession.current = false;
    qStart.current = Date.now();
    setNow(Date.now());
    setPhase('play');
  };

  const answer = (i: number | null) => {
    if (!q || revealed) return;
    const sec = Math.round(((Date.now() - qStart.current) / 1000) * 10) / 10;
    setChosen(i);
    setAnswers((a) => [
      ...a,
      { qid: q.id, chosen: i, correct: i !== null && isCorrect(q, i), sec, overtime: sec > q.timeLimitSec, sent: false },
    ]);
  };

  const timedOut = !revealed && elapsed > q?.timeLimitSec;

  const next = () => {
    if (idx + 1 >= queue.length) {
      setPhase('done');
      return;
    }
    setIdx(idx + 1);
    setChosen(null);
    qStart.current = Date.now();
    setNow(Date.now());
  };

  const sendToErrorLog = (qi: number) => {
    const qq = queue[qi];
    const a = answers[qi];
    if (!qq || !a || a.sent) return;
    const code = qq.subtest === 'TKP' ? 'T' : a.overtime || a.chosen === null ? 'W' : CODE_DEFAULT[qq.subtest];
    addError({
      subtest: qq.subtest,
      topic: qq.topic,
      mistakeCode: code,
      questionSummary: qq.question.slice(0, 280),
      quickTrick: qq.quickTrick,
    });
    setAnswers((arr) => arr.map((x, i) => (i === qi ? { ...x, sent: true } : x)));
    toast(`Tersimpan ke Error Log dengan kode ${code} — ubah di halaman Error Log bila perlu.`, 'success');
  };

  // simpan sesi saat selesai
  useEffect(() => {
    if (phase === 'done' && !savedSession.current && answers.length) {
      savedSession.current = true;
      addSession({
        kind: 'MINI_DRILL',
        label: `Mini-Drill ${filter === 'ALL' ? 'campuran' : filter}`,
        questions: answers.length,
        correct: answers.filter((a) => a.correct).length,
        avgSec: Math.round((answers.reduce((s, a) => s + a.sec, 0) / answers.length) * 10) / 10,
        skips: answers.filter((a) => a.chosen === null).length,
        overtime: answers.filter((a) => a.overtime).length,
      });
    }
  }, [phase, answers, filter, addSession]);

  if (phase === 'setup') {
    return (
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">Mini-Drill SKD 2026</h3>
            <Badge tone="teal">KepmenPANRB 674/2026</Badge>
          </div>
          <p className="mt-1 hidden text-sm text-ink2 sm:block">Kuis berwaktu sesuai kisi-kisi 2026 (Penalaran Induktif, Matriks Figural, Perbandingan 2–3 Data, Adaptasi TIK) + simpan salah ke Error Log.</p>
          <div className="mt-5 grid max-w-md grid-cols-2 gap-3">
            <Field label="Jumlah soal">
              <select className={inputCls} value={count} onChange={(e) => setCount(Number(e.target.value))}>
                {[5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} soal
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Subtes">
              <select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value as Subtest | 'ALL')}>
                <option value="ALL">Campuran</option>
                <option value="TIU">TIU</option>
                <option value="TWK">TWK</option>
                <option value="TKP">TKP</option>
              </select>
            </Field>
          </div>
          <p className="mt-3 text-xs text-ink3">Bank soal tersedia: {pool.length} soal ({seedDrills.length} total).</p>
          <Button className="mt-5" variant="primary" size="lg" onClick={start}>
            <Play size={18} /> Mulai Drill
          </Button>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold">Riwayat sesi</h3>
          {sessions.length === 0 ? (
            <p className="mt-2 text-xs text-ink3">Belum ada sesi.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {sessions.slice(0, 6).map((s) => (
                <li key={s.id} className="rounded-lg border border-line px-3 py-2 text-xs">
                  <p className="font-semibold text-ink">{s.label}</p>
                  <p className="tnum text-ink2">
                    {s.correct !== undefined ? `${s.correct}/${s.questions} benar · ` : `${s.questions} soal · `}
                    {s.avgSec} dtk/soal · {s.skips} skip
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    );
  }

  if (phase === 'done') {
    const correct = answers.filter((a) => a.correct).length;
    const avg = answers.reduce((s, a) => s + a.sec, 0) / Math.max(1, answers.length);
    const wrong = answers.map((a, i) => ({ a, i })).filter(({ a }) => !a.correct);
    return (
      <Card className="mx-auto max-w-2xl p-6">
        <div className="flex items-center gap-5">
          <ProgressRing value={correct / Math.max(1, answers.length)} size={92} stroke={8} color={correct / answers.length >= 0.8 ? '#059669' : '#D97706'}>
            <span className="tnum text-xl font-bold">
              {correct}/{answers.length}
            </span>
          </ProgressRing>
          <div>
            <h3 className="text-lg font-bold">Drill selesai</h3>
            <p className="tnum text-sm text-ink2">
              Rata-rata {avg.toFixed(1)} dtk/soal · {answers.filter((a) => a.overtime).length} melewati batas
            </p>
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold text-ink2">Soal yang salah ({wrong.length})</p>
            <ul className="space-y-2">
              {wrong.map(({ a, i }) => (
                <li key={a.qid} className="flex items-center gap-3 rounded-lg border border-line p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold">
                      {queue[i].subtest} · {queue[i].topic}
                    </p>
                    <p className="truncate text-xs text-ink3">{queue[i].quickTrick}</p>
                  </div>
                  <Button size="sm" variant={a.sent ? 'ghost' : 'secondary'} disabled={a.sent} onClick={() => sendToErrorLog(i)}>
                    <Send size={13} /> {a.sent ? 'Tersimpan' : 'Ke Error Log'}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 flex gap-2">
          <Button variant="primary" onClick={start}>
            <RotateCcw size={16} /> Ulangi
          </Button>
          <Button variant="ghost" onClick={() => setPhase('setup')}>
            Atur ulang
          </Button>
        </div>
      </Card>
    );
  }

  // play
  const limit = q.timeLimitSec;
  const ratio = Math.min(1, elapsed / limit);
  const cur = answers[idx];
  const letters = ['A', 'B', 'C', 'D', 'E'];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center justify-between text-xs text-ink2">
        <button onClick={() => setPhase('setup')} className="font-medium hover:underline">
          ← Keluar
        </button>
        <span className="tnum">
          Soal {idx + 1}/{queue.length}
        </span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-sand">
        <div className="h-full bg-accent transition-all" style={{ width: `${((idx + (revealed ? 1 : 0)) / queue.length) * 100}%` }} />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{q.subtest}</Badge>
              <span className="text-xs font-medium text-ink2">{q.topic}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-ink">{q.question}</p>
          </div>
          <div className={clsx('rounded-full', timedOut && 'pulse-risk')}>
            <ProgressRing value={revealed ? Math.min(1, (cur?.sec ?? 0) / limit) : ratio} size={64} stroke={6} color={(revealed ? (cur?.overtime ?? false) : timedOut) ? '#DC2626' : ratio > 0.8 ? '#D97706' : '#1E3A8A'}>
              <span className="tnum text-sm font-bold">{revealed ? Math.round(cur?.sec ?? 0) : Math.max(0, Math.ceil(limit - elapsed))}</span>
            </ProgressRing>
          </div>
        </div>

        {timedOut && (
          <p className="mt-3 flex items-center gap-2 rounded-lg border border-risk/30 bg-risk-bg px-3 py-2 text-sm font-semibold text-risk">
            <AlertTriangle size={16} /> Waktu habis — SKIP &amp; FLAG di ujian sungguhan.
            <button onClick={() => answer(null)} className="ml-auto text-xs underline">
              Lihat pembahasan
            </button>
          </p>
        )}

        <div className="mt-4 space-y-2">
          {q.options.map((opt, i) => {
            const isKey = q.scores ? q.scores[i] === Math.max(...q.scores) : i === q.answerIndex;
            const picked = cur?.chosen === i;
            return (
              <button
                key={i}
                disabled={revealed}
                onClick={() => answer(i)}
                className={clsx(
                  'flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                  !revealed && 'border-line bg-surface hover:border-accent hover:bg-accent-soft',
                  revealed && isKey && 'border-safe/40 bg-safe-bg',
                  revealed && picked && !isKey && 'border-risk/40 bg-risk-bg',
                  revealed && !isKey && !picked && 'border-line opacity-70',
                )}
              >
                <span className="tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-sand text-xs font-bold">{letters[i]}</span>
                <span className="flex-1">{opt}</span>
                {revealed && q.scores && <span className="tnum text-xs font-bold text-ink2">skor {q.scores[i]}</span>}
                {revealed && isKey && <Check size={16} className="mt-0.5 text-safe" />}
                {revealed && picked && !isKey && <X size={16} className="mt-0.5 text-risk" />}
              </button>
            );
          })}
        </div>

        {revealed && cur && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-3">
            <div className={clsx('rounded-lg px-3 py-2 text-sm font-semibold', cur.correct ? 'bg-safe-bg text-safe' : 'bg-risk-bg text-risk')}>
              {cur.chosen === null ? 'Tidak dijawab (waktu habis)' : cur.correct ? 'Benar!' : q.scores ? `Skor TKP ${q.scores[cur.chosen]} — kurang optimal` : 'Kurang tepat'}
              <span className="tnum ml-2 text-xs font-medium text-ink2">
                {cur.sec}s / {limit}s
              </span>
            </div>
            <div className="rounded-xl border border-line bg-sand/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink3">Pembahasan langkah demi langkah</p>
              <ol className="mt-2 space-y-1.5">
                {q.steps.map((s, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-ink">
                    <span className="tnum mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm font-medium text-accent">💡 {q.quickTrick}</p>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              {!cur.correct ? (
                <Button variant="secondary" onClick={() => sendToErrorLog(idx)} disabled={cur.sent}>
                  <Send size={15} /> {cur.sent ? 'Tersimpan di Error Log' : 'Simpan ke Error Log (1 klik)'}
                </Button>
              ) : (
                <span />
              )}
              <Button variant="primary" onClick={next}>
                {idx + 1 >= queue.length ? 'Lihat hasil' : 'Soal berikutnya'} <ArrowRight size={16} />
              </Button>
            </div>
          </motion.div>
        )}
      </Card>
    </div>
  );
}
