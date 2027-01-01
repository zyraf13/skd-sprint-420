'use client';

import { Download, RotateCcw, Upload } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/primitives';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';
import { todayISO } from '@/lib/date';

export function DataMenu({ compact = false }: { compact?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const exportData = useStudyStore((s) => s.exportData);
  const importData = useStudyStore((s) => s.importData);
  const resetAll = useStudyStore((s) => s.resetAll);

  const doExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skd-sprint-420-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Backup JSON diunduh.', 'success');
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (!window.confirm('Impor akan MENIMPA seluruh data saat ini (jadwal, Try Out, Error Log). Lanjutkan?')) return;
    const res = importData(await f.text());
    toast(res.message, res.ok ? 'success' : 'error');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className={compact ? 'flex flex-col gap-2' : 'flex flex-col gap-2'}>
      <Button size="sm" variant="secondary" onClick={doExport} className="justify-start">
        <Download size={14} /> Ekspor JSON
      </Button>
      <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} className="justify-start">
        <Upload size={14} /> Impor JSON
      </Button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <Button
        size="sm"
        variant="ghost"
        className="justify-start text-ink3 hover:text-risk"
        onClick={() => {
          if (window.confirm('Reset SEMUA data ke kondisi awal (seed)? Tindakan ini tidak bisa dibatalkan.')) {
            resetAll();
            toast('Data direset ke seed awal.', 'info');
          }
        }}
      >
        <RotateCcw size={14} /> Reset ke seed
      </Button>
    </div>
  );
}
