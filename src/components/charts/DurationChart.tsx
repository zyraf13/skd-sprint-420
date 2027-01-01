'use client';

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TryoutRecord } from '@/types/study';
import { Card, CardHeader } from '@/components/ui/primitives';
import { MAX_DURATION, TARGET_DURATION, shortName } from '@/lib/diagnostic';

export function DurationChart({ tryouts }: { tryouts: TryoutRecord[] }) {
  const data = [...tryouts]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((t) => ({ label: shortName(t.packageName), minutes: t.durationMin, type: t.attemptType }));

  const color = (m: number) => (m >= MAX_DURATION ? '#DC2626' : m > TARGET_DURATION ? '#D97706' : '#059669');

  return (
    <Card>
      <CardHeader title="Pacing & Durasi" subtitle={`Target ≤ ${TARGET_DURATION} menit (sisa ≥ 8 menit) · batas ${MAX_DURATION} menit`} />
      <div className="h-64 px-2 pb-4 pt-4 sm:px-4">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-ink3">Belum ada data durasi.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 20, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid stroke="rgb(var(--c-line))" strokeOpacity={0.6} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'rgb(var(--c-ink2))' }} tickLine={false} axisLine={{ stroke: 'rgb(var(--c-line))' }} />
              <YAxis domain={[60, 114]} tick={{ fontSize: 11, fill: 'rgb(var(--c-ink2))', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={40} />
              <Tooltip cursor={{ fill: 'rgb(var(--c-sand))' }} formatter={(v) => [`${v} menit`, 'Durasi']} contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-ink))', fontSize: 12 }} />
              <ReferenceLine y={TARGET_DURATION} stroke="#059669" strokeDasharray="4 3" label={{ value: `Target ${TARGET_DURATION}`, position: 'insideBottomLeft', fontSize: 10, fill: '#059669' }} />
              <ReferenceLine y={MAX_DURATION} stroke="#DC2626" strokeDasharray="4 3" label={{ value: `Maks ${MAX_DURATION}`, position: 'insideTopRight', fontSize: 10, fill: '#DC2626' }} />
              <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {data.map((d, i) => (
                  <Cell key={i} fill={color(d.minutes)} fillOpacity={d.type === 'REPEAT' ? 0.55 : 1} />
                ))}
                <LabelList dataKey="minutes" position="top" offset={6} style={{ fontSize: 11, fill: 'rgb(var(--c-ink))', fontFamily: 'var(--font-mono)' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
