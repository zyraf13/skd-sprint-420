'use client';

import { AlertTriangle, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, LocateFixed } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Tabs } from '@/components/ui/Tabs';
import { DayDetails, DayCard, ModeBadge } from '@/components/roadmap/DayCard';
import { RescheduleModal } from '@/components/roadmap/RescheduleModal';
import { WeekBoard } from '@/components/roadmap/WeekBoard';
import { longDate, todayISO } from '@/lib/date';
import { getFocusDay, isMissed } from '@/lib/roadmap';
import { useStudyStore } from '@/store/useStudyStore';

export default function RoadmapPage() {
  const schedule = useStudyStore((s) => s.schedule);
  const today = todayISO();
  const focus = getFocusDay(schedule, today);
  const [view, setView] = useState<'today' | 'board'>('today');
  const [selected, setSelected] = useState<number | null>(null);
  const [resched, setResched] = useState(false);

  const current = schedule.find((d) => d.dayNumber === (selected ?? focus.dayNumber)) ?? focus;
  const missed = schedule.filter((d) => isMissed(d, today));
  const done = schedule.filter((d) => d.completed).length;
  const upcoming = schedule.filter((d) => d.dayNumber > current.dayNumber).slice(0, 3);
  const before = new Date(`${today}T00:00:00`) < new Date(`${schedule[0].date}T00:00:00`);

  return (
    <div>
      <PageHeader
        eyebrow="Kurikulum 28 Hari"
        icon={<CalendarDays size={20} />}
        title="Roadmap 28 Hari"
        subtitle="Ritme Tes → Bedah → Tambal · 1–28 Januari 2027 · 10× Try Out"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              layoutId="roadmap-view"
              value={view}
              onChange={setView}
              tabs={[
                { id: 'today', label: 'Fokus Hari Ini' },
                { id: 'board', label: 'Papan 4 Minggu' },
              ]}
            />
            <Button onClick={() => setResched(true)}>
              <CalendarClock size={16} /> Geser Jadwal
            </Button>
          </div>
        }
      />

      <Card className="mb-5 flex items-center gap-4 p-4">
        <ProgressRing value={done / schedule.length} size={64} stroke={6}>
          <span className="tnum text-xs font-bold">{Math.round((done / schedule.length) * 100)}%</span>
        </ProgressRing>
        <div className="flex-1">
          <p className="text-sm font-semibold">
            {done} dari {schedule.length} hari selesai
          </p>
          <p className="text-xs text-ink2">
            {before ? 'Program dimulai Jumat, 1 Januari 2027. Kamu bisa mulai berlatih lebih awal.' : longDate(today)}
          </p>
        </div>
        <div className="hidden gap-1 sm:flex">
          {schedule.map((d) => (
            <span
              key={d.dayNumber}
              title={`Hari ${d.dayNumber}: ${d.title}`}
              className={`h-6 w-1.5 rounded-full ${d.completed ? 'bg-safe' : isMissed(d, today) ? 'bg-risk' : d.mode === 'TRY_OUT' ? 'bg-accent/40' : 'bg-line'}`}
            />
          ))}
        </div>
      </Card>

      {missed.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-risk/25 bg-risk-bg px-4 py-3 text-sm text-risk">
          <AlertTriangle size={18} />
          <p className="flex-1">
            <b>{missed.length} hari terlewat</b> (Hari {missed.map((m) => m.dayNumber).join(', ')}). Geser jadwal agar urutan Tes → Bedah tetap utuh.
          </p>
          <Button size="sm" variant="danger" onClick={() => setResched(true)}>
            Geser sekarang
          </Button>
        </div>
      )}

      {view === 'today' ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <Button variant="secondary" size="sm" disabled={current.dayNumber <= 1} onClick={() => setSelected(current.dayNumber - 1)} aria-label="Hari sebelumnya">
                  <ChevronLeft size={16} />
                </Button>
                <Button variant="secondary" size="sm" disabled={current.dayNumber >= schedule.length} onClick={() => setSelected(current.dayNumber + 1)} aria-label="Hari berikutnya">
                  <ChevronRight size={16} />
                </Button>
              </div>
              {current.dayNumber !== focus.dayNumber && (
                <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
                  <LocateFixed size={14} /> Ke hari fokus
                </Button>
              )}
            </div>
            <Card className="p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <ModeBadge mode={current.mode} />
                {current.date === today && <Badge tone="navy">Hari ini</Badge>}
                {isMissed(current, today) && <Badge tone="risk">Terlewat</Badge>}
                {current.subtests.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
                <span className="ml-auto text-xs text-ink3">
                  Hari {current.dayNumber} · {current.dayLabel} · Minggu {current.week}
                </span>
              </div>
              <h2 className="mb-4 text-xl font-bold tracking-tight">{current.title}</h2>
              <DayDetails key={current.dayNumber} day={current} />
            </Card>
          </div>
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink3">Berikutnya</p>
            <div className="space-y-3">
              {upcoming.length === 0 && <p className="text-sm text-ink3">Ini hari terakhir program. Semangat!</p>}
              {upcoming.map((d) => (
                <DayCard key={d.dayNumber} day={d} today={today} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <WeekBoard today={today} initialWeek={current.week} />
      )}

      <RescheduleModal
        key={String(resched)}
        open={resched}
        onClose={() => setResched(false)}
        defaultFrom={(missed[0] ?? schedule.find((d) => !d.completed) ?? schedule[0]).dayNumber}
      />
    </div>
  );
}
