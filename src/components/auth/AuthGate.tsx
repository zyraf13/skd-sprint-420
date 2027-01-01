'use client';

import clsx from 'clsx';
import { ArrowRight, Building2, CheckCircle2, LogIn, Sparkles, Target, UserPlus } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button, Card, Field, inputCls } from '@/components/ui/primitives';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { todayISO } from '@/lib/date';
import { MAX_SCORE, PG, computeSubtestTargets } from '@/lib/diagnostic';
import { useAuthStore } from '@/store/useAuthStore';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';

const POPULAR_INSTITUTIONS = [
  'Mahkamah Agung RI',
  'Kemenkumham',
  'Kementerian Keuangan',
  'Kejaksaan Agung RI',
  'Pemerintah Daerah (Pemda)',
  'Kementerian Kesehatan',
];

const TARGET_PRESETS = [
  { total: 380, label: '380+ · Aman PG' },
  { total: 400, label: '400+ · Kompetitif' },
  { total: 420, label: '420+ · Target Tinggi' },
  { total: 450, label: '450+ · Top Rank' },
];

export function AuthGate({ children }: { children: ReactNode }) {
  const accounts = useAuthStore((s) => s.accounts);
  const activeId = useAuthStore((s) => s.activeAccountId);
  const register = useAuthStore((s) => s.register);
  const login = useAuthStore((s) => s.login);
  const loginDemo = useAuthStore((s) => s.loginDemo);
  const markOnboarded = useAuthStore((s) => s.markOnboarded);
  const logout = useAuthStore((s) => s.logout);

  const loadAccount = useStudyStore((s) => s.loadAccount);
  const setupNewAccount = useStudyStore((s) => s.setupNewAccount);
  const currentStoreId = useStudyStore((s) => s.accountId);

  const active = accounts.find((a) => a.id === activeId) ?? null;

  // Sinkronkan store data setiap kali akun aktif berubah
  useEffect(() => {
    if (active && active.onboarded && currentStoreId !== active.id) {
      loadAccount(active.id, { isDemo: active.isDemo });
    }
  }, [active, currentStoreId, loadAccount]);

  if (!active) {
    return (
      <LoginScreen
        onLogin={(u, p) => {
          const res = login(u, p);
          if (!res.ok) return toast(res.error || 'Gagal masuk.', 'error');
          if (res.account?.onboarded) loadAccount(res.account.id, { isDemo: res.account.isDemo });
          toast('Selamat datang kembali!', 'success');
        }}
        onRegister={(u, p) => {
          const res = register(u, p);
          if (!res.ok) return toast(res.error || 'Gagal daftar.', 'error');
          toast('Akun dibuat! Mari atur instansi & target Anda.', 'success');
        }}
        onDemo={() => {
          const demo = loginDemo();
          loadAccount(demo.id, { isDemo: true });
          toast('Masuk ke Mode Demo (data contoh).', 'info');
        }}
      />
    );
  }

  if (!active.onboarded) {
    return (
      <OnboardingWizard
        username={active.username}
        onLogout={logout}
        onComplete={(profile, initialTryout) => {
          setupNewAccount(active.id, profile, initialTryout);
          markOnboarded(active.id);
          toast(`Selamat belajar, ${profile.displayName}! Target ${profile.targets.total}+ siap dikejar.`, 'success');
        }}
      />
    );
  }

  return <>{children}</>;
}

function LoginScreen({
  onLogin,
  onRegister,
  onDemo,
}: {
  onLogin: (u: string, p: string) => void;
  onRegister: (u: string, p: string) => void;
  onDemo: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') onLogin(username, password);
    else onRegister(username, password);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-teal text-white shadow-md">
            <Target size={20} />
          </span>
          <div>
            <p className="text-base font-extrabold tracking-tight text-ink">Belajar RIZZz</p>
            <p className="text-[11px] font-medium text-teal">Command Center CPNS 28 Hari</p>
          </div>
        </div>
        <ThemeSwitcher />
      </div>

      <Card className="w-full max-w-md p-6 sm:p-7">
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-line bg-sand p-1">
          <button
            type="button"
            onClick={() => setMode('register')}
            className={clsx(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all',
              mode === 'register' ? 'bg-surface text-accent shadow-sm' : 'text-ink2 hover:text-ink',
            )}
          >
            <UserPlus size={14} /> Daftar Baru
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={clsx(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all',
              mode === 'login' ? 'bg-surface text-accent shadow-sm' : 'text-ink2 hover:text-ink',
            )}
          >
            <LogIn size={14} /> Masuk
          </button>
        </div>

        <h1 className="text-xl font-extrabold text-ink">{mode === 'register' ? 'Mulai Belajar RIZZz' : 'Masuk ke Belajar RIZZz'}</h1>
        <p className="mt-1 text-xs text-ink2">
          {mode === 'register'
            ? 'Buat akun lokal gratis. Setelah ini Anda akan memilih instansi tujuan & target skor sendiri.'
            : 'Lanjutkan progres 28 hari, riwayat Try Out, dan Error Log Anda di perangkat ini.'}
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          <Field label="Username atau Email">
            <input
              className={inputCls}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="mis. salman atau budi@email.com"
              autoComplete="username"
            />
          </Field>
          <Field label="Password / PIN (min. 4 karakter)">
            <input
              type="password"
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full">
            {mode === 'register' ? 'Buat Akun & Atur Target' : 'Masuk'} <ArrowRight size={16} />
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] text-ink3">
          <span className="h-px flex-1 bg-line" />
          <span>atau</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <Button variant="secondary" className="w-full" onClick={onDemo}>
          <Sparkles size={15} className="text-teal" /> Coba Mode Demo (Data Contoh)
        </Button>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-ink3">
          Data tersimpan aman secara lokal di browser per akun. Gunakan menu <b>Ekspor JSON</b> kapan saja untuk memindahkan progres ke HP atau laptop lain.
        </p>
      </Card>
    </div>
  );
}

function OnboardingWizard({
  username,
  onLogout,
  onComplete,
}: {
  username: string;
  onLogout: () => void;
  onComplete: (
    profile: {
      displayName: string;
      institution: string;
      formation: string;
      startDate: string;
      targets: { total: number; twk: number; tiu: number; tkp: number };
    },
    initialTryout?: {
      date: string;
      packageName: string;
      attemptType: 'NEW';
      twk: number;
      tiu: number;
      tkp: number;
      total: number;
      durationMin: number;
      notes: string;
    },
  ) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState(username.split('@')[0] || '');
  const [institution, setInstitution] = useState('');
  const [formation, setFormation] = useState('');
  const [startDate, setStartDate] = useState(todayISO());

  const defaultT = computeSubtestTargets(420);
  const [twk, setTwk] = useState(String(defaultT.twk));
  const [tiu, setTiu] = useState(String(defaultT.tiu));
  const [tkp, setTkp] = useState(String(defaultT.tkp));

  const [hasBaseline, setHasBaseline] = useState(false);
  const [bTwk, setBTwk] = useState('75');
  const [bTiu, setBTiu] = useState('85');
  const [bTkp, setBTkp] = useState('175');
  const [bDur, setBDur] = useState('98');

  const nTwk = Math.max(PG.TWK, Math.min(MAX_SCORE.TWK, Number(twk) || PG.TWK));
  const nTiu = Math.max(PG.TIU, Math.min(MAX_SCORE.TIU, Number(tiu) || PG.TIU));
  const nTkp = Math.max(PG.TKP, Math.min(MAX_SCORE.TKP, Number(tkp) || PG.TKP));
  const totalTarget = nTwk + nTiu + nTkp;

  const pickPreset = (goal: number) => {
    const t = computeSubtestTargets(goal);
    setTwk(String(t.twk));
    setTiu(String(t.tiu));
    setTkp(String(t.tkp));
  };

  const nextStep = () => {
    if (!displayName.trim()) return toast('Isi nama panggilan Anda.', 'error');
    if (!institution.trim()) return toast('Pilih atau tulis instansi tujuan Anda.', 'error');
    setStep(2);
  };

  const finish = () => {
    const profile = {
      displayName: displayName.trim(),
      institution: institution.trim(),
      formation: formation.trim() || 'Formasi CPNS',
      startDate,
      targets: { total: totalTarget, twk: nTwk, tiu: nTiu, tkp: nTkp },
    };
    if (hasBaseline) {
      const tw = Math.max(0, Math.min(150, Number(bTwk) || 0));
      const ti = Math.max(0, Math.min(175, Number(bTiu) || 0));
      const tk = Math.max(0, Math.min(225, Number(bTkp) || 0));
      onComplete(profile, {
        date: todayISO(),
        packageName: 'Try Out Baseline Awal',
        attemptType: 'NEW',
        twk: tw,
        tiu: ti,
        tkp: tk,
        total: tw + ti + tk,
        durationMin: Math.max(10, Math.min(120, Number(bDur) || 95)),
        notes: 'Skor awal saat memulai program 28 hari.',
      });
    } else {
      onComplete(profile);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Card className="w-full max-w-xl p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-accent">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">{step}</span>
            <span>Langkah {step} dari 2</span>
          </div>
          <button type="button" onClick={onLogout} className="text-xs text-ink3 hover:text-ink">
            Ganti akun
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <div>
              <h1 className="flex items-center gap-2 text-xl font-extrabold text-ink">
                <Building2 size={20} className="text-accent" /> Mau daftar CPNS di mana?
              </h1>
              <p className="mt-1 text-sm text-ink2">Kami akan menyesuaikan Dashboard, Auto-Diagnostic, dan Tutor AI dengan tujuan Anda.</p>
            </div>

            <Field label="Nama Panggilan">
              <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="mis. Salman" />
            </Field>

            <div>
              <p className="mb-1.5 text-xs font-medium text-ink2">Pilih cepat instansi populer:</p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_INSTITUTIONS.map((inst) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => setInstitution(inst)}
                    className={clsx(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      institution === inst ? 'border-accent bg-accent text-white' : 'border-line bg-surface text-ink2 hover:bg-sand',
                    )}
                  >
                    {inst}
                  </button>
                ))}
              </div>
            </div>

            <Field label="Instansi Tujuan">
              <input
                className={inputCls}
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Ketik nama instansi (mis. Mahkamah Agung RI / Pemkot ...)"
              />
            </Field>

            <Field label="Formasi Jabatan (opsional)">
              <input
                className={inputCls}
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
                placeholder="mis. Penata Kelola Sistem & TI / Analis Kebijakan"
              />
            </Field>

            <Button variant="primary" size="lg" className="w-full" onClick={nextStep}>
              Lanjut Atur Target Skor <ArrowRight size={16} />
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h1 className="flex items-center gap-2 text-xl font-extrabold text-ink">
                <Target size={20} className="text-teal" /> Berapa target skor SKD Anda?
              </h1>
              <p className="mt-1 text-sm text-ink2">Tenang, target ini bisa Anda naikkan lagi kapan saja setelah tercapai!</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TARGET_PRESETS.map((p) => (
                <button
                  key={p.total}
                  type="button"
                  onClick={() => pickPreset(p.total)}
                  className={clsx(
                    'rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all',
                    totalTarget === p.total ? 'border-accent bg-accent-soft text-accent ring-1 ring-accent/30' : 'border-line bg-surface text-ink2 hover:bg-sand',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-line bg-sand/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink2">Target Total Anda</span>
                <span className="tnum text-2xl font-extrabold text-accent">{totalTarget}+</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Field label="Target TWK">
                  <input type="number" className={`${inputCls} tnum`} value={twk} onChange={(e) => setTwk(e.target.value)} />
                </Field>
                <Field label="Target TIU">
                  <input type="number" className={`${inputCls} tnum`} value={tiu} onChange={(e) => setTiu(e.target.value)} />
                </Field>
                <Field label="Target TKP">
                  <input type="number" className={`${inputCls} tnum`} value={tkp} onChange={(e) => setTkp(e.target.value)} />
                </Field>
              </div>
            </div>

            <Field label="Tanggal Mulai Program 28 Hari">
              <input type="date" className={inputCls} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </Field>

            <div className="rounded-xl border border-line p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                <input type="checkbox" checked={hasBaseline} onChange={(e) => setHasBaseline(e.target.checked)} className="accent-accent" />
                Saya sudah pernah Try Out — masukkan skor awal sekarang (opsional)
              </label>
              {hasBaseline && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  <Field label="TWK">
                    <input type="number" className={`${inputCls} tnum`} value={bTwk} onChange={(e) => setBTwk(e.target.value)} />
                  </Field>
                  <Field label="TIU">
                    <input type="number" className={`${inputCls} tnum`} value={bTiu} onChange={(e) => setBTiu(e.target.value)} />
                  </Field>
                  <Field label="TKP">
                    <input type="number" className={`${inputCls} tnum`} value={bTkp} onChange={(e) => setBTkp(e.target.value)} />
                  </Field>
                  <Field label="Durasi (m)">
                    <input type="number" className={`${inputCls} tnum`} value={bDur} onChange={(e) => setBDur(e.target.value)} />
                  </Field>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep(1)}>
                Kembali
              </Button>
              <Button variant="primary" size="lg" className="flex-1" onClick={finish}>
                <CheckCircle2 size={17} /> Mulai Dashboard Saya
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
