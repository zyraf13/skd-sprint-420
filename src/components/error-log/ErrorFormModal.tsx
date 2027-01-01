'use client';

import clsx from 'clsx';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, Field, inputCls } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { CODE_META, CODES } from '@/components/charts/MistakeDonut';
import { CODE_DEFAULT, TOPICS } from '@/data/topics';
import { compressImage, imageFromClipboard } from '@/lib/image';
import { SUBTESTS } from '@/lib/diagnostic';
import { useStudyStore, type NewErrorInput } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { ErrorLogItem, MistakeCode, Subtest } from '@/types/study';

export interface ErrorFormPrefill {
  subtest?: Subtest;
  topic?: string;
  mistakeCode?: MistakeCode;
  questionSummary?: string;
  quickTrick?: string;
  tryoutId?: string;
}

export function ErrorFormModal({
  open,
  onClose,
  editing,
  prefill,
}: {
  open: boolean;
  onClose: () => void;
  editing: ErrorLogItem | null;
  prefill?: ErrorFormPrefill;
}) {
  const tryouts = useStudyStore((s) => s.tryouts);
  const add = useStudyStore((s) => s.addError);
  const update = useStudyStore((s) => s.updateError);

  const [subtest, setSubtest] = useState<Subtest>('TIU');
  const [topic, setTopic] = useState(TOPICS.TIU[0]);
  const [custom, setCustom] = useState('');
  const [code, setCode] = useState<MistakeCode>('K');
  const [summary, setSummary] = useState('');
  const [trick, setTrick] = useState('');
  const [tryoutId, setTryoutId] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const src = editing ?? prefill;
    const st = src?.subtest ?? 'TIU';
    setSubtest(st);
    const t = src?.topic ?? TOPICS[st][0];
    if (TOPICS[st].includes(t)) {
      setTopic(t);
      setCustom('');
    } else {
      setTopic('Lainnya');
      setCustom(t);
    }
    setCode(src?.mistakeCode ?? CODE_DEFAULT[st]);
    setSummary(src?.questionSummary ?? '');
    setTrick(src?.quickTrick ?? '');
    setTryoutId(src?.tryoutId ?? '');
    setImage(editing?.imageDataUrl);
  }, [open, editing, prefill]);

  const handleFile = async (f: Blob | null | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const url = await compressImage(f);
      setImage(url);
      toast(`Gambar dikompres (${Math.round(url.length / 1024)} KB).`, 'success');
      requestAnimationFrame(() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    } catch {
      toast('Gagal memproses gambar.', 'error');
    } finally {
      setBusy(false);
    }
  };

  // Ctrl+V di mana pun saat modal terbuka
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const f = imageFromClipboard(e);
      if (f) {
        e.preventDefault();
        void handleFile(f);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [open]);

  const changeSubtest = (s: Subtest) => {
    setSubtest(s);
    setTopic(TOPICS[s][0]);
    setCustom('');
    setCode(CODE_DEFAULT[s]);
  };

  const submit = () => {
    const finalTopic = topic === 'Lainnya' ? custom.trim() || 'Lainnya' : topic;
    if (!summary.trim()) return toast('Ringkasan soal wajib diisi.', 'error');
    if (!trick.trim()) return toast('Isi "Trik Cepat / Pelajaran 1 Kalimat".', 'error');
    const base: NewErrorInput = {
      subtest,
      topic: finalTopic,
      mistakeCode: code,
      questionSummary: summary.trim(),
      quickTrick: trick.trim(),
      tryoutId: tryoutId || undefined,
      imageDataUrl: image,
    };
    if (editing) {
      update(editing.id, { ...base, imageDataUrl: image });
      toast('Catatan diperbarui.', 'success');
    } else {
      add(base);
      toast('Tersimpan ke Error Log.', 'success');
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? 'Edit Catatan Soal Salah' : 'Catat Soal Salah'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            Simpan
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Subtes">
            <select className={inputCls} value={subtest} onChange={(e) => changeSubtest(e.target.value as Subtest)}>
              {SUBTESTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Subtopik">
            <select className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)}>
              {TOPICS[subtest].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Sumber">
            <select className={inputCls} value={tryoutId} onChange={(e) => setTryoutId(e.target.value)}>
              <option value="">Latihan mandiri</option>
              {[...tryouts]
                .sort((a, b) => (a.date < b.date ? 1 : -1))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.packageName}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        {topic === 'Lainnya' && (
          <Field label="Nama subtopik">
            <input className={inputCls} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="mis. Persamaan Linear" />
          </Field>
        )}

        <div>
          <p className="mb-1.5 text-xs font-medium text-ink2">Kode penyebab (wajib)</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CODES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCode(c)}
                aria-pressed={code === c}
                className={clsx(
                  'rounded-lg border p-2.5 text-left transition-colors',
                  code === c ? 'border-transparent text-white' : 'border-line bg-surface hover:bg-sand',
                )}
                style={code === c ? { background: CODE_META[c].color } : undefined}
              >
                <span className="tnum text-lg font-bold">{c}</span>
                <span className={clsx('block text-xs font-semibold', code !== c && 'text-ink')}>{CODE_META[c].label}</span>
                <span className={clsx('block text-[10px] leading-tight', code === c ? 'text-white/80' : 'text-ink3')}>{CODE_META[c].hint}</span>
              </button>
            ))}
          </div>
          {subtest !== 'TKP' && code === 'T' && <p className="mt-1.5 text-xs text-warn">Kode T biasanya untuk TKP (skor 1–2).</p>}
        </div>

        <Field label="Ringkasan soal">
          <textarea className={inputCls} rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Inti soal / apa yang membuat salah" />
        </Field>
        <Field label="Trik Cepat / Pelajaran 1 kalimat">
          <input className={inputCls} value={trick} onChange={(e) => setTrick(e.target.value)} placeholder="mis. Berbalik nilai: balik pecahannya" />
        </Field>

        <div>
          <p className="mb-1.5 text-xs font-medium text-ink2">Screenshot soal / pembahasan</p>
          {image ? (
            <div ref={previewRef} className="relative overflow-hidden rounded-xl border border-line bg-sand/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="Lampiran soal" className="mx-auto max-h-72 w-auto object-contain" />
              <button
                type="button"
                onClick={() => setImage(undefined)}
                className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-surface/95 px-2 py-1 text-xs font-medium text-risk shadow-card hover:bg-risk-bg"
              >
                <Trash2 size={12} /> Hapus
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = Array.from(e.dataTransfer.files).find((x) => x.type.startsWith('image/'));
                void handleFile(f);
              }}
              className={clsx(
                'flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors',
                dragging ? 'border-accent bg-accent-soft' : 'border-line bg-sand/40',
              )}
            >
              <UploadCloud size={22} className="text-ink3" />
              <p className="text-sm text-ink">
                <kbd className="rounded border border-line bg-surface px-1.5 text-xs">Ctrl</kbd>+<kbd className="rounded border border-line bg-surface px-1.5 text-xs">V</kbd> untuk paste screenshot, atau seret & lepas gambar
              </p>
              <p className="text-[11px] text-ink3">Otomatis dikompres WebP/JPEG maks 800px agar penyimpanan tidak cepat penuh.</p>
              <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
                <ImagePlus size={14} /> {busy ? 'Memproses…' : 'Pilih file'}
              </Button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void handleFile(e.target.files?.[0])} />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
