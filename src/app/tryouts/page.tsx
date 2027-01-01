'use client';

import clsx from 'clsx';
import { ChevronDown, Clock, Gauge, Pencil, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Badge, Card, PageHeader, levelTone } from '@/components/ui/primitives';
import { DiagnosticPanel, Delta } from '@/components/tryouts/DiagnosticPanel';
import { TryoutForm } from '@/components/tryouts/TryoutForm';
import { shortDate } from '@/lib/date';
import { MAX_DURATION, SUBTESTS, TARGET_DURATION, diagnose, hasBreakdown, pgStatus } from '@/lib/diagnostic';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { TryoutRecord } from '@/types/study';

export default function TryoutsPage() {
  const tryouts = useStudyStore((s) => s.tryouts);
  const targets = useStudyStore((s) => s.profile.targets);
  const deleteTryout = useStudyStore((s) => s.deleteTryout);
  const [editing, setEditing] = useState<TryoutRecord | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const sorted = [...tryouts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
  const last = lastId ? tryouts.find((t) => t.id === lastId) : null;
  const latestNewDetailed = sorted.find((t) => t.attemptType === 'NEW' && hasBreakdown(t));

  return (
    <div>
      <PageHeader
        eyebrow="Evaluasi Skor"
        icon={<Gauge size={20} />}
        title="Try Out Logger"
        subtitle="Catat hasil, validasi Passing Grade otomatis, dan dapatkan rekomendasi fokus untuk hari Bedah."
      />

      <div className="space-y-5" ref={topRef}>
        <TryoutForm
          editing={editing}
          onCancelEdit={() => setEditing(null)}
          onDone={(id) => {
            setLastId(id);
            setOpenId(null);
            topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />

        {last && <DiagnosticPanel record={last} all={tryouts} targets={targets} highlight />}
        {!last && latestNewDetailed && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink3">Diagnosis Paket Baru terakhir · {latestNewDetailed.packageName}</p>
            <DiagnosticPanel record={latestNewDetailed} all={tryouts} targets={targets} />
          </div>
        )}

        <div>
          <h2 className="mb-3 text-sm font-semibold">Riwayat ({sorted.length})</h2>
          <div className="space-y-2.5">
            {sorted.map((t) => {
              const open = openId === t.id;
              const d = diagnose(t, tryouts, targets);
              return (
                <Card key={t.id} className={clsx(t.attemptType === 'REPEAT' && 'border-dashed')}>
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <button onClick={() => setOpenId(open ? null : t.id)} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 text-left" aria-expanded={open}>
                      <div className="min-w-[9rem] flex-1">
                        <p className="truncate text-sm font-semibold">{t.packageName}</p>
                        <p className="flex items-center gap-2 text-xs text-ink3">
                          {shortDate(t.date)}
                          <Badge tone={t.attemptType === 'NEW' ? 'navy' : 'neutral'}>{t.attemptType === 'NEW' ? 'Paket Baru' : 'Pengulangan'}</Badge>
                        </p>
                      </div>
                      <div className="tnum text-3xl font-bold">{t.total}</div>
                      <div className="flex items-center gap-1.5">
                        {SUBTESTS.map((s) => {
                          const v = t[s.toLowerCase() as 'twk' | 'tiu' | 'tkp'];
                          if (v === null) return null;
                          const st = pgStatus(s, v);
                          return (
                            <Badge key={s} tone={levelTone(st.level)} className="tnum">
                              {s} {v}
                            </Badge>
                          );
                        })}
                        {!hasBreakdown(t) && <Badge>rincian n/a</Badge>}
                      </div>
                      <div
                        className={clsx(
                          'tnum flex items-center gap-1 text-xs font-semibold',
                          t.durationMin >= MAX_DURATION ? 'text-risk' : t.durationMin > TARGET_DURATION ? 'text-warn' : 'text-safe',
                        )}
                      >
                        <Clock size={13} /> {t.durationMin}m
                      </div>
                      <Delta value={d.deltaTotal} />
                      <ChevronDown size={16} className={clsx('text-ink3 transition-transform', open && 'rotate-180')} />
                    </button>
                    <div className="flex gap-1">
                      <button
                        aria-label="Edit"
                        onClick={() => {
                          setEditing(t);
                          setLastId(null);
                          topRef.current?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="rounded-md p-2 text-ink2 hover:bg-sand"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        aria-label="Hapus"
                        onClick={() => {
                          if (window.confirm(`Hapus ${t.packageName}?`)) {
                            deleteTryout(t.id);
                            if (lastId === t.id) setLastId(null);
                            toast('Try Out dihapus.', 'info');
                          }
                        }}
                        className="rounded-md p-2 text-ink2 hover:bg-risk-bg hover:text-risk"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {open && (
                    <div className="space-y-3 border-t border-line p-4">
                      {t.notes && <p className="text-sm text-ink2">📝 {t.notes}</p>}
                      <DiagnosticPanel record={t} all={tryouts} targets={targets} />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
