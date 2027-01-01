'use client';

import clsx from 'clsx';
import { Palette, Sun } from 'lucide-react';
import { useEffect } from 'react';
import { THEMES, useThemeStore, type ThemeId } from '@/store/useThemeStore';

const ICONS: Record<ThemeId, typeof Sun> = {
  vivid: Sun,
  warm: Palette,
};

export function ThemeSync() {
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'warm' ? 'warm' : 'vivid';
  }, [theme]);
  return null;
}

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const safeTheme: ThemeId = theme === 'warm' ? 'warm' : 'vivid';

  if (compact) {
    const next: ThemeId = safeTheme === 'vivid' ? 'warm' : 'vivid';
    const nextLabel = next === 'warm' ? 'Krem Hangat' : 'Terang Berwarna';
    const Icon = ICONS[safeTheme];
    return (
      <button
        type="button"
        onClick={() => setTheme(next)}
        title={`Ganti tema ke ${nextLabel}`}
        aria-label={`Ganti tema ke ${nextLabel}`}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink2 transition-colors hover:bg-sand hover:text-ink"
      >
        <Icon size={16} />
      </button>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-sand p-1" role="group" aria-label="Pilih tema tampilan">
      {THEMES.map((t) => {
        const active = safeTheme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            aria-pressed={active}
            className={clsx(
              'flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all',
              active ? 'bg-surface text-ink shadow-sm ring-1 ring-line' : 'text-ink2 hover:text-ink',
            )}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: t.swatch }} />
            <span>{t.short}</span>
          </button>
        );
      })}
    </div>
  );
}
