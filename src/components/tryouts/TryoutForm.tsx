'use client';

import { Plus, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Field, inputCls } from '@/components/ui/primitives';
import { todayISO } from '@/lib/date';
import { MAX_SCORE } from '@/lib/diagnostic';
import { toNumber } from '@/lib/roadmap';
import { useClockStore } from '@/store/useClockStore';
import { useStudyStore, type NewTryoutInput } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import type { TryoutRecord } from '@/types/study';

interface Props {
  editing: TryoutRecord | null;
  onDone: (id: string) => void;
  onCancelEdit: () => void;
}

const num = (v: string) => (v.trim() === '' ? null : Number(v));

export function TryoutForm({ editing, onDone, onCancelEdit }: Props) {
  const tryouts = useStudyStore((s) => s.tryouts);
  const schedule = useStudyStore((s) => s.schedule);
  const addTryout = useStudyStore((s) => s.addTryout);
  const updateTryout = useStudyStore((s) => s.updateTryout);
  const pending = useClockStore((s) => s.pendingDurationMin);
  const setPending = useClockStore((s) => s.setPendingDuration);

  const nextName = useMemo(() => {
    const nums = tryouts.map((t) => Number(t.packageName.match(/Part (\d+)/)?.[1] ?? 0));
    return `Try Out SKD Part ${Math.max(0, ...nums) + 1}`;
  }, [tryouts]);

  const today = todayISO();
  const linkedDay = editing ? schedule.find((d) => d.linkedTryoutId === editing.id)?.dayNumber : undefined;
  const defaultLink = useMemo(() => {
    const t = schedule.find((d) => d.mode === 'TRY_OUT' && !d.linkedTryoutId && d.date === today);
    return t?.dayNumber ?? '';
  }, [schedule, today]);

  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [type, setType] = useState<'NEW' | 'REPEAT'>('NEW');
  const [detail, setDetail] = useState(true);
  const [mode, setMode] = useState<'skor' | 'benar'>('skor');
  const [twk, setTwk] = useState('');
  const [tiu, setTiu] = useState('');
  const [tkp, setTkp] = useState('');
  const [totalDirect, setTotalDirect] = useState('');
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [link, setLink] = useState<number | ''>('');

  // reset / prefill
  useEffect(() => {
    if (editing) {
      setName(editing.packageName);
      setDate(editing.date);
      setType(editing.attemptType);
      const has = editing.twk !== null && editing.tiu !== null && editing.tkp !== null;
      setDetail(has);
      setMode('skor');
      setTwk(editing.twk?.toString() ?? '');
      setTiu(editing.tiu?.toString() ?? '');
      setTkp(editing.tkp?.toString() ?? '');
      setTotalDirect(has ? '' : String(editing.total));
      setDuration(String(editing.durationMin));
      setNotes(editing.notes ?? '');
      setLink(linkedDay ?? '');
    } else {
      setName(nextName);
      setDate(todayISO());
      setType('NEW');
      setDetail(true);
      setMode('skor');
      setTwk('');
      setTiu('');
      setTkp('');
      setTotalDirect('');
      setDuration('');
      setNotes('');
      setLink(defaultLink);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  useEffect(() => {
    if (!editing && !name) setName(nextName);
  }, [nextName, editing, name]);

  // durasi dari CAT timer
  useEffect(() => {
    if (pending && !editing) {
      setDuration(String(pending));
      toast(`Durasi ${pending} menit dari simulasi CAT diisi otomatis.`, 'info');
      setPending(null);
    }
  }, [pending, editing, setPending]);

  const scoreOf = (v: string, sub: 'TWK' | 'TIU') => {
    const n = num(v);
    if (n === null) return null;
    return mode === 'benar' ? n * 5 : n;
  };
  const twkScore = detail ? scoreOf(twk, 'TWK') : null;
  const tiuScore = detail ? scoreOf(tiu, 'TIU') : null;
  const tkpScore = detail ? num(tkp) : null;
  const total = detail ? (twkScore ?? 0) + (tiuScore ?? 0) + (tkpScore ?? 0) : num(totalDirect) ?? 0;

  const openTODays = schedule.filter((d) => d.mode === 'TRY_OUT' && (!d.linkedTryoutId || d.linkedTryoutId === editing?.id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const dur = num(duration);
    if (!name.trim()) return toast('Nama paket wajib diisi.', 'error');
    if (dur === null || dur < 1 || dur > 150) return toast('Durasi harus 1–150 menit.', 'error');
    if (detail) {
      if (twkScore === null || tiuScore === null || tkpScore === null) return toast('Lengkapi skor TWK, TIU, dan TKP.', 'error');
      if (twkScore < 0 || twkScore > MAX_SCORE.TWK) return toast(`Skor TWK maksimal ${MAX_SCORE.TWK}.`, 'error');
      if (tiuScore < 0 || tiuScore > MAX_SCORE.TIU) return toast(`Skor TIU maksimal ${MAX_SCORE.TIU}.`, 'error');
      if (tkpScore < 0 || tkpScore > MAX_SCORE.TKP) return toast(`Skor TKP maksimal ${MAX_SCORE.TKP}.`, 'error');
    } else if (!total || total < 0 || total > 550) {
      return toast('Total harus 1–550.', 'error');
    }
    const payload: NewTryoutInput = {
      date,
      packageName: name.trim(),
      attemptType: type,
      twk: detail ? twkScore : null,
      tiu: detail ? tiuScore : null,
      tkp: detail ? tkpScore : null,
      total,
      durationMin: dur,
      notes: notes.trim() || undefined,
      linkDay: link === '' ? null : link,
    };
    if (editing) {
      updateTryout(editing.id, payload);
      toast('Try Out diperbarui.', 'success');
      onDone(editing.id);
      onCancelEdit();
    } else {
      const id = addTryout(payload);
      toast(`${payload.packageName} tersimpan: ${total} poin.`, 'success');
      onDone(id);
      setName('');
      setTwk('');
      setTiu('');
      setTkp('');
      setTotalDirect('');
      setDuration('');
      setNotes('');
      setLink('');
    }
  };

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{editing ? `Edit: ${editing.packageName}` : 'Catat Try Out (±30 detik)'}</h2>
        {editing && (
          <Button size="sm" variant="ghost" onClick={onCancelEdit}>
            <X size={14} /> Batal
          </Button>
        )}
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-6">
          <Field label="Nama paket" className="sm:col-span-3">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Try Out SKD Part 30" />
          </Field>
          <Field label="Tanggal" className="sm:col-span-2">
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Durasi (menit)" className="sm:col-span-1">
            <input type="number" inputMode="numeric" className={`${inputCls} tnum`} value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="92" />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="inline-flex rounded-lg border border-line bg-sand p-0.5 text-xs font-medium">
            {(['NEW', 'REPEAT'] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setType(t)}
                className={`rounded-md px-3 py-1.5 ${type === t ? 'bg-surface text-ink shadow-card' : 'text-ink2'}`}
              >
                {t === 'NEW' ? 'Paket Baru' : 'Pengulangan'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-ink2">
            <input type="checkbox" checked={detail} onChange={(e) => setDetail(e.target.checked)} className="accent-accent" />
            Ada rincian subtes
          </label>
          {detail && (
            <div className="inline-flex rounded-lg border border-line bg-sand p-0.5 text-xs font-medium">
              {(['skor', 'benar'] as const).map((m) => (
                <button type="button" key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1.5 ${mode === m ? 'bg-surface text-ink shadow-card' : 'text-ink2'}`}>
                  {m === 'skor' ? 'Input skor' : 'Input jumlah benar'}
                </button>
              ))}
            </div>
          )}
        </div>

        {detail ? (
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label={mode === 'benar' ? 'TWK benar (/30)' : 'Skor TWK'} hint={mode === 'benar' ? `= ${(num(twk) ?? 0) * 5} poin` : `maks ${MAX_SCORE.TWK}`}>
              <input type="number" inputMode="numeric" className={`${inputCls} tnum`} value={twk} onChange={(e) => setTwk(e.target.value)} />
            </Field>
            <Field label={mode === 'benar' ? 'TIU benar (/35)' : 'Skor TIU'} hint={mode === 'benar' ? `= ${(num(tiu) ?? 0) * 5} poin` : `maks ${MAX_SCORE.TIU}`}>
              <input type="number" inputMode="numeric" className={`${inputCls} tnum`} value={tiu} onChange={(e) => setTiu(e.target.value)} />
            </Field>
            <Field label="Skor TKP" hint={mode === 'benar' ? 'TKP selalu skor langsung (1–5/soal)' : `maks ${MAX_SCORE.TKP}`}>
              <input type="number" inputMode="numeric" className={`${inputCls} tnum`} value={tkp} onChange={(e) => setTkp(e.target.value)} />
            </Field>
            <div className="flex flex-col justify-center rounded-lg border border-line bg-sand/60 px-3 py-2">
              <span className="text-[11px] text-ink2">Total otomatis</span>
              <span className="tnum text-2xl font-bold">{total}</span>
            </div>
          </div>
        ) : (
          <Field label="Total skor" hint="Rincian lama tidak tersedia — hanya total.">
            <input type="number" inputMode="numeric" className={`${inputCls} tnum max-w-40`} value={totalDirect} onChange={(e) => setTotalDirect(e.target.value)} />
          </Field>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Catatan singkat">
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. figural banyak ditebak" />
          </Field>
          <Field label="Hubungkan ke hari Try Out di Roadmap" hint="Otomatis menandai hari selesai & menyematkan rekomendasi ke hari Bedah.">
            <select className={inputCls} value={link} onChange={(e) => setLink(e.target.value === '' ? '' : Number(e.target.value))}>
              <option value="">— tidak dihubungkan —</option>
              {openTODays.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Hari {d.dayNumber} · {d.dayLabel} · TO {toNumber(d)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Button type="submit" variant="primary">
          {editing ? <Save size={16} /> : <Plus size={16} />} {editing ? 'Simpan perubahan' : 'Simpan & diagnosis'}
        </Button>
      </form>
    </Card>
  );
}
