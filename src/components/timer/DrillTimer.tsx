'use client';

import clsx from 'clsx';
import { CheckCircle2, Flag, Pause, Play, RotateCcw, Save, SkipForward, StopCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Tabs } from '@/components/ui/Tabs';
import { beep } from '@/lib/sound';
import { useClock, useHotkeys } from '@/lib/useClock';
import { DRILL_PRESETS, useClockStore, type DrillPresetKey } from '@/store/useClockStore';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';

export function DrillTimer() {
  const drill = useClockStore((s) => s.drill);
  const setDrill = useClockStore((s) => s.setDrill);
  const resetDrill = useClockStore((s) => s.resetDrill);
  const restart = useClockStore((s) => s.restartClock);
  const toggle = useClockStore((s) => s.toggleClock);
  const pause = useClockStore((s) => s.pauseClock);
  const resetClock = useClockStore((s) => s.resetClock);
  const soundOn = useClockStore((s) => s.soundOn);
  const addSession = useStudyStore((s) => s.addDrillSession);
  const { elapsedMs, running } = useClock('drill-q');

  const limit = DRILL_PRESETS[drill.preset].sec;
  const sec = elapsedMs / 1000;
  const over = sec > limit;
  const qNo = drill.times.length + 1;

  const alerted = useRef(false);
  useEffect(() => {
    if (!drill.active || !running) return;
    if (over && !alerted.current) {
      alerted.current = true;
      if (soundOn) beep(330, 140, 2);
    }
    if (!over) alerted.current = false;
  }, [over, drill.active, running, soundOn]);

  const begin = () => {
    setDrill({ active: true, finished: false });
    restart('drill-q');
    alerted.current = false;
  };

  const record = (skipped: boolean) => {
    if (!drill.active || drill.finished) return;
    const t = Math.round(sec * 10) / 10;
    setDrill({
      times: [...drill.times, t],
      skips: drill.skips + (skipped ? 1 : 0),
      overtime: drill.overtime + (over && !skipped ? 1 : 0),
    });
    restart('drill-q');
    alerted.current = false;
  };

  const startPause = () => {
    if (drill.finished) return;
    if (!drill.active) begin();
    else toggle('drill-q');
  };

  const finish = () => {
    if (!drill.active) return;
    pause('drill-q');
    setDrill({ finished: true, active: false });
  };

  const doReset = () => {
    resetDrill();
    resetClock('drill-q');
  };

  useHotkeys({ Space: startPause, R: doReset, F: () => record(true), Enter: () => record(false), N: () => record(false) });

  const avg = drill.times.length ? drill.times.reduce((a, b) => a + b, 0) / drill.times.length : 0;
  const ratio = Math.min(1, sec / limit);
  const ringColor = over ? '#DC2626' : ratio > 0.8 ? '#D97706' : '#1E3A8A';

  const save = () => {
    addSession({
      kind: 'SPEED_DRILL',
      label: `Speed Drill ${DRILL_PRESETS[drill.preset].label} (${limit} dtk)`,
      questions: drill.times.length,
      avgSec: Math.round(avg * 10) / 10,
      skips: drill.skips,
      overtime: drill.overtime,
    });
    setDrill({ saved: true });
    toast('Sesi speed drill tersimpan.', 'success');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="relative overflow-hidden p-6 lg:col-span-2">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            layoutId="drill-preset"
            value={drill.preset}
            onChange={(p: DrillPresetKey) => {
              if (!drill.active) setDrill({ preset: p });
            }}
            tabs={(Object.keys(DRILL_PRESETS) as DrillPresetKey[]).map((k) => ({
              id: k,
              label: `${DRILL_PRESETS[k].label} · ${DRILL_PRESETS[k].sec}s`,
            }))}
          />
          <Badge tone="navy">
            Soal <span className="tnum">{drill.finished ? drill.times.length : qNo}</span>
          </Badge>
        </div>
        {drill.active && <p className="mt-1 text-[11px] text-ink3">Preset terkunci selama sesi berjalan.</p>}

        <div className="my-8 flex flex-col items-center">
          <div className={clsx('rounded-full', over && drill.active && 'pulse-risk')}>
            <ProgressRing value={ratio} size={220} stroke={12} color={ringColor}>
              <div className="text-center">
                <div className={clsx('tnum text-5xl font-semibold', over ? 'text-risk' : 'text-ink')}>{Math.floor(sec)}</div>
                <div className="tnum text-xs text-ink3">/ {limit} detik</div>
              </div>
            </ProgressRing>
          </div>
          <div className="mt-5 h-12">
            {over && drill.active && !drill.finished ? (
              <div className="rounded-xl border border-risk/30 bg-risk-bg px-5 py-2.5 text-center text-sm font-bold tracking-wide text-risk">
                SKIP &amp; FLAG — lanjut ke soal berikutnya <span className="ml-1 text-xs font-medium">(tekan F)</span>
              </div>
            ) : drill.active ? (
              <p className="text-sm text-ink2">{running ? 'Kerjakan… jangan terjebak di 1 nomor.' : 'Dijeda.'}</p>
            ) : (
              <p className="text-sm text-ink2">{drill.finished ? 'Sesi selesai.' : 'Tekan Mulai untuk memulai soal 1.'}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" size="lg" className="min-w-36" onClick={startPause} disabled={drill.finished}>
            {drill.active && running ? <Pause size={18} /> : <Play size={18} />}
            {!drill.active ? 'Mulai' : running ? 'Jeda' : 'Lanjut'}
          </Button>
          <Button size="lg" onClick={() => record(false)} disabled={!drill.active}>
            <SkipForward size={18} /> Soal selesai
          </Button>
          <Button size="lg" onClick={() => record(true)} disabled={!drill.active}>
            <Flag size={18} /> Skip &amp; Flag
          </Button>
          <Button size="lg" variant="ghost" onClick={finish} disabled={!drill.active}>
            <StopCircle size={18} /> Akhiri
          </Button>
          <Button size="lg" variant="ghost" onClick={doReset}>
            <RotateCcw size={18} /> Reset
          </Button>
        </div>
        <p className="mt-4 text-center text-[11px] text-ink3">
          <kbd className="rounded border border-line bg-sand px-1.5">Space</kbd> mulai/jeda · <kbd className="rounded border border-line bg-sand px-1.5">Enter</kbd> soal selesai ·{' '}
          <kbd className="rounded border border-line bg-sand px-1.5">F</kbd> skip &amp; flag · <kbd className="rounded border border-line bg-sand px-1.5">R</kbd> reset
        </p>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold">Statistik Sesi</h3>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          <Stat label="Soal dikerjakan" value={String(drill.times.length)} />
          <Stat label="Rata-rata detik/soal" value={drill.times.length ? avg.toFixed(1) : '—'} tone={avg > limit ? 'risk' : 'safe'} />
          <Stat label="Skip & Flag" value={String(drill.skips)} tone={drill.skips > 0 ? 'warn' : undefined} />
          <Stat label="Lewat batas" value={String(drill.overtime)} tone={drill.overtime > 0 ? 'risk' : undefined} />
        </dl>
        {drill.times.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-ink2">Waktu per soal</p>
            <div className="flex h-16 items-end gap-1">
              {drill.times.map((t, i) => (
                <div key={i} className="flex-1" title={`Soal ${i + 1}: ${t}s`}>
                  <div className={clsx('w-full rounded-t', t > limit ? 'bg-risk' : 'bg-accent')} style={{ height: `${Math.min(100, (t / (limit * 1.5)) * 100)}%` }} />
                </div>
              ))}
            </div>
          </div>
        )}
        {drill.finished && drill.times.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="flex items-center gap-1.5 text-xs text-safe">
              <CheckCircle2 size={14} /> Rata-rata {avg.toFixed(1)} dtk/soal · {drill.skips} skip
            </p>
            <Button size="sm" variant="primary" className="w-full" onClick={save} disabled={drill.saved}>
              <Save size={14} /> {drill.saved ? 'Tersimpan' : 'Simpan sesi'}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'safe' | 'warn' | 'risk' }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <dt className="text-[11px] text-ink2">{label}</dt>
      <dd className={clsx('tnum mt-1 text-2xl font-bold', tone === 'risk' && 'text-risk', tone === 'warn' && 'text-warn', tone === 'safe' && 'text-safe')}>{value}</dd>
    </div>
  );
}
