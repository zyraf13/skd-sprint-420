'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { Button, Field, inputCls } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { addDays, dayLabel } from '@/lib/date';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';

export function RescheduleModal({ open, onClose, defaultFrom }: { open: boolean; onClose: () => void; defaultFrom: number }) {
  const schedule = useStudyStore((s) => s.schedule);
  const shift = useStudyStore((s) => s.shiftSchedule);
  const [from, setFrom] = useState<number>(defaultFrom);
  const [days, setDays] = useState(1);

  const incomplete = schedule.filter((d) => !d.completed);
  const preview = useMemo(() => schedule.filter((d) => d.dayNumber >= from), [schedule, from]);
  const last = preview[preview.length - 1];

  const apply = () => {
    shift(from, days);
    toast(`Jadwal digeser +${days} hari mulai Hari ${from}. Urutan Tes → Bedah tetap terjaga.`, 'success');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Geser Jadwal (Reschedule)"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" onClick={apply} disabled={!incomplete.some((d) => d.dayNumber === from)}>
            <CalendarClock size={16} /> Geser +{days} hari
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-ink2">
        Semua hari mulai dari hari yang dipilih digeser ke depan bersama-sama, sehingga urutan <b>Tes → Bedah → Tambal</b> tidak rusak.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Mulai dari hari">
          <select className={inputCls} value={from} onChange={(e) => setFrom(Number(e.target.value))}>
            {incomplete.map((d) => (
              <option key={d.dayNumber} value={d.dayNumber}>
                Hari {d.dayNumber} · {d.dayLabel}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Geser (hari)">
          <select className={inputCls} value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                +{n} hari
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="mt-4 rounded-lg border border-line bg-sand/60 p-3 text-sm">
        <p className="mb-2 text-xs font-semibold text-ink2">Pratinjau ({preview.length} hari terdampak)</p>
        <ul className="space-y-1">
          {preview.slice(0, 4).map((d) => (
            <li key={d.dayNumber} className="flex items-center gap-2 text-xs">
              <span className="tnum w-14 text-ink3">Hari {d.dayNumber}</span>
              <span className="text-ink2">{d.dayLabel}</span>
              <ArrowRight size={12} className="text-ink3" />
              <span className="font-semibold text-ink">{dayLabel(addDays(d.date, days))}</span>
            </li>
          ))}
          {preview.length > 4 && <li className="text-xs text-ink3">… dan {preview.length - 4} hari lainnya</li>}
        </ul>
        {last && (
          <p className="mt-2 text-xs text-ink2">
            Hari terakhir menjadi <b>{dayLabel(addDays(last.date, days))}</b>.
          </p>
        )}
      </div>
    </Modal>
  );
}
