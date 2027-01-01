'use client';

import { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import Link from 'next/link';
import type { ErrorLogItem, MistakeCode } from '@/types/study';
import { Card, CardHeader } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/Tabs';

export const CODE_META: Record<MistakeCode, { label: string; color: string; hint: string }> = {
  K: { label: 'Konsep', color: '#1E3A8A', hint: 'belum paham rumus/teori' },
  C: { label: 'Ceroboh', color: '#D97706', hint: 'salah hitung / tidak baca kata kecuali' },
  W: { label: 'Waktu / Asal', color: '#DC2626', hint: 'menebak karena panik / kehabisan waktu' },
  T: { label: 'TKP Rendah', color: '#0F766E', hint: 'skor 1 atau 2' },
};
export const CODES: MistakeCode[] = ['K', 'C', 'W', 'T'];

export function MistakeDonut({ errors }: { errors: ErrorLogItem[] }) {
  const [range, setRange] = useState<'all' | 'week'>('all');

  const { counts, total } = useMemo(() => {
    const since = Date.now() - 7 * 86400000;
    const list = range === 'week' ? errors.filter((e) => new Date(e.createdAt).getTime() >= since) : errors;
    const counts = { K: 0, C: 0, W: 0, T: 0 } as Record<MistakeCode, number>;
    list.forEach((e) => (counts[e.mistakeCode] += 1));
    return { counts, total: list.length };
  }, [errors, range]);

  const data = CODES.map((c) => ({ code: c, value: counts[c] })).filter((d) => d.value > 0);
  const top = CODES.reduce((a, b) => (counts[b] > counts[a] ? b : a), 'K' as MistakeCode);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Radar 4 Kesalahan"
        subtitle="Pembocor skor terbesar"
        action={
          <Tabs
            layoutId="mistake-range"
            value={range}
            onChange={setRange}
            tabs={[
              { id: 'all', label: 'Semua' },
              { id: 'week', label: '7 hari' },
            ]}
          />
        }
      />
      <div className="flex flex-1 flex-col items-center gap-4 px-5 pb-5 pt-3 sm:flex-row">
        {total === 0 ? (
          <div className="flex h-44 w-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-ink">Belum ada kesalahan tercatat</p>
            <p className="mt-1 text-xs text-ink2">Catat soal salah di Error Log untuk melihat distribusi K/C/W/T.</p>
            <Link href="/error-log" className="mt-3 text-xs font-semibold text-accent hover:underline">
              Buka Error Log →
            </Link>
          </div>
        ) : (
          <>
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data} dataKey="value" nameKey="code" innerRadius={52} outerRadius={78} paddingAngle={2} stroke="rgb(var(--c-surface))" strokeWidth={2}>
                    {data.map((d) => (
                      <Cell key={d.code} fill={CODE_META[d.code].color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v} soal`, `${n} — ${CODE_META[n as MistakeCode].label}`]} contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-ink))', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="tnum text-2xl font-bold">{total}</span>
                <span className="text-[10px] uppercase tracking-wide text-ink3">salah</span>
              </div>
            </div>
            <ul className="w-full flex-1 space-y-2">
              {CODES.map((c) => (
                <li key={c} className="flex items-center gap-2 text-sm">
                  <span className="tnum flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: CODE_META[c].color }}>
                    {c}
                  </span>
                  <span className="flex-1 text-ink2">{CODE_META[c].label}</span>
                  <span className="tnum font-semibold">{counts[c]}</span>
                  <span className="tnum w-10 text-right text-xs text-ink3">{Math.round((counts[c] / total) * 100)}%</span>
                </li>
              ))}
              <li className="rounded-lg bg-warn-bg px-3 py-2 text-xs text-warn">
                Pembocor terbesar: <b className="tnum">{top}</b> — {CODE_META[top].label} ({CODE_META[top].hint})
              </li>
            </ul>
          </>
        )}
      </div>
    </Card>
  );
}
