import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface LocalAccount {
  id: string;
  username: string; // email atau username (lowercase trimmed)
  passwordHash: string;
  onboarded: boolean;
  isDemo?: boolean;
  createdAt: string;
}

/** Hash ringan untuk autentikasi lokal di browser (bukan server-side) */
function hashPin(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h${(h >>> 0).toString(36)}`;
}

const norm = (u: string) => u.trim().toLowerCase();

interface AuthState {
  accounts: LocalAccount[];
  activeAccountId: string | null;
  register: (username: string, password: string) => { ok: boolean; error?: string; account?: LocalAccount };
  login: (username: string, password: string) => { ok: boolean; error?: string; account?: LocalAccount };
  loginDemo: () => LocalAccount;
  markOnboarded: (id: string) => void;
  logout: () => void;
}

export const DEMO_ACCOUNT_ID = 'demo-skd-420';

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accounts: [],
      activeAccountId: null,

      register: (rawUser, password) => {
        const username = norm(rawUser);
        if (username.length < 3) return { ok: false, error: 'Username atau email minimal 3 karakter.' };
        if (password.length < 4) return { ok: false, error: 'Password minimal 4 karakter.' };
        if (get().accounts.some((a) => a.username === username)) {
          return { ok: false, error: 'Akun sudah terdaftar. Silakan masuk di tab Masuk.' };
        }
        const account: LocalAccount = {
          id: `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          username,
          passwordHash: hashPin(password),
          onboarded: false,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ accounts: [...s.accounts, account], activeAccountId: account.id }));
        return { ok: true, account };
      },

      login: (rawUser, password) => {
        const username = norm(rawUser);
        const found = get().accounts.find((a) => a.username === username && !a.isDemo);
        if (!found) return { ok: false, error: 'Akun belum terdaftar di browser ini. Silakan daftar baru.' };
        if (found.passwordHash !== hashPin(password)) return { ok: false, error: 'Password salah.' };
        set({ activeAccountId: found.id });
        return { ok: true, account: found };
      },

      loginDemo: () => {
        let demo = get().accounts.find((a) => a.id === DEMO_ACCOUNT_ID);
        if (!demo) {
          demo = {
            id: DEMO_ACCOUNT_ID,
            username: 'demo@skdsprint.local',
            passwordHash: '',
            onboarded: true,
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          set((s) => ({ accounts: [...s.accounts, demo!], activeAccountId: demo!.id }));
        } else {
          set({ activeAccountId: demo.id });
        }
        return demo;
      },

      markOnboarded: (id) =>
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, onboarded: true } : a)),
        })),

      logout: () => set({ activeAccountId: null }),
    }),
    {
      name: 'skd-sprint-420:auth:v1',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
