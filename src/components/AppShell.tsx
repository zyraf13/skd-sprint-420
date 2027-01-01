'use client';

import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  Database,
  Gauge,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { AuthGate } from './auth/AuthGate';
import { ProfileModal } from './auth/ProfileModal';
import { DataMenu } from './DataMenu';
import { ThemeSwitcher, ThemeSync } from './ThemeSwitcher';
import { TutorDrawer } from './tutor/TutorDrawer';
import { Toaster } from './ui/Toaster';
import { useMounted } from '@/lib/useClock';
import { signOut } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';
import { useAuthStore } from '@/store/useAuthStore';
import { useStudyStore } from '@/store/useStudyStore';
import { useTutorStore } from '@/store/useTutorStore';
import { toast } from '@/store/useToastStore';

const AI_MODELS = [
  { id: 'ngodeai/gemini-3.5-flash-lite', label: 'Gemini' },
  { id: 'ngodeai/glm-5.3-flash', label: 'GLM' },
  { id: 'ngodeai/deepseek-v4-pro', label: 'DeepSeek' },
] as const;

const NAV = [
  { href: '/', label: 'Dashboard', desc: 'Fokus hari ini & grafik', short: 'Home', icon: LayoutDashboard },
  { href: '/roadmap', label: 'Roadmap 28 Hari', desc: 'Jadwal belajar harian', short: 'Roadmap', icon: CalendarDays },
  { href: '/timer', label: 'Timer Studio', desc: 'Pomodoro, CAT & drill', short: 'Timer', icon: Timer },
  { href: '/tryouts', label: 'Try Out Logger', desc: 'Catat skor & analisis', short: 'Try Out', icon: Gauge },
  { href: '/error-log', label: 'Error Log', desc: 'Audit soal salah', short: 'Error', icon: ClipboardList },
  { href: '/drills', label: 'Cheat Sheet & Drill', desc: 'Trik cepat & kuis', short: 'Drill', icon: BookOpenCheck },
  { href: '/tutor', label: 'Tutor AI', desc: 'Tanya soal & progres', short: 'AI', icon: Sparkles },
];

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const mounted = useMounted();
  const [collapsed, setCollapsed] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const schedule = useStudyStore((s) => s.schedule);
  const errors = useStudyStore((s) => s.errors);
  const tryouts = useStudyStore((s) => s.tryouts);
  const profile = useStudyStore((s) => s.profile);
  const cloudUid = useStudyStore((s) => s.cloudUid);
  const setCloudUid = useStudyStore((s) => s.setCloudUid);
  const logout = useAuthStore((s) => s.logout);
  const selectedModel = useTutorStore((s) => s.selectedModel);
  const setSelectedModel = useTutorStore((s) => s.setSelectedModel);

  const doneDays = mounted ? schedule.filter((d) => d.completed).length : 0;
  const openErrors = mounted ? errors.filter((e) => !e.mastered).length : 0;
  const bestNew = mounted
    ? tryouts.filter((t) => t.attemptType === 'NEW').reduce((m, t) => Math.max(m, t.total), 0)
    : 0;
  const targetTotal = profile.targets.total;

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('skd-sidebar') === '1');
    } catch {
      /* noop */
    }
  }, []);
  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('skd-sidebar', c ? '0' : '1');
      } catch {
        /* noop */
      }
      return !c;
    });
  };

  const doLogout = async () => {
    const auth = getFirebaseAuth();
    if (auth && auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
    setCloudUid(null);
    logout();
    toast('Anda keluar dari akun.', 'info');
  };

  return (
    <div className="min-h-screen">
      <ThemeSync />

      {!mounted ? (
        <div className="mx-auto max-w-5xl space-y-4 p-8" aria-busy="true">
          <div className="h-44 animate-pulse rounded-2xl bg-sand" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface/70" />
            ))}
          </div>
        </div>
      ) : (
        <AuthGate>
          {/* Sidebar desktop */}
          <aside
            className="fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-surface/90 shadow-sm backdrop-blur-md transition-[width] duration-200 md:flex"
            style={{ width: collapsed ? 72 : 268 }}
          >
            <div className={clsx('flex h-16 items-center border-b border-line', collapsed ? 'justify-center' : 'justify-between px-4')}>
              {!collapsed && (
                <Link href="/" className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-teal text-white shadow-sm">
                    <Target size={18} />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-sm font-extrabold tracking-tight text-ink">Belajar RIZZz</span>
                    <span className="block text-[11px] font-medium text-teal">Target {targetTotal}+</span>
                  </span>
                </Link>
              )}
              <button
                onClick={toggle}
                aria-label={collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'}
                className="rounded-lg p-1.5 text-ink2 transition-colors hover:bg-sand hover:text-ink"
              >
                {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </button>
            </div>

            {/* Mini progress pill in sidebar (klik untuk edit target) */}
            {!collapsed && (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="mx-3 mt-3 rounded-xl border border-line bg-accent-soft/60 p-3 text-left transition-colors hover:border-accent/40"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1 truncate text-accent">
                    <Sparkles size={12} /> {profile.displayName}
                  </span>
                  <span className="tnum text-ink">
                    {bestNew} / {targetTotal}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center justify-between truncate text-[10px] text-ink2">
                  <span className="truncate">{profile.institution}</span>
                  {cloudUid && <span className="shrink-0 font-bold text-safe">● Cloud</span>}
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-teal transition-all duration-500"
                    style={{ width: `${Math.min(100, (bestNew / Math.max(1, targetTotal)) * 100)}%` }}
                  />
                </div>
                <p className="mt-1.5 flex items-center justify-between text-[10px] text-ink2">
                  <span>
                    Jadwal: <b className="tnum text-ink">{doneDays}/28</b>
                  </span>
                  <span className="font-semibold text-accent">Edit target →</span>
                </p>
              </button>
            )}

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {NAV.map((n) => {
                const active = isActive(path, n.href);
                const badge =
                  n.href === '/roadmap'
                    ? `${doneDays}/28`
                    : n.href === '/error-log' && openErrors > 0
                      ? String(openErrors)
                      : null;
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    title={n.label}
                    className={clsx(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all',
                      active ? 'bg-accent text-white shadow-sm' : 'text-ink2 hover:bg-sand hover:text-ink',
                      collapsed && 'justify-center px-0',
                    )}
                  >
                    <n.icon size={18} className={clsx('shrink-0', active ? 'text-white' : 'text-ink2 group-hover:text-accent')} />
                    {!collapsed && (
                      <div className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-sm font-semibold">{n.label}</span>
                        <span className={clsx('block truncate text-[11px]', active ? 'text-white/75' : 'text-ink3')}>{n.desc}</span>
                      </div>
                    )}
                    {!collapsed && badge && (
                      <span
                        className={clsx(
                          'tnum rounded-full px-2 py-0.5 text-[10px] font-bold',
                          active ? 'bg-white/20 text-white' : n.href === '/error-log' ? 'bg-warn-bg text-warn' : 'bg-sand text-ink2',
                        )}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-3 border-t border-line p-3">
              {collapsed ? (
                <div className="flex flex-col items-center gap-2">
                  <ThemeSwitcher compact />
                  <button onClick={() => setDataOpen((v) => !v)} className="flex rounded-lg p-2 text-ink2 hover:bg-sand" title="Data & Backup">
                    <Database size={18} />
                  </button>
                  <button onClick={doLogout} className="flex rounded-lg p-2 text-ink2 hover:bg-risk-bg hover:text-risk" title="Keluar">
                    <LogOut size={17} />
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-ink3">
                      <Sparkles size={12} /> Model AI
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-sand p-1" role="group" aria-label="Pilih model AI">
                      {AI_MODELS.map((m) => {
                        const active = selectedModel === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedModel(m.id)}
                            aria-pressed={active}
                            className={clsx(
                              'rounded-lg px-1.5 py-1.5 text-[11px] font-bold transition-all',
                              active ? 'bg-accent text-white shadow-sm' : 'text-ink2 hover:bg-surface/70 hover:text-ink',
                            )}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-ink3">
                      <Database size={12} /> Data &amp; Backup
                    </p>
                    <DataMenu />
                  </div>
                  <button
                    type="button"
                    onClick={doLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink2 transition-colors hover:bg-risk-bg hover:text-risk"
                  >
                    <LogOut size={14} /> Keluar / Ganti Akun
                  </button>
                </>
              )}
              {collapsed && dataOpen && (
                <div className="absolute bottom-3 left-[80px] w-52 rounded-xl border border-line bg-surface p-3 shadow-pop">
                  <DataMenu />
                </div>
              )}
            </div>
          </aside>

          {/* Top bar mobile (solid bg, tanpa backdrop-blur agar ringan di HP) */}
          <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-line bg-surface px-4 md:hidden">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-teal text-white shadow-sm">
                <Target size={15} />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-ink">Belajar RIZZz</span>
            </Link>
            <div className="flex items-center gap-1.5">
              <ThemeSwitcher compact />
              <button onClick={() => setProfileOpen(true)} aria-label="Edit Target" className="rounded-lg p-2 text-ink2 hover:bg-sand">
                <SlidersHorizontal size={17} />
              </button>
              <button onClick={() => setDataOpen(true)} aria-label="Menu Data & Akun" className="rounded-lg p-2 text-ink2 hover:bg-sand">
                <Database size={17} />
              </button>
            </div>
          </header>

          <AnimatePresence>
            {dataOpen && (
              <motion.div
                className="fixed inset-0 z-50 flex items-end bg-black/40 md:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDataOpen(false)}
              >
                <motion.div
                  initial={{ y: 80 }}
                  animate={{ y: 0 }}
                  exit={{ y: 80 }}
                  onClick={(e) => e.stopPropagation()}
                  className="safe-bottom w-full rounded-t-2xl border-t border-line bg-surface p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold">Tema, Data &amp; Akun</p>
                    <button onClick={() => setDataOpen(false)} aria-label="Tutup">
                      <X size={18} />
                    </button>
                  </div>
                  <div className="mb-3">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink3">Model AI</p>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-sand p-1">
                      {AI_MODELS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedModel(m.id)}
                          className={clsx(
                            'rounded-lg py-1.5 text-xs font-bold',
                            selectedModel === m.id ? 'bg-accent text-white' : 'text-ink2',
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-4">
                    <ThemeSwitcher />
                  </div>
                  <DataMenu />
                  <button
                    type="button"
                    onClick={() => {
                      setDataOpen(false);
                      doLogout();
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-risk/25 py-2 text-xs font-semibold text-risk hover:bg-risk-bg"
                  >
                    <LogOut size={14} /> Keluar / Ganti Akun
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <main className={clsx('pb-24 transition-[padding] duration-200 md:pb-12', collapsed ? 'md:pl-[72px]' : 'md:pl-[268px]')}>
            {/* Top utility bar desktop */}
            <div className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b border-line bg-surface/80 px-8 backdrop-blur-md md:flex">
              <div className="flex items-center gap-2 text-xs text-ink2">
                <span className="font-semibold text-ink">{NAV.find((n) => isActive(path, n.href))?.label ?? 'Belajar RIZZz'}</span>
                <span className="text-ink3">·</span>
                <span className="truncate">
                  {profile.institution} · Target <b className="tnum text-ink">{targetTotal}+</b>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <ThemeSwitcher />
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink shadow-sm transition-colors hover:bg-sand"
                >
                  <SlidersHorizontal size={14} className="text-accent" /> Target {targetTotal}+
                </button>
              </div>
            </div>
            <div className="mx-auto max-w-6xl px-3.5 py-4 md:px-8 md:py-7">
              {children}
            </div>
          </main>

          {/* Bottom tab bar mobile — 6 tab lega (Tutor AI pakai tombol mengambang) */}
          <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-surface md:hidden">
            {NAV.filter((n) => n.href !== '/tutor').map((n) => {
              const active = isActive(path, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={clsx('relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold', active ? 'text-accent' : 'text-ink2')}
                >
                  {active && <span className="pointer-events-none absolute top-0 h-[3px] w-7 rounded-b bg-accent" />}
                  <n.icon size={18} />
                  {n.short}
                </Link>
              );
            })}
          </nav>

          <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
          <TutorDrawer />
        </AuthGate>
      )}

      <Toaster />
    </div>
  );
}
