'use client';

import { Sparkles } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/primitives';
import { TutorChat } from '@/components/tutor/TutorChat';

export default function TutorPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Asisten Belajar Pribadi"
        icon={<Sparkles size={20} />}
        title="Tutor AI"
        subtitle="Tanya materi SKD, pilih model AI (Gemini, GLM, atau DeepSeek) di sidebar kiri, bahas screenshot soal (Ctrl+V), dan evaluasi progres secara real-time."
      />
      <Card className="p-4 sm:p-5">
        <TutorChat />
      </Card>
    </div>
  );
}
