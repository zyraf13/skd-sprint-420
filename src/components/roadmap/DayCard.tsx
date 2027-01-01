'use client';

import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, ChevronDown, ClipboardList, Lightbulb, PartyPopper, Timer, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button } from '@/components/ui/primitives';
import { MODE_LABEL, WEEK_TARGETS } from '@/data/seedSchedule';
import { dayProgress, getBedahReminder, isMissed, weekProgress } from '@/lib/roadmap';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { DayMode, ScheduleDay } from '@/types/study';

const MODE_TONE: Record<DayMode, 'navy' | 'risk' | 'teal' | 'warn' | 'neutral'> = {
  MATERI_0: 'navy',
  TRY_OUT: 'risk',
  BEDAH_TAMBAL: 'teal',
  TAMBAL_FOKUS: 'warn',
  EVALUASI_RINGAN: 'neutral',
};

export function ModeBadge({ mode }: { mode: DayMode }) {
  return <Badge tone={MODE_TONE[mode]}>{MODE_LABEL[mode]}</Badge>;
}

function Checkbox({ checked, onChange, label, minutes }: { checked: boolean; onChange: () => void; label: string; minutes: number }) {
  return (
    <button
      onClick={onChange}
      role="checkbox"
      aria-checked={checked}
      className={clsx(
        'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
        checked ? 'border-safe/30 bg-safe-bg' : 'border-line bg-surface hover:bg-sand',
      )}
    >
      <span className={clsx('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', checked ? 'border-safe bg-safe' : 'border-ink3 bg-surface')}>
        <AnimatePresence>
          {checked && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 26 }}>
              <Check size={14} className="text-white" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className={clsx('flex-1 text-sm', checked ? 'text-ink2 line-through decoration-ink3/60' : 'text-ink')}>{label}</span>
      <span className="tnum text-xs text-ink3">{minutes}m</span>
    </button>
  );
}

export function DayDetails({ day }: { day: ScheduleDay }) {
  const schedule = useStudyStore((s) => s.schedule);
  const tryouts = useStudyStore((s) => s.tryouts);
  const errors = useStudyStore((s) => s.errors);
  const toggleBlock = useStudyStore((s) => s.toggleBlock);
  const completeAll = useStudyStore((s) => s.completeAllBlocks);
  const setCompleted = useStudyStore((s) => s.setDayCompleted);
  const [burst, setBurst] = useState(false);

  const reminder = getBedahReminder(day, schedule, tryouts, errors);
  const wk = weekProgress(schedule, day.week);
  const allDone = day.blocks.every((b) => b.completed);
  const isTO = day.mode === 'TRY_OUT';
  const linked = tryouts.find((t) => t.id === day.linkedTryoutId);

  const finish = () => {
    setCompleted(day.dayNumber, true);
    setBurst(true);
    setTimeout(() => setBurst(false), 1400);
    toast(`Hari ${day.dayNumber} selesai. Minggu ${day.week}: ${wk.done + 1}/${wk.total} hari.`, 'success');
  };

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-ink2">{day.description}</p>
      <div className="rounded-lg border border-line bg-sand/60 px-3 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink3">Target output</p>
        <p className="mt-0.5 text-sm font-medium text-ink">{day.targetOutput}</p>
      </div>

      {reminder && (
        <div
          className={clsx(
            'flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm',
            reminder.remaining > 0 || !reminder.tryout ? 'border-warn/30 bg-warn-bg text-warn' : 'border-safe/30 bg-safe-bg text-safe',
          )}
        >
          {reminder.remaining > 0 || !reminder.tryout ? <AlertTriangle size={17} className="mt-0.5 shrink-0" /> : <Check size={17} className="mt-0.5 shrink-0" />}
          <div className="flex-1">
            {!reminder.tryout ? (
              <p>
                Skor TO kemarin belum dicatat. <Link href="/tryouts" className="font-semibold underline">Catat di Try Out Logger</Link> agar jumlah soal salah bisa dihitung.
              </p>
            ) : reminder.remaining > 0 ? (
              <p>
                <b className="tnum">≈{reminder.remaining}</b> soal salah dari {reminder.tryout.packageName} belum dicatat ke Error Log
                (perkiraan {reminder.estimated}, tercatat {reminder.logged}).{' '}
                <Link href="/error-log" className="font-semibold underline">Catat sekarang</Link>
              </p>
            ) : (
              <p>Semua soal salah dari {reminder.tryout.packageName} sudah tercatat di Error Log ({reminder.logged}). 👏</p>
            )}
          </div>
        </div>
      )}

      {day.recommendations && day.recommendations.length > 0 && (
        <div className="rounded-lg border border-accent/15 bg-accent-soft px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Lightbulb size={14} /> Rekomendasi otomatis dari {day.recommendationSource}
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-ink">
            {day.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink2">{isTO ? 'Checklist Try Out' : '3 Blok Belajar'}</p>
        {day.blocks.map((b) => (
          <Checkbox key={b.id} checked={b.completed} label={b.label} minutes={b.durationMin} onChange={() => toggleBlock(day.dayNumber, b.id)} />
        ))}
        {!allDone && (
          <button onClick={() => completeAll(day.dayNumber)} className="text-xs font-medium text-accent hover:underline">
            Tandai semua blok selesai
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {isTO ? (
          <>
            <Link href="/timer?tab=cat" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium hover:bg-sand">
              <Timer size={14} /> Mulai CAT 100 menit
            </Link>
            <Link href="/tryouts" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium hover:bg-sand">
              <ClipboardList size={14} /> {linked ? `Terhubung: ${linked.total} poin` : 'Catat skor TO'}
            </Link>
          </>
        ) : (
          <>
            <Link href="/timer?tab=study" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium hover:bg-sand">
              <Timer size={14} /> Timer Blok Belajar
            </Link>
            <Link href="/error-log" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium hover:bg-sand">
              <ClipboardList size={14} /> Error Log
            </Link>
          </>
        )}
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <div className="mb-1.5 flex items-center justify-between text-xs text-ink2">
          <span className="font-medium">{WEEK_TARGETS[day.week].title}</span>
          <span className="tnum">
            {Math.min(wk.total, wk.done + (day.completed ? 0 : burst ? 1 : 0))}/{wk.total} hari
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-sand">
          <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${wk.ratio * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>
        <p className="mt-1.5 text-[11px] text-ink3">{WEEK_TARGETS[day.week].target}</p>
      </div>

      <div className="relative">
        {day.completed ? (
          <div className="flex items-center gap-3">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-safe-bg text-sm font-semibold text-safe"
            >
              <motion.span initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
                <PartyPopper size={18} />
              </motion.span>
              Hari {day.dayNumber} selesai
            </motion.div>
            <Button variant="ghost" size="sm" onClick={() => setCompleted(day.dayNumber, false)}>
              <Undo2 size={14} /> Batalkan
            </Button>
          </div>
        ) : (
          <Button variant="primary" size="lg" className="w-full" disabled={!allDone} onClick={finish}>
            <Check size={18} />
            {allDone ? 'Selesaikan Hari' : `Selesaikan Hari (${day.blocks.filter((b) => !b.completed).length} blok tersisa)`}
          </Button>
        )}
      </div>
    </div>
  );
}

const MODE_STRIPE: Record<DayMode, string> = {
  MATERI_0: 'border-l-4 border-l-accent',
  TRY_OUT: 'border-l-4 border-l-risk',
  BEDAH_TAMBAL: 'border-l-4 border-l-teal',
  TAMBAL_FOKUS: 'border-l-4 border-l-warn',
  EVALUASI_RINGAN: 'border-l-4 border-l-slate-400',
};

/** Kartu ringkas untuk Weekly Board (dapat dibuka) */
export function DayCard({ day, today, defaultOpen = false }: { day: ScheduleDay; today: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const progress = dayProgress(day);
  const isToday = day.date === today;
  const missed = isMissed(day, today);

  return (
    <motion.div
      layout
      className={clsx(
        'rounded-2xl border bg-surface/95 shadow-card backdrop-blur-sm transition-shadow hover:shadow-card-hover',
        MODE_STRIPE[day.mode],
        isToday ? 'border-accent ring-2 ring-accent/15' : missed ? 'border-risk/40' : 'border-line',
        day.completed && 'bg-safe-bg/40',
      )}
    >
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-3 p-3.5 text-left" aria-expanded={open}>
        <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-sand py-1.5">
          <span className="tnum text-lg font-bold leading-none">{day.dayNumber}</span>
          <span className="mt-0.5 text-[9px] uppercase text-ink3">hari</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <ModeBadge mode={day.mode} />
            {isToday && <Badge tone="navy">Hari ini</Badge>}
            {missed && <Badge tone="risk">Terlewat</Badge>}
            {day.completed && <Badge tone="safe">Selesai</Badge>}
          </div>
          <p className="mt-1 line-clamp-2 text-sm font-semibold text-ink">{day.title}</p>
          <p className="mt-0.5 text-xs text-ink3">
            {day.dayLabel} · {day.subtests.join(' · ')}
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand">
            <motion.div className="h-full bg-safe" animate={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <ChevronDown size={16} className={clsx('mt-1 shrink-0 text-ink3 transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="border-t border-line p-4">
              <DayDetails day={day} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
