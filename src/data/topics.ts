import type { MistakeCode, Subtest } from '@/types/study';

export const TOPICS: Record<Subtest, string[]> = {
  TIU: [
    'Hitung Cepat / Pecahan',
    'Perbandingan Senilai',
    'Perbandingan Berbalik Nilai',
    'Kecukupan Data',
    'Jarak-Kecepatan-Waktu',
    'Aritmetika Sosial',
    'Deret',
    'Silogisme',
    'Penalaran Analitis/Jalur',
    'Figural Pola Gambar',
    'Analogi Verbal',
    'Lainnya',
  ],
  TWK: [
    'Pilar Negara',
    'Nasionalisme',
    'Bela Negara',
    'Integritas',
    'Bahasa Indonesia',
    'Lembaga Negara / UUD 1945',
    'Sejarah & Bhinneka Tunggal Ika',
    'Lainnya',
  ],
  TKP: [
    'Pelayanan Publik',
    'Jejaring Kerja',
    'Sosial Budaya',
    'Teknologi Informasi & Komunikasi',
    'Profesionalisme',
    'Anti-Radikalisme',
    'Lainnya',
  ],
};

export const CODE_DEFAULT: Record<Subtest, MistakeCode> = { TIU: 'K', TWK: 'K', TKP: 'T' };
