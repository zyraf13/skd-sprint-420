'use client';

import { useEffect, useState } from 'react';
import { Button, Field, inputCls } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/Modal';
import { MAX_SCORE, PG, computeSubtestTargets } from '@/lib/diagnostic';
import { useStudyStore } from '@/store/useStudyStore';
import { toast } from '@/store/useToastStore';

const PRESETS = [380, 400, 420, 450, 480];

export function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useStudyStore((s) => s.profile);
  const updateProfile = useStudyStore((s) => s.updateProfile);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [institution, setInstitution] = useState(profile.institution);
  const [formation, setFormation] = useState(profile.formation);
  const [twk, setTwk] = useState(String(profile.targets.twk));
  const [tiu, setTiu] = useState(String(profile.targets.tiu));
  const [tkp, setTkp] = useState(String(profile.targets.tkp));

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.displayName);
    setInstitution(profile.institution);
    setFormation(profile.formation);
    setTwk(String(profile.targets.twk));
    setTiu(String(profile.targets.tiu));
    setTkp(String(profile.targets.tkp));
  }, [open, profile]);

  const nTwk = Math.max(PG.TWK, Math.min(MAX_SCORE.TWK, Number(twk) || PG.TWK));
  const nTiu = Math.max(PG.TIU, Math.min(MAX_SCORE.TIU, Number(tiu) || PG.TIU));
  const nTkp = Math.max(PG.TKP, Math.min(MAX_SCORE.TKP, Number(tkp) || PG.TKP));
  const total = nTwk + nTiu + nTkp;

  const applyPreset = (goal: number) => {
    const t = computeSubtestTargets(goal);
    setTwk(String(t.twk));
    setTiu(String(t.tiu));
    setTkp(String(t.tkp));
  };

  const save = () => {
    if (!displayName.trim()) return toast('Nama panggilan tidak boleh kosong.', 'error');
    if (!institution.trim()) return toast('Instansi tujuan tidak boleh kosong.', 'error');
    updateProfile({
      displayName: displayName.trim(),
      institution: institution.trim(),
      formation: formation.trim() || 'Formasi CPNS',
      targets: { total, twk: nTwk, tiu: nTiu, tkp: nTkp },
    });
    toast(`Profil & target (${total}+) diperbarui.`, 'success');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Profil & Target Skor"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" onClick={save}>
            Simpan Perubahan
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Nama Panggilan">
          <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="mis. Salman" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Instansi Tujuan">
            <input className={inputCls} value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="mis. Mahkamah Agung RI" />
          </Field>
          <Field label="Formasi Jabatan">
            <input className={inputCls} value={formation} onChange={(e) => setFormation(e.target.value)} placeholder="mis. Pranata Komputer" />
          </Field>
        </div>

        <div className="rounded-xl border border-line bg-sand/60 p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">Target Skor Total</span>
            <span className="tnum text-xl font-extrabold text-accent">{total}+</span>
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyPreset(p)}
                className={`tnum rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  total === p ? 'border-accent bg-accent text-white' : 'border-line bg-surface text-ink2 hover:bg-sand'
                }`}
              >
                {p}+
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label={`TWK (${PG.TWK}–${MAX_SCORE.TWK})`}>
              <input type="number" className={`${inputCls} tnum`} value={twk} onChange={(e) => setTwk(e.target.value)} />
            </Field>
            <Field label={`TIU (${PG.TIU}–${MAX_SCORE.TIU})`}>
              <input type="number" className={`${inputCls} tnum`} value={tiu} onChange={(e) => setTiu(e.target.value)} />
            </Field>
            <Field label={`TKP (${PG.TKP}–${MAX_SCORE.TKP})`}>
              <input type="number" className={`${inputCls} tnum`} value={tkp} onChange={(e) => setTkp(e.target.value)} />
            </Field>
          </div>
        </div>
      </div>
    </Modal>
  );
}
