'use client';

import clsx from 'clsx';
import { Flag, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { formatClock } from '@/lib/date';
import { beep } from '@/lib/sound';
import { useClock, useHotkeys } from '@/lib/useClock';
import { useClockStore } from '@/store/useClockStore';

const SEGMENTS = [
  { key: 'konsep', label: 'Konsep', min: 25, kind: 'work' as const },
  { key: 'jeda1', label: 'Jeda', min: 5, kind: 'break' as const },
  { key: 'latihan', label: 'Latihan Soal', min: 50, kind: 'work' as const },
  { key: 'jeda2', label: 'Jeda', min: 5, kind: 'break' as const },
  { key: 'errorlog', label: 'Error Log', min: 25, kind: 'work' as const },
];
const TOTAL_MS = SEGMENTS.reduce((a, s) => a + s.min, 0) * 60000;

export function StudyBlockTimer() {
  const { elapsedMs, running } = useClock('study');
  const toggle = useClockStore((s) => s.toggleClock);
  const pause = useClockStore((s) => s.pauseClock);
  const seek = useClockStore((s) => s.seekClock);
  const reset = useClockStore((s) => s.resetClock);
  const soundOn = useClockStore((s) => s.soundOn);
  const setSound = useClockStore((s) => s.setSound);
  const flags = useClockStore((s) => s.studyFlags);
  const addFlag = useClockStore((s) => s.addStudyFlag);
  const clearFlags = useClockStore((s) => s.clearStudyFlags);
  const [notice, setNotice] = useState<string | null>(null);

  const done = elapsedMs >= TOTAL_MS;
  const clamped = Math.min(elapsedMs, TOTAL_MS);

  // posisi segmen
  let acc = 0;
  let idx = SEGMENTS.length - 1;
  let segStart = 0;
  for (let i = 0; i < SEGMENTS.length; i++) {
    const len = SEGMENTS[i].min * 60000;
    if (clamped < acc + len) {
      idx = i;
      segStart = acc;
      break;
    }
    acc += len;
    segStart = acc - len;
  }
  const seg = SEGMENTS[idx];
  const segLen = seg.min * 60000;
  const segRemaining = done ? 0 : segLen - (clamped - segStart);

  // auto-stop & bunyi pergantian segmen
  const prevIdx = useRef(idx);
  useEffect(() => {
    if (done && running) {
      pause('study');
      seek('study', TOTAL_MS);
      if (soundOn) beep(660, 220, 3);
      setNotice('Selesai! Satu siklus 110 menit tuntas 🎉');
    }
  }, [done, running, pause, seek, soundOn]);
  useEffect(() => {
    if (idx > prevIdx.current && !done) {
      const next = SEGMENTS[idx];
      if (soundOn) beep(next.kind === 'break' ? 520 : 880, 200, 2);
      setNotice(next.kind === 'break' ? 'Jeda 5 menit — berdiri, minum, lepas mata dari layar.' : `Mulai blok ${next.label}.`);
    }
    prevIdx.current = idx;
  }, [idx, done, soundOn]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const doToggle = () => {
    if (done) return;
    toggle('study');
  };
  const doReset = () => {
    reset('study');
    clearFlags();
    setNotice(null);
  };
  const doFlag = () => addFlag(elapsedMs);
  const skip = () => {
    const end = segStart + segLen;
    seek('study', Math.min(TOTAL_MS, end));
  };

  useHotkeys({ Space: doToggle, R: doReset, F: doFlag });

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="relative overflow-hidden p-6 lg:col-span-2">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-accent via-indigo-500 to-teal" />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={seg.kind === 'break' ? 'teal' : 'navy'}>{done ? 'Selesai' : seg.kind === 'break' ? 'Jeda' : 'Fokus'}</Badge>
          <span className="text-sm font-semibold">{done ? 'Siklus tuntas' : seg.label}</span>
          <button onClick={() => setSound(!soundOn)} className="ml-auto rounded-md p-1.5 text-ink2 hover:bg-sand" aria-label="Sound cue" title="Sound cue">
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>

        <div className="my-8 text-center">
          <div className={clsx('tnum text-[64px] font-semibold leading-none sm:text-[88px]', seg.kind === 'break' && !done ? 'text-teal' : 'text-ink')}>
            {formatClock(segRemaining)}
          </div>
          <p className="mt-2 text-xs text-ink3">
            sisa segmen · total terpakai <span className="tnum">{formatClock(clamped)}</span> / <span className="tnum">{formatClock(TOTAL_MS)}</span>
          </p>
        </div>

        {/* progress tersegmentasi */}
        <div className="flex h-3 gap-1">
          {SEGMENTS.map((s, i) => {
            const len = s.min * 60000;
            const start = SEGMENTS.slice(0, i).reduce((a, x) => a + x.min * 60000, 0);
            const fill = Math.max(0, Math.min(1, (clamped - start) / len));
            return (
              <div key={i} className="relative overflow-hidden rounded-full bg-sand" style={{ flex: s.min }}>
                <div className={clsx('absolute inset-y-0 left-0 rounded-full', s.kind === 'break' ? 'bg-teal' : 'bg-accent')} style={{ width: `${fill * 100}%` }} />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-1 text-[10px] text-ink3">
          {SEGMENTS.map((s, i) => (
            <div
              key={i}
              title={`${s.label} ${s.min} menit`}
              style={{ flex: s.min }}
              className={clsx('truncate text-center', i === idx && !done && 'font-semibold text-ink')}
            >
              {s.kind === 'break' ? `${s.min}m` : `${s.label} ${s.min}m`}
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="lg" onClick={doToggle} disabled={done} className="min-w-36">
            {running ? <Pause size={18} /> : <Play size={18} />}
            {running ? 'Jeda' : elapsedMs > 0 ? 'Lanjut' : 'Mulai'}
          </Button>
          <Button size="lg" onClick={skip} disabled={done}>
            <SkipForward size={18} /> Lewati segmen
          </Button>
          <Button size="lg" onClick={doFlag}>
            <Flag size={18} /> Flag{flags.length > 0 && <span className="tnum">({flags.length})</span>}
          </Button>
          <Button size="lg" variant="ghost" onClick={doReset}>
            <RotateCcw size={18} /> Reset
          </Button>
        </div>
        {notice && <p className="mt-5 rounded-lg bg-accent-soft px-3 py-2 text-center text-sm text-accent">{notice}</p>}
        <p className="mt-4 text-center text-[11px] text-ink3">
          <kbd className="rounded border border-line bg-sand px-1.5">Space</kbd> mulai/jeda · <kbd className="rounded border border-line bg-sand px-1.5">R</kbd> reset ·{' '}
          <kbd className="rounded border border-line bg-sand px-1.5">F</kbd> flag
        </p>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold">Alur 110 menit</h3>
        <ol className="mt-3 space-y-2">
          {SEGMENTS.map((s, i) => (
            <li
              key={i}
              className={clsx(
                'flex items-center gap-3 rounded-lg border px-3 py-2 text-sm',
                i === idx && !done ? 'border-accent bg-accent-soft' : 'border-line',
                (i < idx || done) && 'opacity-60',
              )}
            >
              <span className="tnum text-xs text-ink3">{String(i + 1).padStart(2, '0')}</span>
              <span className="flex-1">{s.label}</span>
              <span className="tnum text-xs text-ink2">{s.min}m</span>
            </li>
          ))}
        </ol>
        <div className="mt-5">
          <p className="text-xs font-semibold text-ink2">Flag ({flags.length})</p>
          <p className="mt-1 text-xs text-ink3">Tandai momen penting (soal sulit, ide trik) untuk dibahas di blok Error Log.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {flags.map((f, i) => (
              <span key={i} className="tnum rounded-md bg-warn-bg px-2 py-0.5 text-xs text-warn">
                @{formatClock(f)}
              </span>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
