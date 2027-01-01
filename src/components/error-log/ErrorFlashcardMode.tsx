'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Eye, Repeat, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/primitives';
import { CODE_META } from '@/components/charts/MistakeDonut';
import { useStudyStore } from '@/store/useStudyStore';
import type { ErrorLogItem } from '@/types/study';

/** Mode Review Ulang: sembunyikan trik → buka → Dikuasai / Ulangi Lagi */
export function ErrorFlashcardMode({ pool, onExit }: { pool: ErrorLogItem[]; onExit: () => void }) {
  const reviewError = useStudyStore((s) => s.reviewError);
  const tryouts = useStudyStore((s) => s.tryouts);
  const initial = useMemo(() => pool.map((p) => p.id), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [queue, setQueue] = useState<string[]>(initial);
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState({ mastered: 0, again: 0 });
  const total = initial.length;

  const live = useStudyStore((s) => s.errors);
  const current = live.find((e) => e.id === queue[0]);

  const answer = (mastered: boolean) => {
    if (!current) return;
    reviewError(current.id, mastered);
    setStats((s) => ({ mastered: s.mastered + (mastered ? 1 : 0), again: s.again + (mastered ? 0 : 1) }));
    setQueue((q) => (mastered ? q.slice(1) : [...q.slice(1), q[0]]));
    setRevealed(false);
  };

  if (total === 0) {
    return <EmptyState icon={<Trophy size={28} />} title="Tidak ada kartu untuk di-review" body="Semua catatan sudah Dikuasai atau filter terlalu sempit." action={<Button onClick={onExit}>Kembali</Button>} />;
  }

  if (!current) {
    return (
      <Card className="p-8 text-center">
        <Trophy size={36} className="mx-auto text-safe" />
        <h3 className="mt-3 text-lg font-bold">Sesi review selesai</h3>
        <p className="mt-1 text-sm text-ink2">
          {stats.mastered} kartu dikuasai · {stats.again} kali "Ulangi Lagi" · {total} kartu total
        </p>
        <Button className="mt-5" variant="primary" onClick={onExit}>
          Kembali ke daftar
        </Button>
      </Card>
    );
  }

  const done = total - queue.length;
  const source = tryouts.find((t) => t.id === current.tryoutId)?.packageName ?? 'Latihan mandiri';

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between text-xs text-ink2">
        <button onClick={onExit} className="font-medium hover:underline">
          ← Keluar
        </button>
        <span className="tnum">
          Dikuasai {stats.mastered}/{total} · antrean {queue.length}
        </span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-sand">
        <motion.div className="h-full bg-safe" animate={{ width: `${(done / total) * 100}%` }} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={current.id + stats.again + stats.mastered} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{current.subtest}</Badge>
              <span className="text-sm font-semibold">{current.topic}</span>
              <span className="tnum ml-auto flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: CODE_META[current.mistakeCode].color }}>
                {current.mistakeCode}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-ink3">
              {source} · direview {current.reviewCount}×
            </p>

            {current.imageDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current.imageDataUrl} alt="Soal" className="mt-4 max-h-80 w-full rounded-lg border border-line bg-sand/40 object-contain" />
            )}
            <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-ink">{current.questionSummary}</p>

            <div className="mt-5 min-h-[88px]">
              {revealed ? (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-accent/20 bg-accent-soft p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">Trik cepat</p>
                  <p className="mt-1 text-base font-medium text-ink">{current.quickTrick}</p>
                </motion.div>
              ) : (
                <button onClick={() => setRevealed(true)} className="flex h-[88px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-sm font-medium text-ink2 hover:bg-sand">
                  <Eye size={18} /> Coba jawab dulu, lalu klik untuk membuka trik
                </button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button size="lg" disabled={!revealed} onClick={() => answer(false)}>
                <Repeat size={18} /> Ulangi Lagi
              </Button>
              <Button size="lg" variant="teal" disabled={!revealed} onClick={() => answer(true)}>
                <CheckCircle2 size={18} /> Dikuasai
              </Button>
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
