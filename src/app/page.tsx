'use client';

import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  CalendarCheck2,
  Flame,
  Gauge,
  PartyPopper,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ProfileModal } from '@/components/auth/ProfileModal';
import { DurationChart } from '@/components/charts/DurationChart';
import { MistakeDonut } from '@/components/charts/MistakeDonut';
import { ScoreTrendChart } from '@/components/charts/ScoreTrendChart';
import { DayDetails, ModeBadge } from '@/components/roadmap/DayCard';
import { Badge, Button, Card, levelTone } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Tabs } from '@/components/ui/Tabs';
import { computeStreak, longDate, todayISO } from '@/lib/date';
import { PG, SUBTESTS, diagnose, hasBreakdown, pgStatus } from '@/lib/diagnostic';
import { getFocusDay, isMissed } from '@/lib/roadmap';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';

export default function DashboardPage() {
  const tryouts = useStudyStore((s) => s.tryouts);
  const errors = useStudyStore((s) => s.errors);
  const schedule = useStudyStore((s) => s.schedule);
  const activity = useStudyStore((s) => s.activityDates);
  const profile = useStudyStore((s) => s.profile);
  const bumpTarget = useStudyStore((s) => s.bumpTarget);

  const [tab, setTab] = useState<'focus' | 'analytics'>('focus');
  const [profileOpen, setProfileOpen] = useState(false);
  const today = todayISO();

  const targets = profile.targets;
  const targetTotal = targets.total;

  const stats = useMemo(() => {
    const newOnes = tryouts.filter((t) => t.attemptType === 'NEW');
    const best = newOnes.reduce<(typeof tryouts)[number] | null>((a, t) => (!a || t.total > a.total ? t : a), null);
    const latestDetailed = [...newOnes].filter(hasBreakdown).sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? null;
    return { best, latestDetailed };
  }, [tryouts]);

  const streak = computeStreak(activity, today);
  const focus = getFocusDay(schedule, today);
  const doneDays = schedule.filter((d) => d.completed).length;
  const best = stats.best?.total ?? 0;
  const gap = Math.max(0, targetTotal - best);
  const goalReached = best >= targetTotal && best > 0;
  const nextLevel = Math.min(550, targetTotal + 20);
  const diag = stats.latestDetailed ? diagnose(stats.latestDetailed, tryouts, targets) : null;

  const stages = [
    { label: 'Tahap 1 — Fondasi', goal: Math.max(340, targetTotal - 45) },
    { label: 'Tahap 2 — Akselerasi', goal: Math.max(365, targetTotal - 15) },
    { label: `Tahap 3 — Target ${targetTotal}+`, goal: targetTotal },
  ];

  const handleBump = () => {
    const next = bumpTarget(20);
    toast(`Target dinaikkan ke ${next.total}+ (TWK ${next.twk} · TIU ${next.tiu} · TKP ${next.tkp})!`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header + Switcher Fokus vs Analitik */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
            {profile.institution} · {profile.formation}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[26px]">
            {tab === 'focus' ? `Halo ${profile.displayName}, Fokus Hari Ini` : 'Analitik & Grafik Progres'}
          </h1>
          <p className="mt-0.5 text-sm text-ink2">{longDate(today)}</p>
        </div>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            {
              id: 'focus',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck2 size={15} /> Fokus Hari Ini
                </span>
              ),
            },
            {
              id: 'analytics',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 size={15} /> Analitik &amp; Grafik
                </span>
              ),
            },
          ]}
        />
      </div>

      {/* BANNER NAIK LEVEL OTOMATIS saat target tercapai */}
      {goalReached && targetTotal < 550 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-safe/30 bg-safe-bg px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-safe text-white shadow-sm">
              <PartyPopper size={20} />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">
                Luar biasa! Skor Paket Baru Anda ({best}) sudah mencapai target {targetTotal}+!
              </p>
              <p className="text-xs text-ink2">Mau naikkan target agar terus tertantang sampai Hari-H?</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="teal" size="sm" onClick={handleBump}>
              <ArrowUpRight size={15} /> Naikkan ke {nextLevel}+
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setProfileOpen(true)}>
              Atur Manual
            </Button>
          </div>
        </div>
      )}

      {tab === 'focus' ? (
        <>
          {/* HERO RINGKAS */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0F766E] p-6 text-white shadow-lg">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-indigo-400/20 blur-3xl" />

            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-teal-100">
                    <Sparkles size={12} /> Hari ke-{focus.dayNumber} dari 28
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-200">{focus.dayLabel}</span>
                  {isMissed(focus, today) && (
                    <span className="rounded-full bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white">Terlewat</span>
                  )}
                </div>
                <h2 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">{focus.title}</h2>
                <p className="mt-1 text-sm text-indigo-100/90">Pola belajar: Tes → Bedah → Tambal. Centang blok di bawah saat Anda mengerjakannya.</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href="/timer"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#1E3A8A] shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-indigo-50"
                  >
                    <Timer size={16} /> Buka Timer
                  </Link>
                  <Link
                    href="/tryouts"
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    <Gauge size={16} /> Catat Try Out
                  </Link>
                  <Link
                    href="/drills"
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    <BookOpenCheck size={16} /> Cheat Sheet
                  </Link>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
                <ProgressRing value={doneDays / 28} size={78} stroke={7} color="#5EEAD4">
                  <div className="text-center">
                    <span className="tnum block text-base font-extrabold text-white">{doneDays}/28</span>
                    <span className="text-[9px] uppercase tracking-wide text-teal-100">hari</span>
                  </div>
                </ProgressRing>
                <div>
                  <p className="text-[11px] font-medium text-indigo-100">Rekor Paket Baru</p>
                  <p className="tnum text-2xl font-extrabold text-white">
                    {best || '—'} <span className="text-xs font-semibold text-teal-200">/ {targetTotal}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(true)}
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-200 hover:underline"
                  >
                    <SlidersHorizontal size={11} /> {goalReached ? 'Naikkan target' : `Kurang ${gap} poin · Ubah`}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* KONTEN UTAMA */}
          <div className="grid items-start gap-5 lg:grid-cols-3">
            <Card className="p-5 sm:p-6 lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <ModeBadge mode={focus.mode} />
                  {focus.subtests.map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                  <span className="text-xs text-ink3">Minggu {focus.week}</span>
                </div>
                <Link href="/roadmap" className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                  Lihat semua 28 hari <ArrowRight size={13} />
                </Link>
              </div>
              <DayDetails key={focus.dayNumber} day={focus} />
            </Card>

            <div className="space-y-4">
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ink">Ringkasan Cepat</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-warn-bg px-2.5 py-0.5 text-xs font-bold text-warn">
                    <Flame size={12} /> {streak} hari
                  </span>
                </div>

                {stats.latestDetailed ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink3">
                      Passing Grade · {stats.latestDetailed.packageName.replace('Try Out SKD ', '')}
                    </p>
                    {SUBTESTS.map((s) => {
                      const score = stats.latestDetailed![s.toLowerCase() as 'twk' | 'tiu' | 'tkp'] as number;
                      const st = pgStatus(s, score);
                      return (
                        <div key={s} className="flex items-center gap-2 rounded-xl border border-line bg-sand/60 px-3 py-2 text-xs">
                          <span className="w-8 font-bold text-ink2">{s}</span>
                          <span className="tnum font-bold text-ink">{score}</span>
                          <span className="tnum text-ink3">/ PG {PG[s]}</span>
                          <Badge tone={levelTone(st.level)} className="tnum ml-auto">
                            {st.margin >= 0 ? '+' : ''}
                            {st.margin}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-ink2">
                    Belum ada riwayat Try Out. <Link href="/tryouts" className="font-semibold text-accent underline">Catat TO pertama Anda</Link>.
                  </p>
                )}

                <div className="mt-4 border-t border-line pt-4">
                  <Button variant="secondary" className="w-full justify-between" onClick={() => setTab('analytics')}>
                    <span className="inline-flex items-center gap-2">
                      <BarChart3 size={15} className="text-accent" /> Lihat Grafik &amp; Radar
                    </span>
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </Card>

              {diag && diag.recommendations.length > 0 && (
                <Card className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-accent">Fokus Perbaikan Teratas</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink2">{diag.recommendations[0]}</p>
                  <Link href="/error-log" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                    Buka Error Log ({errors.filter((e) => !e.mastered).length} belum dikuasai) <ArrowRight size={13} />
                  </Link>
                </Card>
              )}
            </div>
          </div>
        </>
      ) : (
        /* TAB 2: ANALITIK & GRAFIK LENGKAP */
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="relative overflow-hidden p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent to-indigo-500" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink2">Skor Paket Baru Tertinggi</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Trophy size={16} />
                </span>
              </div>
              <p className="tnum mt-2 text-4xl font-extrabold text-ink">{stats.best?.total ?? '—'}</p>
              <p className="mt-1 truncate text-xs font-medium text-ink2">{stats.best ? stats.best.packageName : 'Belum ada Try Out'}</p>
              <p className="mt-2 text-[11px] text-ink3">Pengulangan paket lama tidak dihitung.</p>
            </Card>

            <Card className="relative overflow-hidden p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal to-emerald-500" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink2">Selisih Poin ke {targetTotal}</p>
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-soft text-teal hover:opacity-80"
                  title="Edit target skor"
                >
                  <Target size={16} />
                </button>
              </div>
              <p className="tnum mt-2 text-4xl font-extrabold text-ink">{gap === 0 && best > 0 ? '✓' : `−${gap}`}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-teal transition-all duration-700"
                  style={{ width: `${Math.min(100, (best / Math.max(1, targetTotal)) * 100)}%` }}
                />
              </div>
              <p className="tnum mt-1.5 text-[11px] font-medium text-ink3">
                {best} / {targetTotal} ({Math.round((best / Math.max(1, targetTotal)) * 100)}%)
              </p>
            </Card>

            <Card className="relative overflow-hidden p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-amber-500" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink2">Status Passing Grade</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-safe-bg text-safe">
                  <ShieldCheck size={16} />
                </span>
              </div>
              {stats.latestDetailed ? (
                <>
                  <div className="mt-3 space-y-1.5">
                    {SUBTESTS.map((s) => {
                      const score = stats.latestDetailed![s.toLowerCase() as 'twk' | 'tiu' | 'tkp'] as number;
                      const st = pgStatus(s, score);
                      return (
                        <div key={s} className="flex items-center gap-2 text-xs">
                          <span className="w-8 font-bold text-ink2">{s}</span>
                          <span className="tnum w-9 font-bold text-ink">{score}</span>
                          <span className="tnum text-ink3">/ {PG[s]}</span>
                          <Badge tone={levelTone(st.level)} className="tnum ml-auto">
                            {st.margin >= 0 ? '+' : ''}
                            {st.margin}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[11px] text-ink3">{stats.latestDetailed.packageName}</p>
                </>
              ) : (
                <p className="mt-3 text-sm text-ink3">Belum ada TO baru dengan rincian subtes.</p>
              )}
            </Card>

            <Card className="relative overflow-hidden p-5">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink2">Study Streak</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warn-bg text-warn">
                  <Flame size={16} />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <p className="tnum text-4xl font-extrabold text-ink">{streak}</p>
                <span className="text-xs font-medium text-ink2">hari berturut-turut</span>
              </div>
              <p className="mt-3 rounded-lg bg-warn-bg px-2.5 py-1.5 text-[11px] font-medium text-warn">
                {activity.includes(today) ? 'Aktivitas hari ini tercatat ✓' : 'Selesaikan 1 blok belajar hari ini.'}
              </p>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-soft text-teal">
                    <Target size={15} />
                  </span>
                  <h3 className="text-sm font-bold text-ink">Tahap Target Skor</h3>
                </div>
                <button type="button" onClick={() => setProfileOpen(true)} className="text-xs font-semibold text-accent hover:underline">
                  Ubah
                </button>
              </div>
              <ul className="mt-4 space-y-2.5">
                {stages.map((st, idx) => {
                  const ok = best >= st.goal;
                  return (
                    <li
                      key={st.label}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-sm ${
                        ok ? 'border-safe/30 bg-safe-bg' : 'border-line bg-sand/60'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          ok ? 'bg-safe text-white' : 'bg-surface text-ink2 ring-1 ring-line'
                        }`}
                      >
                        {ok ? '✓' : idx + 1}
                      </span>
                      <span className="flex-1 font-medium text-ink">{st.label}</span>
                      <span className="tnum font-bold text-ink">
                        {st.goal}
                        {idx === 2 ? '+' : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11px] font-medium text-ink3">
                Target Subtes: TWK ≥ {targets.twk} · TIU ≥ {targets.tiu} · TKP ≥ {targets.tkp}
              </p>
            </Card>

            {diag && stats.latestDetailed && (
              <Card className="flex flex-col justify-between p-5 lg:col-span-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-ink">Diagnosis Otomatis Terakhir</h3>
                    <Badge tone={levelTone(diag.tone)}>{diag.headline}</Badge>
                    <span className="ml-auto text-xs font-medium text-ink3">{stats.latestDetailed.packageName}</span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {diag.recommendations.slice(0, 4).map((r, i) => (
                      <li key={i} className="flex items-start gap-2.5 rounded-xl bg-sand/70 px-3 py-2 text-sm text-ink2">
                        <span className="tnum mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-soft text-[11px] font-bold text-accent">
                          {i + 1}
                        </span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-4 flex justify-end">
                  <Link href="/tryouts" className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                    Lihat riwayat &amp; input Try Out baru <ArrowRight size={13} />
                  </Link>
                </div>
              </Card>
            )}
          </section>

          <section className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <ScoreTrendChart tryouts={tryouts} targets={targets} />
            </div>
            <div className="lg:col-span-2">
              <MistakeDonut errors={errors} />
            </div>
          </section>
          <section>
            <DurationChart tryouts={tryouts} />
          </section>
        </>
      )}

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
