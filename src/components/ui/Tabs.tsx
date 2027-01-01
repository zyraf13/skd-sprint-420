'use client';

import clsx from 'clsx';
import type { ReactNode } from 'react';

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { id: T; label: ReactNode; badge?: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  layoutId?: string;
  className?: string;
}) {
  return (
    <div role="tablist" className={clsx('inline-flex rounded-xl border border-line bg-sand p-1 backdrop-blur-sm', className)}>
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={clsx(
              'relative rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition-all duration-150',
              active
                ? 'border-line bg-surface text-accent shadow-sm'
                : 'border-transparent text-ink2 hover:text-ink',
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              {t.label}
              {t.badge}
            </span>
          </button>
        );
      })}
    </div>
  );
}
