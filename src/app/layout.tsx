import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';

const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'Belajar RIZZz — Command Center SKD CPNS',
  description: 'Command center belajar SKD CPNS 28 hari dengan target skor dinamis (Tes → Bedah → Tambal) & Tutor AI.',
};

export const viewport: Viewport = {
  themeColor: '#EAEFF7',
  width: 'device-width',
  initialScale: 1,
};

const THEME_INIT = `try{var s=JSON.parse(localStorage.getItem('skd-sprint-420:theme:v1')||'{}');var t=s&&s.state&&s.state.theme;document.documentElement.dataset.theme=(t==='dark'||t==='warm'||t==='vivid'?t:'vivid');}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
