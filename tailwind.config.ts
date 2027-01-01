import type { Config } from 'tailwindcss';

const rgb = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: rgb('canvas'),
        surface: rgb('surface'),
        line: rgb('line'),
        ink: rgb('ink'),
        ink2: rgb('ink2'),
        ink3: rgb('ink3'),
        accent: { DEFAULT: rgb('accent'), soft: rgb('accent-soft'), hover: rgb('accent-hover') },
        teal: { DEFAULT: rgb('teal'), soft: rgb('teal-soft') },
        safe: { DEFAULT: rgb('safe'), bg: rgb('safe-bg') },
        warn: { DEFAULT: rgb('warn'), bg: rgb('warn-bg') },
        risk: { DEFAULT: rgb('risk'), bg: rgb('risk-bg') },
        sand: rgb('sand'),
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        pop: 'var(--shadow-pop)',
      },
    },
  },
  plugins: [],
};

export default config;
