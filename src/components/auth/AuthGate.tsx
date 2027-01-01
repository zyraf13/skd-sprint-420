'use client';

import clsx from 'clsx';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { ArrowRight, Building2, CheckCircle2, Cloud, Loader2, LogIn, Sparkles, Target, UserPlus } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button, Card, Field, inputCls } from '@/components/ui/primitives';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { todayISO } from '@/lib/date';
import { MAX_SCORE, PG, computeSubtestTargets } from '@/lib/diagnostic';
import { createGoogleProvider, getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase';
import { loadUserCloudData } from '@/lib/firestoreSync';
import { DEMO_ACCOUNT_ID, useAuthStore } from '@/store/useAuthStore';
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

function firebaseErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Email atau password salah.';
  }
  if (code === 'auth/email-already-in-use') return 'Email sudah terdaftar. Silakan masuk di tab Masuk.';
  if (code === 'auth/weak-password') return 'Password terlalu lemah (minimal 6 karakter).';
  if (code === 'auth/invalid-email') return 'Format email tidak valid.';
  if (code === 'auth/popup-closed-by-user') return 'Login Google dibatalkan.';
  if (code === 'auth/unauthorized-domain') return 'Domain belum diizinkan di Firebase Authentication > Authorized domains.';
  return 'Gagal autentikasi Firebase. Periksa koneksi atau pengaturan Firebase.';
}

export function AuthGate({ children }: { children: ReactNode }) {
  const accounts = useAuthStore((s) => s.accounts);
  const activeId = useAuthStore((s) => s.activeAccountId);
  const register = useAuthStore((s) => s.register);
  const login = useAuthStore((s) => s.login);
  const loginDemo = useAuthStore((s) => s.loginDemo);
  const markOnboarded = useAuthStore((s) => s.markOnboarded);
  const logoutLocal = useAuthStore((s) => s.logout);

  const loadAccount = useStudyStore((s) => s.loadAccount);
  const hydrateFromCloud = useStudyStore((s) => s.hydrateFromCloud);
  const setupNewAccount = useStudyStore((s) => s.setupNewAccount);
  const currentStoreId = useStudyStore((s) => s.accountId);

  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [fbLoading, setFbLoading] = useState(isFirebaseConfigured);
  const [fbOnboarded, setFbOnboarded] = useState(false);
  const [busyAuth, setBusyAuth] = useState(false);

  const isDemoActive = activeId === DEMO_ACCOUNT_ID;

  // Listen to Firebase Auth state when configured
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      setFbLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setFbOnboarded(false);
        setFbLoading(false);
        return;
      }
      setFbLoading(true);
      try {
        const cloud = await loadUserCloudData(user.uid);
        if (cloud && cloud.onboarded) {
          hydrateFromCloud(user.uid, cloud.data);
          setFbOnboarded(true);
        } else {
          setFbOnboarded(false);
        }
      } catch {
        toast('Gagal memuat data cloud. Periksa aturan Firestore.', 'error');
        setFbOnboarded(false);
      } finally {
        setFbLoading(false);
      }
    });
    return () => unsub();
  }, [hydrateFromCloud]);

  // Mode Demo tetap berjalan meskipun Firebase aktif
  useEffect(() => {
    if (isDemoActive && currentStoreId !== DEMO_ACCOUNT_ID) {
      loadAccount(DEMO_ACCOUNT_ID, { isDemo: true });
    }
  }, [isDemoActive, currentStoreId, loadAccount]);

  // Fallback lokal (saat Firebase belum dikonfigurasi)
  const localActive = !isFirebaseConfigured ? accounts.find((a) => a.id === activeId) ?? null : null;
  useEffect(() => {
    if (localActive && localActive.onboarded && currentStoreId !== localActive.id) {
      loadAccount(localActive.id, { isDemo: localActive.isDemo });
    }
  }, [localActive, currentStoreId, loadAccount]);

  // 1. Jika user memilih Mode Demo → langsung masuk
  if (isDemoActive) {
    return <>{children}</>;
  }

  // 2. Jalur Firebase Auth + Cloud Firestore
  if (isFirebaseConfigured) {
    if (fbLoading) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4">
          <Loader2 size={28} className="animate-spin text-accent" />
          <p className="text-sm font-medium text-ink2">Menyinkronkan akun &amp; progres cloud…</p>
        </div>
      );
    }

    if (!fbUser) {
      return (
        <LoginScreen
          cloudMode
          busy={busyAuth}
          onGoogle={async () => {
            const auth = getFirebaseAuth();
            if (!auth) return;
            setBusyAuth(true);
            try {
              await signInWithPopup(auth, createGoogleProvider());
              toast('Berhasil masuk dengan Google!', 'success');
            } catch (e) {
              toast(firebaseErrorMessage(e), 'error');
            } finally {
              setBusyAuth(false);
            }
          }}
          onLogin={async (email, password) => {
            const auth = getFirebaseAuth();
            if (!auth) return;
            setBusyAuth(true);
            try {
              await signInWithEmailAndPassword(auth, email.trim(), password);
              toast('Selamat datang kembali!', 'success');
            } catch (e) {
              toast(firebaseErrorMessage(e), 'error');
            } finally {
              setBusyAuth(false);
            }
          }}
          onRegister={async (email, password) => {
            const auth = getFirebaseAuth();
            if (!auth) return;
            if (password.length < 6) return toast('Password minimal 6 karakter.', 'error');
            setBusyAuth(true);
            try {
              await createUserWithEmailAndPassword(auth, email.trim(), password);
              toast('Akun dibuat! Mari atur instansi & target Anda.', 'success');
            } catch (e) {
              toast(firebaseErrorMessage(e), 'error');
            } finally {
              setBusyAuth(false);
            }
          }}
          onDemo={() => {
            const demo = loginDemo();
            loadAccount(demo.id, { isDemo: true });
            toast('Masuk ke Mode Demo (data contoh).', 'info');
          }}
        />
      );
    }

    if (!fbOnboarded) {
      return (
        <OnboardingWizard
          username={fbUser.displayName || fbUser.email || 'Pejuang CPNS'}
          onLogout={async () => {
            const auth = getFirebaseAuth();
            if (auth) await signOut(auth);
          }}
          onComplete={async (profile, initialTryout) => {
            try {
              await setupNewAccount(fbUser.uid, profile, initialTryout, true);
              setFbOnboarded(true);
              toast(`Progres cloud siap, ${profile.displayName}! Target ${profile.targets.total}+.`, 'success');
            } catch {
              toast('Gagal menyimpan ke Firestore. Pastikan Firestore Rules sudah di-publish.', 'error');
            }
          }}
        />
      );
    }

    return <>{children}</>;
  }

  // 3. Jalur Fallback Lokal (ketika env NEXT_PUBLIC_FIREBASE_* belum diisi)
  if (!localActive) {
    return (
      <LoginScreen
        cloudMode={false}
        busy={false}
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

  if (!localActive.onboarded) {
    return (
      <OnboardingWizard
        username={localActive.username}
        onLogout={logoutLocal}
        onComplete={(profile, initialTryout) => {
          void setupNewAccount(localActive.id, profile, initialTryout, false);
          markOnboarded(localActive.id);
          toast(`Selamat belajar, ${profile.displayName}! Target ${profile.targets.total}+.`, 'success');
        }}
      />
    );
  }

  return <>{children}</>;
}

function LoginScreen({
  cloudMode,
  busy,
  onGoogle,
  onLogin,
  onRegister,
  onDemo,
}: {
  cloudMode: boolean;
  busy: boolean;
  onGoogle?: () => void;
  onLogin: (u: string, p: string) => void;
  onRegister: (u: string, p: string) => void;
  onDemo: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') onLogin(username, password);
    else onRegister(username, password);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="mb-4 flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-teal text-white shadow-md">
            <Target size={20} />
          </span>
          <div>
            <p className="text-base font-extrabold tracking-tight text-ink">Belajar RIZZz</p>
            <p className="text-[11px] font-medium text-teal">SKD CPNS 2026 · KepmenPANRB 674/2026</p>
          </div>
        </div>
        <ThemeSwitcher />
      </div>

      <Card className="w-full max-w-md p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-extrabold text-ink sm:text-xl">
            {mode === 'register' ? 'Daftar Belajar RIZZz' : 'Masuk ke Belajar RIZZz'}
          </h1>
          {cloudMode && (
            <span className="inline-flex items-center gap-1 rounded-full bg-safe-bg px-2.5 py-0.5 text-[11px] font-bold text-safe">
              <Cloud size={12} /> Cloud Sync
            </span>
          )}
        </div>

        {cloudMode && onGoogle && (
          <>
            <Button variant="secondary" size="lg" className="w-full font-semibold" onClick={onGoogle} disabled={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
                  <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z" />
                  <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9z" />
                </svg>
              )}
              Lanjutkan dengan Google
            </Button>
            <div className="my-4 flex items-center gap-3 text-[11px] text-ink3">
              <span className="h-px flex-1 bg-line" />
              <span>atau pakai email</span>
              <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-line bg-sand p-1">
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
        </div>

        <form onSubmit={submit} className="space-y-3">
          <Field label={cloudMode ? 'Email' : 'Username atau Email'}>
            <input
              type={cloudMode ? 'email' : 'text'}
              required
              className={inputCls}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={cloudMode ? 'nama@email.com' : 'mis. salman'}
              autoComplete="username"
            />
          </Field>
          <Field label={cloudMode ? 'Password (min. 6 karakter)' : 'Password / PIN (min. 4 karakter)'}>
            <input
              type="password"
              required
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : mode === 'register' ? 'Buat Akun' : 'Masuk'}
            {!busy && <ArrowRight size={16} />}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[11px] text-ink3">
          <span className="h-px flex-1 bg-line" />
          <span>atau</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <Button variant="secondary" className="w-full" onClick={onDemo} disabled={busy}>
          <Sparkles size={15} className="text-teal" /> Coba Mode Demo (Tanpa Daftar)
        </Button>

        <p className="mt-3 text-center text-[11px] text-ink3">
          {cloudMode
            ? 'Progres otomatis tersimpan di cloud Firebase dan sinkron antara HP & laptop.'
            : 'Mode lokal aktif (sinkronisasi cloud Firebase siap aktif otomatis setelah env Firebase diisi).'}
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
  const [saving, setSaving] = useState(false);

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

  const finish = async () => {
    setSaving(true);
    const profile = {
      displayName: displayName.trim(),
      institution: institution.trim(),
      formation: formation.trim() || 'Formasi CPNS',
      startDate,
      targets: { total: totalTarget, twk: nTwk, tiu: nTiu, tkp: nTkp },
    };
    try {
      if (hasBaseline) {
        const tw = Math.max(0, Math.min(150, Number(bTwk) || 0));
        const ti = Math.max(0, Math.min(175, Number(bTiu) || 0));
        const tk = Math.max(0, Math.min(225, Number(bTkp) || 0));
        await onComplete(profile, {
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
        await onComplete(profile);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <Card className="w-full max-w-lg p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-accent">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">{step}</span>
            <span>Langkah {step}/2</span>
          </div>
          <button type="button" onClick={onLogout} className="text-xs text-ink3 hover:text-ink">
            Ganti akun
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-ink sm:text-xl">
              <Building2 size={20} className="text-accent" /> Mau daftar CPNS di mana?
            </h1>

            <Field label="Nama Panggilan">
              <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="mis. Salman" />
            </Field>

            <div className="flex flex-wrap gap-1.5">
              {POPULAR_INSTITUTIONS.map((inst) => (
                <button
                  key={inst}
                  type="button"
                  onClick={() => setInstitution(inst)}
                  className={clsx(
                    'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    institution === inst ? 'border-accent bg-accent text-white' : 'border-line bg-surface text-ink2 hover:bg-sand',
                  )}
                >
                  {inst}
                </button>
              ))}
            </div>

            <Field label="Instansi Tujuan">
              <input
                className={inputCls}
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Ketik nama instansi tujuan"
              />
            </Field>

            <Field label="Formasi Jabatan (opsional)">
              <input
                className={inputCls}
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
                placeholder="mis. Penata Kelola Sistem & TI"
              />
            </Field>

            <Button variant="primary" size="lg" className="w-full" onClick={nextStep}>
              Lanjut Atur Target <ArrowRight size={16} />
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-ink sm:text-xl">
              <Target size={20} className="text-teal" /> Target skor SKD Anda?
            </h1>

            <div className="grid grid-cols-2 gap-2">
              {TARGET_PRESETS.map((p) => (
                <button
                  key={p.total}
                  type="button"
                  onClick={() => pickPreset(p.total)}
                  className={clsx(
                    'rounded-xl border px-3 py-2 text-left text-xs font-semibold',
                    totalTarget === p.total ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-ink2',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-line bg-sand/60 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink2">Target Total</span>
                <span className="tnum text-2xl font-extrabold text-accent">{totalTarget}+</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Field label="TWK">
                  <input type="number" className={`${inputCls} tnum`} value={twk} onChange={(e) => setTwk(e.target.value)} />
                </Field>
                <Field label="TIU">
                  <input type="number" className={`${inputCls} tnum`} value={tiu} onChange={(e) => setTiu(e.target.value)} />
                </Field>
                <Field label="TKP">
                  <input type="number" className={`${inputCls} tnum`} value={tkp} onChange={(e) => setTkp(e.target.value)} />
                </Field>
              </div>
            </div>

            <Field label="Mulai Program 28 Hari">
              <input type="date" className={inputCls} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </Field>

            <div className="rounded-xl border border-line p-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                <input type="checkbox" checked={hasBaseline} onChange={(e) => setHasBaseline(e.target.checked)} className="accent-accent" />
                Masukkan 1 skor Try Out awal (opsional)
              </label>
              {hasBaseline && (
                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  <Field label="TWK">
                    <input type="number" className={`${inputCls} tnum`} value={bTwk} onChange={(e) => setBTwk(e.target.value)} />
                  </Field>
                  <Field label="TIU">
                    <input type="number" className={`${inputCls} tnum`} value={bTiu} onChange={(e) => setBTiu(e.target.value)} />
                  </Field>
                  <Field label="TKP">
                    <input type="number" className={`${inputCls} tnum`} value={bTkp} onChange={(e) => setBTkp(e.target.value)} />
                  </Field>
                  <Field label="Menit">
                    <input type="number" className={`${inputCls} tnum`} value={bDur} onChange={(e) => setBDur(e.target.value)} />
                  </Field>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep(1)} disabled={saving}>
                Kembali
              </Button>
              <Button variant="primary" size="lg" className="flex-1" onClick={() => void finish()} disabled={saving}>
                {saving ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />} Mulai Belajar
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
