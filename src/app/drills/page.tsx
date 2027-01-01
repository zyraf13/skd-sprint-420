'use client';

import { BookOpenCheck } from 'lucide-react';
import { useState } from 'react';
import { CheatSheetView } from '@/components/drills/CheatSheetView';
import { MiniDrill } from '@/components/drills/MiniDrill';
import { PageHeader } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/Tabs';

export default function DrillsPage() {
  const [tab, setTab] = useState<'sheet' | 'drill'>('sheet');
  return (
    <div>
      <PageHeader
        eyebrow="Latihan & Ringkasan"
        icon={<BookOpenCheck size={20} />}
        title="Cheat Sheet & Mini-Drill"
        subtitle="Ringkasan rumus/trik yang bisa dicari dan ditambah sendiri, plus kuis pendek berwaktu."
        action={
          <Tabs
            layoutId="drill-tabs"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'sheet', label: 'Cheat Sheet' },
              { id: 'drill', label: 'Mini-Drill' },
            ]}
          />
        }
      />
      {tab === 'sheet' ? <CheatSheetView /> : <MiniDrill />}
    </div>
  );
}
