'use client';

import clsx from 'clsx';
import { CheckCircle2, Circle, ClipboardList, ImageIcon, Layers, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CODES, CODE_META } from '@/components/charts/MistakeDonut';
import { ErrorFlashcardMode } from '@/components/error-log/ErrorFlashcardMode';
import { ErrorFormModal } from '@/components/error-log/ErrorFormModal';
import { Modal } from '@/components/ui/Modal';
import { Badge, Button, Card, EmptyState, PageHeader, inputCls } from '@/components/ui/primitives';
import { SUBTESTS } from '@/lib/diagnostic';
import { shortDate } from '@/lib/date';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { ErrorLogItem, MistakeCode, Subtest } from '@/types/study';

export default function ErrorLogPage() {
  const errors = useStudyStore((s) => s.errors);
  const tryouts = useStudyStore((s) => s.tryouts);
  const del = useStudyStore((s) => s.deleteError);
  const update = useStudyStore((s) => s.updateError);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ErrorLogItem | null>(null);
  const [mode, setMode] = useState<'list' | 'review'>('list');
  const [reviewPool, setReviewPool] = useState<ErrorLogItem[]>([]);
  const [zoom, setZoom] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [fSub, setFSub] = useState<Subtest | ''>('');
  const [fCode, setFCode] = useState<MistakeCode | ''>('');
  const [fStatus, setFStatus] = useState<'' | 'open' | 'done'>('');
  const [fTo, setFTo] = useState('');

  const filtered = useMemo(
    () =>
      errors.filter(
        (e) =>
          (!fSub || e.subtest === fSub) &&
          (!fCode || e.mistakeCode === fCode) &&
          (!fStatus || (fStatus === 'open' ? !e.mastered : e.mastered)) &&
          (!fTo || (fTo === 'none' ? !e.tryoutId : e.tryoutId === fTo)) &&
          (!q || `${e.topic} ${e.questionSummary} ${e.quickTrick}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [errors, q, fSub, fCode, fStatus, fTo],
  );

  const open = errors.filter((e) => !e.mastered);
  const reviewable = filtered.filter((e) => !e.mastered);
  const counts = CODES.map((c) => ({ c, n: errors.filter((e) => e.mistakeCode === c).length }));

  const startReview = () => {
    if (reviewable.length === 0) return toast('Tidak ada kartu Belum Dikuasai pada filter ini.', 'info');
    setReviewPool(reviewable);
    setMode('review');
  };

  if (mode === 'review') {
    return (
      <div>
        <PageHeader title="Review Ulang" subtitle="Flashcard Belum Dikuasai — tebak dulu, baru buka triknya." />
        <ErrorFlashcardMode pool={reviewPool} onExit={() => setMode('list')} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Audit Kesalahan"
        icon={<ClipboardList size={20} />}
        title="Error Log & Analyzer 4 Kode"
        subtitle="Setiap soal salah wajib diberi kode penyebab K / C / W / T dan satu kalimat pelajaran."
        action={
          <div className="flex gap-2">
            <Button onClick={startReview} disabled={reviewable.length === 0}>
              <Layers size={16} /> Review Flashcard ({reviewable.length})
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus size={16} /> Catat Soal Salah
            </Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-5">
        <Card className="p-4">
          <p className="text-xs text-ink2">Total / Belum dikuasai</p>
          <p className="tnum mt-1 text-2xl font-bold">
            {errors.length} <span className="text-base font-medium text-warn">/ {open.length}</span>
          </p>
        </Card>
        {counts.map(({ c, n }) => (
          <Card key={c} className="p-4">
            <div className="flex items-center gap-2">
              <span className="tnum flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: CODE_META[c].color }}>
                {c}
              </span>
              <span className="text-xs text-ink2">{CODE_META[c].label}</span>
            </div>
            <p className="tnum mt-1 text-2xl font-bold">{n}</p>
          </Card>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink3" />
          <input className={clsx(inputCls, 'pl-9')} placeholder="Cari topik, ringkasan, trik…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={clsx(inputCls, 'w-auto')} value={fSub} onChange={(e) => setFSub(e.target.value as Subtest | '')} aria-label="Filter subtes">
          <option value="">Semua subtes</option>
          {SUBTESTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className={clsx(inputCls, 'w-auto')} value={fCode} onChange={(e) => setFCode(e.target.value as MistakeCode | '')} aria-label="Filter kode">
          <option value="">Semua kode</option>
          {CODES.map((c) => (
            <option key={c} value={c}>
              {c} — {CODE_META[c].label}
            </option>
          ))}
        </select>
        <select className={clsx(inputCls, 'w-auto')} value={fStatus} onChange={(e) => setFStatus(e.target.value as '' | 'open' | 'done')} aria-label="Filter status">
          <option value="">Semua status</option>
          <option value="open">Belum dikuasai</option>
          <option value="done">Dikuasai</option>
        </select>
        <select className={clsx(inputCls, 'w-auto')} value={fTo} onChange={(e) => setFTo(e.target.value)} aria-label="Filter Try Out">
          <option value="">Semua sumber</option>
          <option value="none">Latihan mandiri</option>
          {tryouts.map((t) => (
            <option key={t.id} value={t.id}>
              {t.packageName}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Layers size={28} />}
          title={errors.length === 0 ? 'Error Log masih kosong' : 'Tidak ada hasil'}
          body={errors.length === 0 ? 'Catat soal salah pertama Anda. Tempel screenshot dengan Ctrl+V agar mudah ditinjau ulang.' : 'Ubah filter atau kata kunci pencarian.'}
          action={
            errors.length === 0 ? (
              <Button variant="primary" onClick={() => setFormOpen(true)}>
                <Plus size={16} /> Catat Soal Salah
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((e) => {
            const src = tryouts.find((t) => t.id === e.tryoutId)?.packageName ?? 'Latihan mandiri';
            return (
              <Card key={e.id} className={clsx('flex flex-col p-4', e.mastered && 'bg-safe-bg/30')}>
                <div className="flex items-start gap-2">
                  <span className="tnum mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white" style={{ background: CODE_META[e.mistakeCode].color }}>
                    {e.mistakeCode}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="navy">{e.subtest}</Badge>
                      <span className="text-sm font-semibold">{e.topic}</span>
                    </div>
                    <p className="text-[11px] text-ink3">
                      {src} · {shortDate(e.createdAt.slice(0, 10))} · direview {e.reviewCount}×
                    </p>
                  </div>
                  <button
                    onClick={() => update(e.id, { mastered: !e.mastered })}
                    title={e.mastered ? 'Tandai belum dikuasai' : 'Tandai dikuasai'}
                    aria-label="Ubah status dikuasai"
                    className={e.mastered ? 'text-safe' : 'text-ink3 hover:text-safe'}
                  >
                    {e.mastered ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                  </button>
                </div>
                {e.imageDataUrl && (
                  <button onClick={() => setZoom(e.imageDataUrl!)} className="group relative mt-3 overflow-hidden rounded-lg border border-line bg-sand/40" aria-label="Perbesar gambar">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.imageDataUrl} alt="Lampiran soal" className="max-h-44 w-full object-contain" />
                    <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded bg-ink/70 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                      <ImageIcon size={10} /> Perbesar
                    </span>
                  </button>
                )}
                <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-ink">{e.questionSummary}</p>
                <p className="mt-2 rounded-lg bg-accent-soft px-3 py-2 text-sm font-medium text-accent">💡 {e.quickTrick}</p>
                <div className="mt-3 flex justify-end gap-1">
                  <button
                    onClick={() => {
                      setEditing(e);
                      setFormOpen(true);
                    }}
                    aria-label="Edit"
                    className="rounded-md p-2 text-ink2 hover:bg-sand"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('Hapus catatan ini?')) {
                        del(e.id);
                        toast('Catatan dihapus.', 'info');
                      }
                    }}
                    aria-label="Hapus"
                    className="rounded-md p-2 text-ink2 hover:bg-risk-bg hover:text-risk"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ErrorFormModal open={formOpen} onClose={() => setFormOpen(false)} editing={editing} />

      <Modal open={zoom !== null} onClose={() => setZoom(null)} title="Lampiran" size="xl">
        {zoom && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={zoom} alt="Lampiran" className="mx-auto max-h-[70vh] w-auto object-contain" />
        )}
      </Modal>
    </div>
  );
}
