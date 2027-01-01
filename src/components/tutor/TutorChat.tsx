'use client';

import clsx from 'clsx';
import {
  AlertTriangle,
  Bot,
  Brain,
  ChevronDown,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button } from '@/components/ui/primitives';
import { compressImage, imageFromClipboard } from '@/lib/image';
import { buildProgressContext } from '@/lib/progressContext';
import { useStudyStore } from '@/store/useStudyStore';
import { useTutorStore } from '@/store/useTutorStore';
import { toast } from '@/store/useToastStore';

const MODEL_LABELS: Record<string, string> = {
  'ngodeai/gemini-3.5-flash-lite': 'Gemini',
  'ngodeai/glm-5.3-flash': 'GLM',
  'ngodeai/deepseek-v4-pro': 'DeepSeek',
};

function friendlyModel(id?: string): string {
  if (!id) return 'AI';
  return MODEL_LABELS[id] ?? (id.includes('gemini') ? 'Gemini' : id.includes('glm') ? 'GLM' : id.includes('deepseek') ? 'DeepSeek' : id);
}

const QUICK_PROMPTS = [
  'Evaluasi progres saya saat ini & apa fokus terbaik hari ini?',
  'Jelaskan trik cepat TIU Perbandingan Berbalik Nilai + contoh soal',
  'Buatkan 2 soal latihan dari subtes terlemah saya',
  'Bantu bedah pola kesalahan di Error Log saya',
];

/** Bersihkan sintaks LaTeX ringan agar tidak tampil mentah seperti $\ge$ atau $\le$ */
function cleanLatex(raw: string): string {
  return raw
    .replace(/\$?\s*\\(?:ge|geq)\s*\$?/g, '≥')
    .replace(/\$?\s*\\(?:le|leq)\s*\$?/g, '≤')
    .replace(/\$?\s*\\times\s*\$?/g, '×')
    .replace(/\$?\s*\\div\s*\$?/g, '÷')
    .replace(/\$?\s*\\(?:to|rightarrow)\s*\$?/g, '→')
    .replace(/\$?\s*\\approx\s*\$?/g, '≈')
    .replace(/\$?\s*\\neq\s*\$?/g, '≠')
    .replace(/\$?\s*\\pm\s*\$?/g, '±')
    .replace(/\$([^$\n]{1,40})\$/g, '$1');
}

function FormattedText({ text }: { text: string }) {
  const cleaned = cleanLatex(text);
  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
    return parts.map((p, idx) => {
      if (p.startsWith('**') && p.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-ink">
            {p.slice(2, -2)}
          </strong>
        );
      }
      if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
        return (
          <em key={idx} className="italic text-ink">
            {p.slice(1, -1)}
          </em>
        );
      }
      if (p.startsWith('`') && p.endsWith('`')) {
        return (
          <code key={idx} className="tnum rounded bg-sand px-1.5 py-0.5 text-[12px] text-accent">
            {p.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{p}</span>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {cleaned.split('\n').map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <p key={i} className="pt-1 text-sm font-bold text-ink">
              {renderInline(trimmed.replace(/^#{1,3}\s+/, ''))}
            </p>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
              <span>{renderInline(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const [, num, rest] = trimmed.match(/^(\d+\.)\s+(.*)$/) ?? [];
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="tnum shrink-0 font-semibold text-accent">{num}</span>
              <span>{renderInline(rest ?? trimmed)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

export function TutorChat({ compact = false }: { compact?: boolean }) {
  const messages = useTutorStore((s) => s.messages);
  const selectedModel = useTutorStore((s) => s.selectedModel);
  const setSelectedModel = useTutorStore((s) => s.setSelectedModel);
  const addMessage = useTutorStore((s) => s.addMessage);
  const clearMessages = useTutorStore((s) => s.clearMessages);

  const accountId = useStudyStore((s) => s.accountId);
  const profile = useStudyStore((s) => s.profile);
  const schedule = useStudyStore((s) => s.schedule);
  const tryouts = useStudyStore((s) => s.tryouts);
  const errors = useStudyStore((s) => s.errors);
  const customSheets = useStudyStore((s) => s.customSheets);
  const drillSessions = useStudyStore((s) => s.drillSessions);
  const activityDates = useStudyStore((s) => s.activityDates);

  const progressContext = useMemo(
    () => buildProgressContext({ accountId, profile, schedule, tryouts, errors, customSheets, drillSessions, activityDates }),
    [accountId, profile, schedule, tryouts, errors, customSheets, drillSessions, activityDates],
  );

  const [input, setInput] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ configured: boolean; model: string; models: { id: string; label: string; desc: string }[] } | null>(null);
  const [showCtx, setShowCtx] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/tutor')
      .then((r) => r.json())
      .then((d) => {
        setStatus(d);
        if (Array.isArray(d.models) && d.models.length > 0 && !d.models.some((m: { id: string }) => m.id === selectedModel)) {
          setSelectedModel(d.model || d.models[0].id);
        }
      })
      .catch(() => setStatus({ configured: false, model: 'ngodeai/gemini-3.5-flash-lite', models: [] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const attachFile = async (f: Blob | null | undefined) => {
    if (!f) return;
    try {
      const url = await compressImage(f, 800, 0.8);
      setImage(url);
      toast('Screenshot soal siap dikirim ke Tutor AI.', 'success');
    } catch {
      toast('Gagal memproses gambar.', 'error');
    }
  };

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if ((!text && !image) || loading) return;

    const outgoing = { role: 'user' as const, text: text || 'Tolong bahas soal pada gambar ini.', imageDataUrl: image };
    const nextHistory = [...messages.map(({ role, text: t, imageDataUrl }) => ({ role, text: t, imageDataUrl })), outgoing];

    addMessage(outgoing);
    setInput('');
    setImage(undefined);
    setLoading(true);

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextHistory, progressContext, model: selectedModel }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        addMessage({
          role: 'model',
          text: `⚠️ ${data?.error || (res.status === 504 ? 'Model butuh waktu terlalu lama. Coba ulangi atau pilih Gemini.' : `Terjadi kesalahan (${res.status}) saat menghubungi server AI.`)}`,
        });
      } else if (data?.reply) {
        addMessage({ role: 'model', text: data.reply, modelUsed: data.model });
      } else {
        addMessage({ role: 'model', text: '⚠️ Jawaban kosong dari server AI. Coba kirim ulang.' });
      }
    } catch {
      addMessage({
        role: 'model',
        text: '⚠️ Tidak dapat terhubung ke server. Pastikan aplikasi masih berjalan dan koneksi internet aktif.',
      });
    } finally {
      setLoading(false);
    }
  };

  const doneDays = schedule.filter((d) => d.completed).length;
  const openErrors = errors.filter((e) => !e.mastered).length;
  const models = status?.models ?? [];

  return (
    <div className={clsx('flex flex-col', compact ? 'h-full' : 'h-[calc(100vh-13rem)] min-h-[520px]')}>
      {/* Bar Status Memori Progres + Pemilih Model NgodeAI */}
      <div className="mb-3 space-y-2 rounded-xl border border-line bg-sand/70 px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowCtx((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-accent"
          >
            <Brain size={14} className="text-teal" />
            <span>Memori Progres Aktif</span>
            <Badge tone="teal" className="tnum">
              {doneDays}/28 hari · {tryouts.length} TO · {openErrors} error
            </Badge>
            <ChevronDown size={14} className={clsx('text-ink3 transition-transform', showCtx && 'rotate-180')} />
          </button>

          <div className="flex items-center gap-2">
            {status && (
              <Badge tone={status.configured ? 'safe' : 'warn'}>
                {status.configured ? friendlyModel(selectedModel) : 'API Key belum diatur'}
              </Badge>
            )}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Mulai percakapan baru? Riwayat chat akan dibersihkan, tapi memori progres belajar tetap terbaca otomatis.')) {
                    clearMessages();
                  }
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink2 hover:bg-surface hover:text-risk"
                title="Percakapan baru"
              >
                <Trash2 size={12} /> Bersihkan
              </button>
            )}
          </div>
        </div>

        {/* Pilihan 3 Model AI (tampil di mobile / drawer; di desktop juga ada di sidebar kiri) */}
        {models.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-2">
            <span className="text-[11px] font-medium text-ink3">Model:</span>
            {models.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModel(m.id)}
                title={m.desc}
                className={clsx(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all',
                  selectedModel === m.id
                    ? 'border-accent bg-accent text-white shadow-sm'
                    : 'border-line bg-surface text-ink2 hover:border-accent/40 hover:text-ink',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {showCtx && (
          <pre className="mt-2 max-h-40 overflow-auto rounded-lg border border-line bg-surface p-2.5 font-mono text-[11px] leading-relaxed text-ink2">
            {progressContext}
          </pre>
        )}
      </div>

      {/* Peringatan jika API key belum dipasang */}
      {status && !status.configured && (
        <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-warn/30 bg-warn-bg px-3.5 py-2.5 text-xs text-warn">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">NGODEAI_API_KEY (atau GEMINI_API_KEY) belum diatur.</p>
            <p className="text-ink2">
              Tambahkan <code className="rounded bg-surface px-1 py-0.5 text-ink">NGODEAI_API_KEY=kunci_anda</code> di file{' '}
              <code className="rounded bg-surface px-1 py-0.5 text-ink">.env.local</code> (atau Environment Variables di Vercel), lalu restart server.
            </p>
          </div>
        </div>
      )}

      {/* Daftar Pesan */}
      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 px-5 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-teal text-white shadow-md">
              <Sparkles size={22} />
            </span>
            <h3 className="mt-3 text-base font-bold text-ink">Halo {profile.displayName}! Saya Tutor AI SKD Anda</h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-ink2">
              Saya otomatis membaca target <b>{profile.targets.total}+</b> ({profile.institution}), jadwal 28 hari, riwayat Try Out, dan Error Log Anda. Paste screenshot soal dengan{' '}
              <kbd className="rounded border border-line bg-sand px-1">Ctrl</kbd>+<kbd className="rounded border border-line bg-sand px-1">V</kbd>.
            </p>
            <div className="mt-5 grid w-full max-w-lg gap-2 sm:grid-cols-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void send(q)}
                  className="rounded-xl border border-line bg-surface px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-accent hover:bg-accent-soft"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} className={clsx('flex gap-2.5', isUser ? 'justify-end' : 'justify-start')}>
                {!isUser && (
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-teal text-white">
                    <Bot size={15} />
                  </span>
                )}
                <div
                  className={clsx(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm',
                    isUser ? 'rounded-tr-sm bg-accent text-white' : 'rounded-tl-sm border border-line bg-surface text-ink',
                  )}
                >
                  {m.imageDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.imageDataUrl} alt="Lampiran soal" className="mb-2 max-h-56 rounded-lg border border-white/20 object-contain" />
                  )}
                  {isUser ? <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.text}</p> : <FormattedText text={m.text} />}
                  {!isUser && m.modelUsed && <p className="mt-1.5 text-[10px] text-ink3">{friendlyModel(m.modelUsed)}</p>}
                </div>
                {isUser && (
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sand text-ink2">
                    <User size={15} />
                  </span>
                )}
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-teal text-white">
              <Bot size={15} />
            </span>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs text-ink2">
              <Loader2 size={14} className="animate-spin text-accent" /> Tutor AI sedang menganalisis progres &amp; menyusun jawaban…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Area */}
      <div className="mt-3 rounded-2xl border border-line bg-surface p-2.5 shadow-sm">
        {image && (
          <div className="relative mb-2 inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Pratinjau soal" className="h-20 rounded-lg border border-line object-contain" />
            <button
              type="button"
              onClick={() => setImage(undefined)}
              aria-label="Hapus gambar"
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-risk text-white shadow"
            >
              <X size={11} />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Lampirkan gambar soal"
            aria-label="Lampirkan gambar soal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-sand text-ink2 transition-colors hover:text-accent"
          >
            <ImagePlus size={18} />
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void attachFile(e.target.files?.[0])} />

          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={(e) => {
              const f = imageFromClipboard(e);
              if (f) {
                e.preventDefault();
                void attachFile(f);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder="Tanya materi, evaluasi skor, atau Ctrl+V screenshot soal…"
            className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-sm text-ink placeholder:text-ink3 focus:outline-none"
          />

          <Button
            variant="primary"
            onClick={() => void send()}
            disabled={loading || (!input.trim() && !image)}
            className="h-10 shrink-0 rounded-xl px-4"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            <span className="hidden sm:inline">Kirim</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
