'use client';

import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/Tabs';
import { CatPacingTimer } from '@/components/timer/CatPacingTimer';
import { DrillTimer } from '@/components/timer/DrillTimer';
import { StudyBlockTimer } from '@/components/timer/StudyBlockTimer';

type Tab = 'study' | 'cat' | 'drill';

export default function TimerPage() {
  const [tab, setTab] = useState<Tab>('study');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('tab');
    if (q === 'study' || q === 'cat' || q === 'drill') setTab(q);
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Manajemen Waktu"
        icon={<Timer size={20} />}
        title="Timer Studio"
        subtitle="Timer berbasis timestamp — tetap akurat saat tab di background atau berpindah halaman."
        action={
          <Tabs
            layoutId="timer-tabs"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'study', label: 'Blok Belajar' },
              { id: 'cat', label: 'CAT 100 Menit' },
              { id: 'drill', label: 'Speed Drill' },
            ]}
          />
        }
      />
      {tab === 'study' && <StudyBlockTimer />}
      {tab === 'cat' && <CatPacingTimer />}
      {tab === 'drill' && <DrillTimer />}
    </div>
  );
}
