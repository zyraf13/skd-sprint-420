'use client';

import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TargetConfig, TryoutRecord } from '@/types/study';
import { Card, CardHeader } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/Tabs';
import { DEFAULT_TARGETS, MAX_SCORE, PG, shortName } from '@/lib/diagnostic';
import { shortDate } from '@/lib/date';

type Metric = 'total' | 'twk' | 'tiu' | 'tkp';

const MIN_Y: Record<Metric, number> = { total: 250, twk: 50, tiu: 60, tkp: 150 };
const MAX_Y: Record<Metric, number> = { total: 550, twk: MAX_SCORE.TWK, tiu: MAX_SCORE.TIU, tkp: MAX_SCORE.TKP };

const NAVY = '#1E3A8A';
const STONE = '#78716C';

interface Row {
  label: string;
  fullName: string;
  date: string;
  type: 'NEW' | 'REPEAT';
  value: number;
  newVal: number | null;
  repeatVal: number | null;
}

interface DotProps {
  cx?: number;
  cy?: number;
  value?: number | null;
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="font-semibold text-ink">{r.fullName}</p>
      <p className="text-ink3">{shortDate(r.date)}</p>
      <p className="mt-1 tnum text-base font-semibold text-ink">{r.value}</p>
      <p className={r.type === 'NEW' ? 'text-accent' : 'text-ink2'}>{r.type === 'NEW' ? 'Paket Baru' : 'Pengulangan (bias ingatan)'}</p>
    </div>
  );
}

export function ScoreTrendChart({ tryouts, targets = DEFAULT_TARGETS }: { tryouts: TryoutRecord[]; targets?: TargetConfig }) {
  const [metric, setMetric] = useState<Metric>('total');

  const data = useMemo<Row[]>(() => {
    return [...tryouts]
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .flatMap((t) => {
        const v = metric === 'total' ? t.total : t[metric];
        if (v === null) return [];
        return [
          {
            label: shortName(t.packageName),
            fullName: t.packageName,
            date: t.date,
            type: t.attemptType,
            value: v,
            newVal: t.attemptType === 'NEW' ? v : null,
            repeatVal: t.attemptType === 'REPEAT' ? v : null,
          },
        ];
      });
  }, [tryouts, metric]);

  const pg = metric === 'total' ? null : PG[metric.toUpperCase() as 'TWK'];
  const target = metric === 'total' ? targets.total : targets[metric];
  const highest = data.reduce((m, r) => Math.max(m, r.value), 0);
  const lowest = data.reduce((m, r) => Math.min(m, r.value), MIN_Y[metric]);
  const yMin = Math.max(0, Math.min(MIN_Y[metric], Math.floor((lowest - 15) / 10) * 10));
  const yMax = Math.min(MAX_Y[metric], Math.max(target + 25, highest + 20, metric === 'total' ? 450 : target + 15));

  return (
    <Card>
      <CardHeader
        title="Tren Skor"
        subtitle="Garis solid = Paket Baru · putus-putus & titik kosong = Pengulangan (tidak bias rata-rata)"
        action={
          <Tabs
            layoutId="trend-tabs"
            value={metric}
            onChange={setMetric}
            tabs={[
              { id: 'total', label: 'Total' },
              { id: 'twk', label: 'TWK' },
              { id: 'tiu', label: 'TIU' },
              { id: 'tkp', label: 'TKP' },
            ]}
          />
        }
      />
      <div className="h-72 px-2 pb-4 pt-4 sm:px-4">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-ink3">Belum ada data skor untuk metrik ini.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid stroke="rgb(var(--c-line))" strokeOpacity={0.6} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'rgb(var(--c-ink2))' }} tickLine={false} axisLine={{ stroke: 'rgb(var(--c-line))' }} />
              <YAxis
                domain={[yMin, yMax]}
                tick={{ fontSize: 11, fill: 'rgb(var(--c-ink2))', fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip content={(p) => <TrendTooltip {...(p as unknown as { active?: boolean; payload?: { payload: Row }[] })} />} />
              <Legend
                verticalAlign="top"
                align="right"
                height={28}
                iconType="plainline"
                formatter={(v) => <span className="text-xs text-ink2">{v}</span>}
              />
              <ReferenceLine y={target} stroke="#0F766E" strokeDasharray="2 3" label={{ value: `Target ${target}`, position: 'insideTopRight', fontSize: 10, fill: '#0F766E' }} />
              {pg !== null && (
                <ReferenceLine y={pg} stroke="#DC2626" strokeDasharray="2 3" label={{ value: `PG ${pg}`, position: 'insideBottomRight', fontSize: 10, fill: '#DC2626' }} />
              )}
              <Line
                name="Paket Baru"
                type="monotone"
                dataKey="newVal"
                stroke={NAVY}
                strokeWidth={2.5}
                connectNulls
                dot={{ r: 5, fill: NAVY, stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 7 }}
                isAnimationActive
              />
              <Line
                name="Pengulangan"
                type="monotone"
                dataKey="repeatVal"
                stroke={STONE}
                strokeWidth={2}
                strokeDasharray="5 4"
                connectNulls
                dot={(p: DotProps) =>
                  p.value === null || p.value === undefined || p.cx === undefined ? (
                    <g key={`${p.cx}-${p.cy}`} />
                  ) : (
                    <circle key={`${p.cx}-${p.cy}`} cx={p.cx} cy={p.cy} r={5} fill="#fff" stroke={STONE} strokeWidth={2} />
                  )
                }
                activeDot={{ r: 7, fill: '#fff', stroke: STONE, strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
