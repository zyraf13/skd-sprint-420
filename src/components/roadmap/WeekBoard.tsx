'use client';

import { useState } from 'react';
import { Tabs } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/primitives';
import { WEEK_TARGETS } from '@/data/seedSchedule';
import { weekProgress } from '@/lib/roadmap';
import { useStudyStore } from '@/store/useStudyStore';
import { DayCard } from './DayCard';

export function WeekBoard({ today, initialWeek }: { today: string; initialWeek: 1 | 2 | 3 | 4 }) {
  const schedule = useStudyStore((s) => s.schedule);
  const [week, setWeek] = useState<1 | 2 | 3 | 4>(initialWeek);
  const days = schedule.filter((d) => d.week === week);
  const wp = weekProgress(schedule, week);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          layoutId="week-tabs"
          value={String(week) as '1' | '2' | '3' | '4'}
          onChange={(v) => setWeek(Number(v) as 1 | 2 | 3 | 4)}
          tabs={([1, 2, 3, 4] as const).map((w) => {
            const p = weekProgress(schedule, w);
            return {
              id: String(w) as '1' | '2' | '3' | '4',
              label: `Minggu ${w}`,
              badge: <span className="tnum text-[10px] text-ink3">{p.done}/{p.total}</span>,
            };
          })}
        />
        <Badge tone="navy">
          {wp.done}/{wp.total} hari selesai
        </Badge>
      </div>
      <div className="mb-4 rounded-xl border border-line bg-surface px-4 py-3">
        <p className="text-sm font-semibold">{WEEK_TARGETS[week].title}</p>
        <p className="text-xs text-ink2">{WEEK_TARGETS[week].target}</p>
      </div>
      <div className="grid items-start gap-3 md:grid-cols-2">
        {days.map((d) => (
          <DayCard key={d.dayNumber} day={d} today={today} />
        ))}
      </div>
    </div>
  );
}
