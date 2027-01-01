'use client';

import clsx from 'clsx';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCheck, ClipboardPen, Flag, Pause, Play, RotateCcw, Settings2, SkipForward } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card, Field, inputCls } from '@/components/ui/primitives';
import { formatClock } from '@/lib/date';
import { beep } from '@/lib/sound';
import { useClock, useHotkeys } from '@/lib/useClock';
import { useClockStore, type CatSubtest } from '@/store/useClockStore';

const COLORS: Record<CatSubtest | 'REVIEW', string> = {
  TIU: '#1E3A8A',
  TWK: '#0F766E',
  TKP: '#7C3AED',
  REVIEW: '#78716C',
};

interface Phase {
  key: CatSubtest | 'REVIEW';
  label: string;
  ms: number;
  plannedEnd: number;
}

export function CatPacingTimer() {
  const { elapsedMs, running } = useClock('cat');
  const order = useClockStore((s) => s.catOrder);
  const minutes = useClockStore((s) => s.catMinutes);
  const splits = useClockStore((s) => s.catSplits);
  const flags = useClockStore((s) => s.catFlags);
  const finishedMs = useClockStore((s) => s.catFinishedMs);
  const soundOn = useClockStore((s) => s.soundOn);
  const toggle = useClockStore((s) => s.toggleClock);
  const pause = useClockStore((s) => s.pauseClock);
  const seek = useClockStore((s) => s.seekClock);
  const setOrder = useClockStore((s) => s.setCatOrder);
  const setMinutes = useClockStore((s) => s.setCatMinutes);
  const markSplit = useClockStore((s) => s.markCatSplit);
  const addFlag = useClockStore((s) => s.addCatFlag);
  const finishCat = useClockStore((s) => s.finishCat);
  const resetCat = useClockStore((s) => s.resetCat);
  const setPending = useClockStore((s) => s.setPendingDuration);
  const [showCfg, setShowCfg] = useState(false);

  const keys: (CatSubtest | 'REVIEW')[] = [...order, 'REVIEW'];
  let cum = 0;
  const phases: Phase[] = keys.map((k) => {
    const ms = minutes[k] * 60000;
    cum += ms;
    return { key: k, label: k === 'REVIEW' ? 'Review' : k, ms, plannedEnd: cum };
  });
  const totalMs = cum;
  const minutesSum = totalMs / 60000;

  const started = elapsedMs > 0 || running || finishedMs !== null;
  const finished = finishedMs !== null;
  const phaseIdx = Math.min(splits.length, phases.length - 1);
  const phase = phases[phaseIdx];
  const remaining = Math.max(0, totalMs - elapsedMs);
  const delta = phase.plannedEnd - elapsedMs; // >0 masih punya waktu di fase ini

  // habis waktu → selesai otomatis
  useEffect(() => {
    if (running && elapsedMs >= totalMs && finishedMs === null) {
      pause('cat');
      seek('cat', totalMs);
      finishCat(totalMs);
      if (soundOn) beep(440, 300, 3);
    }
  }, [running, elapsedMs, totalMs, finishedMs, pause, seek, finishCat, soundOn]);

  // bunyi nudge sekali saat melewati batas fase
  const nudged = useRef<number>(-1);
  useEffect(() => {
    if (running && !finished && phase.key !== 'REVIEW' && delta < 0 && nudged.current !== phaseIdx) {
      nudged.current = phaseIdx;
      if (soundOn) beep(300, 160, 2);
    }
    if (!started) nudged.current = -1;
  }, [running, finished, delta, phaseIdx, phase.key, soundOn, started]);

  const startPause = () => {
    if (finished) return;
    toggle('cat');
  };
  const nextPhase = () => {
    if (!started || finished) return;
    if (phaseIdx >= phases.length - 1) {
      endSession();
      return;
    }
    markSplit(Math.min(elapsedMs, totalMs));
  };
  const endSession = () => {
    if (finished) return;
    const ms = Math.min(elapsedMs, totalMs);
    pause('cat');
    seek('cat', ms);
    finishCat(ms);
  };
  const flag = () => {
    if (started && !finished) addFlag(elapsedMs);
  };
  const resetAll = () => {
    resetCat();
    nudged.current = -1;
  };

  useHotkeys({ Space: startPause, R: resetAll, F: flag, N: nextPhase });

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const o = [...order];
    [o[i], o[j]] = [o[j], o[i]];
    setOrder(o);
  };

  // nudge
  let nudge: { tone: 'safe' | 'warn' | 'risk' | 'neutral'; text: string } = { tone: 'neutral', text: 'Tekan Mulai. Gunakan N untuk menandai selesai tiap subtes.' };
  if (started && !finished) {
    if (phase.key === 'REVIEW') {
      nudge = { tone: 'neutral', text: `Fase Review: cek soal yang di-FLAG (${flags.length}). Sisa ${formatClock(remaining)}.` };
    } else if (delta < 0) {
      nudge = { tone: 'risk', text: `${phase.label} lewat batas ${minutes[phase.key]} menit (+${formatClock(-delta)}). SKIP & FLAG soal buntu, lanjut subtes berikutnya.` };
    } else if (delta <= 120000) {
      nudge = { tone: 'warn', text: `Sisa ${formatClock(delta)} untuk ${phase.label}. Mulai rapikan & flag soal yang ragu.` };
    } else {
      nudge = { tone: 'safe', text: `${phase.label} sesuai tempo — ${formatClock(delta)} sebelum batas.` };
    }
  }

  const durationMin = finishedMs !== null ? Math.max(1, Math.ceil(finishedMs / 60000)) : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="relative overflow-hidden p-6 lg:col-span-2">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-accent via-teal to-violet-600" />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={finished ? 'safe' : running ? 'navy' : 'neutral'}>{finished ? 'Selesai' : running ? 'Berjalan' : started ? 'Dijeda' : 'Siap'}</Badge>
          <span className="text-sm font-semibold">{finished ? 'Simulasi selesai' : started ? `Sedang: ${phase.label}` : 'Simulasi CAT 100 Menit'}</span>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setShowCfg((v) => !v)}>
            <Settings2 size={14} /> Atur urutan
          </Button>
        </div>

        <div className="my-7 text-center">
          <div className={clsx('tnum text-[64px] font-semibold leading-none sm:text-[96px]', remaining < 5 * 60000 && started && !finished ? 'text-risk' : 'text-ink')}>
            {formatClock(finished ? totalMs - (finishedMs ?? 0) : remaining)}
          </div>
          <p className="mt-2 text-xs text-ink3">{finished ? 'sisa waktu saat selesai' : 'sisa waktu total'}</p>
        </div>

        {/* progress tersegmentasi */}
        <div className="relative">
          <div className="flex h-4 gap-1">
            {phases.map((p, i) => {
              const start = p.plannedEnd - p.ms;
              const fill = Math.max(0, Math.min(1, (elapsedMs - start) / p.ms));
              const overrun = i === phaseIdx && started && !finished && delta < 0 && p.key !== 'REVIEW';
              return (
                <div key={p.key} className="relative overflow-hidden rounded-full bg-sand" style={{ flex: p.ms }}>
                  <div
                    className={clsx('absolute inset-y-0 left-0', overrun && 'pulse-risk')}
                    style={{ width: `${fill * 100}%`, background: overrun ? '#DC2626' : COLORS[p.key] }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex gap-1 text-[10px]">
            {phases.map((p, i) => (
              <div
                key={p.key}
                title={`${p.label} ${minutes[p.key]} menit`}
                style={{ flex: p.ms }}
                className={clsx('truncate text-center text-ink3', i === phaseIdx && started && !finished && 'font-semibold text-ink')}
              >
                {minutes[p.key] <= 10 ? `${minutes[p.key]}m` : `${p.label} ${minutes[p.key]}m`}
              </div>
            ))}
          </div>
        </div>

        <div
          className={clsx(
            'mt-5 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors',
            nudge.tone === 'risk' && 'border-risk/30 bg-risk-bg text-risk',
            nudge.tone === 'warn' && 'border-warn/30 bg-warn-bg text-warn',
            nudge.tone === 'safe' && 'border-safe/30 bg-safe-bg text-safe',
            nudge.tone === 'neutral' && 'border-line bg-sand/60 text-ink2',
          )}
          aria-live="polite"
        >
          {nudge.tone === 'risk' && <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
          <span>{nudge.text}</span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="lg" className="min-w-36" onClick={startPause} disabled={finished}>
            {running ? <Pause size={18} /> : <Play size={18} />}
            {running ? 'Jeda' : started ? 'Lanjut' : 'Mulai'}
          </Button>
          <Button size="lg" onClick={nextPhase} disabled={!started || finished}>
            <SkipForward size={18} /> {phase.key === 'REVIEW' ? 'Akhiri' : `Selesai ${phase.label}`}
          </Button>
          <Button size="lg" onClick={flag} disabled={!started || finished}>
            <Flag size={18} /> Flag <span className="tnum">({flags.length})</span>
          </Button>
          <Button size="lg" variant="ghost" onClick={resetAll}>
            <RotateCcw size={18} /> Reset
          </Button>
        </div>
        <p className="mt-4 text-center text-[11px] text-ink3">
          <kbd className="rounded border border-line bg-sand px-1.5">Space</kbd> mulai/jeda · <kbd className="rounded border border-line bg-sand px-1.5">N</kbd> selesai subtes ·{' '}
          <kbd className="rounded border border-line bg-sand px-1.5">F</kbd> flag · <kbd className="rounded border border-line bg-sand px-1.5">R</kbd> reset
        </p>

        {finished && (
          <div className="mt-5 rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-3">
              <CheckCheck className="text-safe" size={20} />
              <div className="flex-1">
                <p className="text-sm font-semibold">
                  Durasi: <span className="tnum">{durationMin}</span> menit · sisa <span className="tnum">{Math.max(0, 100 - durationMin)}</span> menit
                </p>
                <p className="text-xs text-ink2">
                  {durationMin <= 92 ? 'Target ≤ 92 menit tercapai.' : 'Di atas target 92 menit — latih Speed Drill & disiplin SKIP & FLAG.'} {flags.length} soal di-flag.
                </p>
              </div>
              <Link
                href="/tryouts"
                onClick={() => setPending(durationMin)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
              >
                <ClipboardPen size={14} /> Catat ke Try Out Logger
              </Link>
            </div>
          </div>
        )}
      </Card>

      <div className="space-y-5">
        {showCfg && (
          <Card className="p-5">
            <h3 className="text-sm font-semibold">Urutan & Durasi</h3>
            <p className="mt-0.5 text-xs text-ink2">Total harus 100 menit. {started && 'Reset dulu untuk mengubah.'}</p>
            <ul className="mt-3 space-y-2">
              {order.map((k, i) => (
                <li key={k} className="flex items-center gap-2">
                  <span className="h-6 w-1.5 rounded-full" style={{ background: COLORS[k] }} />
                  <span className="w-10 text-sm font-semibold">{k}</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    disabled={started}
                    value={minutes[k]}
                    onChange={(e) => setMinutes(k, Number(e.target.value))}
                    className={clsx(inputCls, 'tnum w-16 py-1')}
                  />
                  <span className="text-xs text-ink3">mnt</span>
                  <div className="ml-auto flex">
                    <button disabled={started || i === 0} onClick={() => move(i, -1)} className="rounded p-1 hover:bg-sand disabled:opacity-30" aria-label="Naik">
                      <ArrowUp size={14} />
                    </button>
                    <button disabled={started || i === order.length - 1} onClick={() => move(i, 1)} className="rounded p-1 hover:bg-sand disabled:opacity-30" aria-label="Turun">
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </li>
              ))}
              <li className="flex items-center gap-2">
                <span className="h-6 w-1.5 rounded-full" style={{ background: COLORS.REVIEW }} />
                <span className="w-10 text-sm font-semibold">Review</span>
                <input
                  type="number"
                  min={1}
                  disabled={started}
                  value={minutes.REVIEW}
                  onChange={(e) => setMinutes('REVIEW', Number(e.target.value))}
                  className={clsx(inputCls, 'tnum w-16 py-1')}
                />
                <span className="text-xs text-ink3">mnt</span>
              </li>
            </ul>
            <p className={clsx('tnum mt-3 text-xs', minutesSum === 100 ? 'text-safe' : 'text-warn')}>Total {minutesSum} menit {minutesSum !== 100 && '(disarankan 100)'}</p>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={started}
                onClick={() => {
                  setOrder(['TIU', 'TWK', 'TKP']);
                  setMinutes('TIU', 35);
                  setMinutes('TWK', 25);
                  setMinutes('TKP', 33);
                  setMinutes('REVIEW', 7);
                }}
              >
                Default
              </Button>
              <Button size="sm" variant="ghost" disabled={started} onClick={() => setOrder(['TKP', 'TWK', 'TIU'])}>
                TKP dulu
              </Button>
            </div>
          </Card>
        )}

        <Card className="p-5">
          <h3 className="text-sm font-semibold">Catatan Pacing</h3>
          {splits.length === 0 ? (
            <p className="mt-2 text-xs text-ink3">Tandai selesai tiap subtes (tombol / N) untuk membandingkan waktu aktual dengan rencana.</p>
          ) : (
            <table className="mt-3 w-full text-xs">
              <thead className="text-ink3">
                <tr>
                  <th className="pb-1 text-left font-medium">Subtes</th>
                  <th className="pb-1 text-right font-medium">Rencana</th>
                  <th className="pb-1 text-right font-medium">Aktual</th>
                  <th className="pb-1 text-right font-medium">Selisih</th>
                </tr>
              </thead>
              <tbody>
                {splits.map((s, i) => {
                  const prev = i === 0 ? 0 : splits[i - 1];
                  const actual = s - prev;
                  const diff = actual - phases[i].ms;
                  return (
                    <tr key={i} className="border-t border-line">
                      <td className="py-1.5 font-semibold">{phases[i].label}</td>
                      <td className="tnum py-1.5 text-right">{formatClock(phases[i].ms)}</td>
                      <td className="tnum py-1.5 text-right">{formatClock(actual)}</td>
                      <td className={clsx('tnum py-1.5 text-right font-semibold', diff > 0 ? 'text-risk' : 'text-safe')}>
                        {diff > 0 ? '+' : '−'}
                        {formatClock(Math.abs(diff))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {flags.length > 0 && (
            <p className="mt-3 text-xs text-ink2">
              Flag: {flags.map((f) => formatClock(f)).join(' · ')}
            </p>
          )}
        </Card>

        <Card className="p-5">
          <Field label="Strategi">
            <p className="text-xs leading-relaxed text-ink2">
              Soal buntu &gt; 60 detik → <b>SKIP & FLAG</b>. Jangan menebak buta soal figural; kembali di fase Review. Jika selesai lebih cepat, sisa waktu otomatis menjadi bonus Review.
            </p>
          </Field>
        </Card>
      </div>
    </div>
  );
}
