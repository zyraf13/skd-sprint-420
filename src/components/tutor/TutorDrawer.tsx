'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useTutorStore } from '@/store/useTutorStore';
import { TutorChat } from './TutorChat';

export function TutorDrawer() {
  const path = usePathname();
  const open = useTutorStore((s) => s.drawerOpen);
  const setOpen = useTutorStore((s) => s.setDrawerOpen);

  // Di halaman /tutor sendiri sudah ada tampilan layar penuh
  if (path.startsWith('/tutor')) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-accent to-teal px-4 py-3 text-sm font-bold text-white shadow-pop transition-transform hover:scale-105 md:bottom-6 md:right-6"
        aria-label="Buka Tutor AI Gemini"
      >
        <Sparkles size={17} />
        <span className="hidden sm:inline">Tanya Tutor AI</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Tutor AI Gemini"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="flex h-full w-full max-w-lg flex-col border-l border-line bg-canvas p-4 shadow-pop sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-teal text-white">
                    <Sparkles size={16} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-ink">Tutor AI</h2>
                    <p className="text-[11px] text-ink2">Otomatis ingat target &amp; progres SKD Anda</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup Tutor AI"
                  className="rounded-lg p-1.5 text-ink2 hover:bg-sand hover:text-ink"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <TutorChat compact />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
