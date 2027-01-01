'use client';

import { AlertTriangle, CheckCircle2, Lightbulb, MinusCircle, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge, levelTone } from '@/components/ui/primitives';
import { DEFAULT_TARGETS, PG, SUBTESTS, diagnose, hasBreakdown, targetFor } from '@/lib/diagnostic';
import type { TargetConfig, TryoutRecord } from '@/types/study';
import clsx from 'clsx';

export function Delta({ value, className }: { value: number | null | undefined; className?: string }) {
  if (value === null || value === undefined) return <span className="text-ink3">—</span>;
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : MinusCircle;
  return (
    <span className={clsx('tnum inline-flex items-center gap-1 text-xs font-semibold', value > 0 ? 'text-safe' : value < 0 ? 'text-risk' : 'text-ink3', className)}>
      <Icon size={13} />
      {value > 0 ? '+' : ''}
      {value}
    </span>
  );
}

export function DiagnosticPanel({
  record,
  all,
  targets = DEFAULT_TARGETS,
  highlight = false,
}: {
  record: TryoutRecord;
  all: TryoutRecord[];
  targets?: TargetConfig;
  highlight?: boolean;
}) {
  const d = diagnose(record, all, targets);
  const Icon = d.tone === 'safe' ? CheckCircle2 : AlertTriangle;
  return (
    <div
      className={clsx(
        'rounded-xl border p-4',
        d.tone === 'safe' && 'border-safe/25 bg-safe-bg/50',
        d.tone === 'tight' && 'border-warn/25 bg-warn-bg/60',
        d.tone === 'fail' && 'border-risk/25 bg-risk-bg/60',
        highlight && 'ring-2 ring-accent/20',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Icon size={18} className={d.tone === 'safe' ? 'text-safe' : d.tone === 'tight' ? 'text-warn' : 'text-risk'} />
        <p className="text-sm font-semibold text-ink">Auto-Diagnostic · {d.headline}</p>
        {d.deltaTotal !== null && (
          <span className="ml-auto flex items-center gap-1.5 text-xs text-ink2">
            vs {d.previousName?.replace('Try Out SKD ', '')}: <Delta value={d.deltaTotal} />
          </span>
        )}
      </div>

      {d.pg && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {SUBTESTS.map((s) => {
            const st = d.pg![s];
            const score = record[s.toLowerCase() as 'twk' | 'tiu' | 'tkp'] as number;
            return (
              <div key={s} className="rounded-lg border border-line bg-surface p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink2">{s}</span>
                  <Badge tone={levelTone(st.level)}>{st.pass ? 'LULUS' : 'TIDAK'}</Badge>
                </div>
                <p className="tnum mt-1 text-xl font-bold">{score}</p>
                <p className="tnum text-[11px] text-ink3">
                  PG {PG[s]} · margin {st.margin >= 0 ? '+' : ''}
                  {st.margin} · target {targetFor(targets, s)}
                </p>
                {d.deltaSubtests && <Delta value={d.deltaSubtests[s]} />}
              </div>
            );
          })}
        </div>
      )}

      {d.recommendations.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Lightbulb size={14} /> Rekomendasi
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
            {d.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {d.weakest && hasBreakdown(record) && (
        <p className="mt-2 text-xs text-ink2">
          Subtes dengan celah terbesar ke target: <b>{d.weakest}</b>.
        </p>
      )}
    </div>
  );
}
