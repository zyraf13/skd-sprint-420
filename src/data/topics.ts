import type { MistakeCode, Subtest } from '@/types/study';

/** Topik terstruktur sesuai Kisi-Kisi KepmenPANRB No. 674 Tahun 2026 */
export const TOPICS: Record<Subtest, string[]> = {
  TIU: [
    'Verbal — Penalaran Induktif (2026)',
    'Verbal — Silogisme',
    'Verbal — Penalaran Analitis',
    'Numerik — Berhitung Cepat',
    'Numerik — Deret Angka',
    'Numerik — Perbandingan Kuantitatif (2–3 Data)',
    'Numerik — Perbandingan Berbalik Nilai',
    'Numerik — Jarak-Kecepatan-Waktu',
    'Numerik — Soal Cerita & Aritmetika Sosial',
    'Figural — Penalaran Matriks (2026)',
    'Figural — Serial & Analogi Gambar',
    'Lainnya',
  ],
  TWK: [
    'Empat Konsensus (Pancasila/UUD/NKRI/Bhinneka)',
    'Nasionalisme',
    'Bela Negara',
    'Integritas',
    'Bahasa Indonesia',
    'Lembaga Negara / UUD 1945',
    'Lainnya',
  ],
  TKP: [
    'Adaptasi Perkembangan TIK (2026)',
    'Pelayanan Publik',
    'Jejaring Kerja',
    'Sosial Budaya',
    'Profesionalisme',
    'Anti-Radikalisme',
    'Lainnya',
  ],
};

export const CODE_DEFAULT: Record<Subtest, MistakeCode> = { TIU: 'K', TWK: 'K', TKP: 'T' };
