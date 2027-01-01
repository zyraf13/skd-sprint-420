'use client';

import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Button, EmptyState, Field, inputCls } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { seedCheatsheets } from '@/data/seedCheatsheets';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { CheatSection, CheatSheetEntry, Subtest } from '@/types/study';

const builtIn = seedCheatsheets.filter((c) => !c.custom);

function SectionView({ s }: { s: CheatSection }) {
  return (
    <div className="space-y-2">
      {s.heading && <h4 className="text-sm font-semibold text-ink">{s.heading}</h4>}
      {s.lines && (
        <ul className="space-y-1.5 text-sm text-ink2">
          {s.lines.map((l, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink3" />
              <span>{l}</span>
            </li>
          ))}
        </ul>
      )}
      {s.table && (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="bg-sand text-xs text-ink2">
              <tr>
                {s.table.head.map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line align-top">
                  {r.map((c, j) => (
                    <td key={j} className={clsx('px-3 py-2', j === 0 ? 'font-semibold text-ink' : 'text-ink2')}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {s.tip && <p className="rounded-lg border border-warn/25 bg-warn-bg px-3 py-2 text-sm text-warn">💡 {s.tip}</p>}
    </div>
  );
}

function highlight(text: string, q: string) {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-warn-bg px-0.5 text-ink">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

function matches(e: CheatSheetEntry, q: string) {
  if (!q) return true;
  const hay = [e.title, e.summary, e.category, e.tags.join(' '), ...e.sections.flatMap((s) => [s.heading ?? '', ...(s.lines ?? []), s.tip ?? '', ...(s.table ? [...s.table.head, ...s.table.rows.flat()] : [])])]
    .join(' ')
    .toLowerCase();
  return hay.includes(q.toLowerCase());
}

export function CheatSheetView() {
  const custom = useStudyStore((s) => s.customSheets);
  const add = useStudyStore((s) => s.addSheet);
  const update = useStudyStore((s) => s.updateSheet);
  const del = useStudyStore((s) => s.deleteSheet);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Semua');
  const [openIds, setOpenIds] = useState<Set<string>>(new Set([builtIn[0].id]));
  const [editing, setEditing] = useState<CheatSheetEntry | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const all = useMemo(() => [...builtIn, ...custom], [custom]);
  const cats = useMemo(() => ['Semua', ...Array.from(new Set(all.map((a) => a.category)))], [all]);
  const list = all.filter((e) => (cat === 'Semua' || e.category === cat) && matches(e, q));

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink3" />
          <input className={clsx(inputCls, 'pl-9')} placeholder="Cari rumus, trik, kata kunci… (mis. figural, diskon)" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} /> Tambah catatan
        </Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={clsx('rounded-full border px-3 py-1 text-xs font-medium', cat === c ? 'border-accent bg-accent text-white' : 'border-line bg-surface text-ink2 hover:bg-sand')}
          >
            {c}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState title="Tidak ada hasil" body="Coba kata kunci lain atau tambahkan catatan sendiri." />
      ) : (
        <div className="space-y-2.5">
          {list.map((e) => {
            const open = openIds.has(e.id) || (q.length > 1 && true);
            return (
              <div key={e.id} className="rounded-xl border border-line bg-surface shadow-card">
                <button onClick={() => toggle(e.id)} className="flex w-full items-start gap-3 p-4 text-left" aria-expanded={open}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="navy">{e.category}</Badge>
                      {e.custom && <Badge tone="teal">Catatan saya</Badge>}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-ink">{highlight(e.title, q)}</p>
                    <p className="mt-0.5 text-sm text-ink2">{highlight(e.summary, q)}</p>
                  </div>
                  <ChevronDown size={18} className={clsx('mt-1 shrink-0 text-ink3 transition-transform', open && 'rotate-180')} />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="space-y-4 border-t border-line p-4">
                        {e.sections.map((s, i) => (
                          <SectionView key={i} s={s} />
                        ))}
                        {e.custom && (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditing(e);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil size={13} /> Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => {
                                if (window.confirm('Hapus catatan ini?')) {
                                  del(e.id);
                                  toast('Catatan dihapus.', 'info');
                                }
                              }}
                            >
                              <Trash2 size={13} /> Hapus
                            </Button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      <SheetForm
        open={formOpen}
        editing={editing}
        onClose={() => setFormOpen(false)}
        onSave={(v) => {
          if (editing) update(editing.id, v);
          else add(v);
          toast('Cheat sheet tersimpan.', 'success');
          setFormOpen(false);
        }}
      />
    </div>
  );
}

function SheetForm({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: CheatSheetEntry | null;
  onClose: () => void;
  onSave: (v: Omit<CheatSheetEntry, 'id' | 'custom'>) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Catatan Saya');
  const [subtest, setSubtest] = useState<Subtest>('TIU');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [seeded, setSeeded] = useState<string | null>(null);

  // isi ulang form ketika dibuka (render-phase sync agar sederhana)
  const key = open ? (editing?.id ?? 'new') : null;
  if (key !== seeded) {
    setSeeded(key);
    if (open) {
      setTitle(editing?.title ?? '');
      setCategory(editing?.category ?? 'Catatan Saya');
      setSubtest(editing?.subtest ?? 'TIU');
      setSummary(editing?.summary ?? '');
      setBody(editing ? editing.sections.flatMap((s) => s.lines ?? []).join('\n') : '');
      setTags(editing?.tags.join(', ') ?? '');
    }
  }

  const save = () => {
    if (!title.trim()) return toast('Judul wajib diisi.', 'error');
    onSave({
      title: title.trim(),
      category: category.trim() || 'Catatan Saya',
      subtest,
      summary: summary.trim() || title.trim(),
      sections: [{ lines: body.split('\n').map((l) => l.trim()).filter(Boolean) }],
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Catatan' : 'Tambah Catatan Cheat Sheet'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" onClick={save}>
            Simpan
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Judul">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori">
            <input className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} />
          </Field>
          <Field label="Subtes">
            <select className={inputCls} value={subtest} onChange={(e) => setSubtest(e.target.value as Subtest)}>
              <option>TIU</option>
              <option>TWK</option>
              <option>TKP</option>
            </select>
          </Field>
        </div>
        <Field label="Ringkasan 1 kalimat">
          <input className={inputCls} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>
        <Field label="Isi (satu poin per baris)">
          <textarea className={inputCls} rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Field label="Tag (pisahkan koma)">
          <input className={inputCls} value={tags} onChange={(e) => setTags(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
