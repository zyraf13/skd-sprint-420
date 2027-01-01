'use client';

import clsx from 'clsx';
import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';

/* ---------------- Button ---------------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'teal';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover border border-accent shadow-sm',
  teal: 'bg-teal text-white hover:opacity-90 border border-teal shadow-sm',
  secondary: 'bg-surface text-ink border border-line hover:bg-sand shadow-sm',
  ghost: 'text-ink2 hover:bg-sand hover:text-ink border border-transparent',
  danger: 'bg-surface text-risk border border-risk/30 hover:bg-risk-bg',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={clsx(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    />
  );
});

/* ---------------- Card ---------------- */
export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        'rounded-2xl border border-line bg-surface shadow-card',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-ink2">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------------- Badge ---------------- */
type Tone = 'neutral' | 'safe' | 'warn' | 'risk' | 'navy' | 'teal';
const tones: Record<Tone, string> = {
  neutral: 'bg-sand text-ink2 border-line',
  safe: 'bg-safe-bg text-safe border-safe/20',
  warn: 'bg-warn-bg text-warn border-warn/25',
  risk: 'bg-risk-bg text-risk border-risk/20',
  navy: 'bg-accent-soft text-accent border-accent/15',
  teal: 'bg-teal-soft text-teal border-teal/20',
};

export function Badge({ tone = 'neutral', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-5', tones[tone], className)}>
      {children}
    </span>
  );
}

export function levelTone(level: 'safe' | 'tight' | 'fail'): Tone {
  return level === 'safe' ? 'safe' : level === 'tight' ? 'warn' : 'risk';
}

/* ---------------- Field helpers ---------------- */
export const inputCls =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15';

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="mb-1 block text-xs font-medium text-ink2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink3">{hint}</span>}
    </label>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  eyebrow,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  eyebrow?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6 sm:items-end">
      <div className="flex items-center gap-3 sm:items-start">
        {icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-teal text-white shadow-sm sm:mt-0.5 sm:h-11 sm:w-11 sm:rounded-2xl">
            {icon}
          </div>
        )}
        <div>
          {eyebrow && <p className="hidden text-[11px] font-bold uppercase tracking-wider text-accent sm:block">{eyebrow}</p>}
          <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-[26px]">{title}</h1>
          {subtitle && <p className="mt-1 hidden max-w-2xl text-sm text-ink2 sm:block">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      {icon && <div className="mb-3 text-ink3">{icon}</div>}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs text-ink2">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
