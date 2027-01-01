import type { ScheduleDay, StudyBlock, Subtest, DayMode } from '@/types/study';
import { addDays, dayLabel } from '@/lib/date';

type RawDay = Omit<ScheduleDay, 'blocks' | 'completed'>;

const raw: RawDay[] = [
  { dayNumber: 1, week: 1, date: '2027-01-01', dayLabel: 'Jum, 1 Jan', mode: 'MATERI_0', subtests: ['TIU'], title: 'Hitung Cepat & Perbandingan Dasar', description: 'Operasi pecahan, desimal, persen, teknik coret penyederhanaan, perbandingan senilai & berbalik nilai (pekerja-waktu).', targetOutput: '25 soal hitung cepat + 15 soal perbandingan tanpa kalkulator' },
  { dayNumber: 2, week: 1, date: '2027-01-02', dayLabel: 'Sab, 2 Jan', mode: 'MATERI_0', subtests: ['TIU'], title: 'Deret Dasar & Figural 1 Variabel', description: 'Pola deret lompat 1/2, bertingkat, Fibonacci + figural dasar (rotasi, pencerminan, jumlah elemen).', targetOutput: '20 soal deret + 15 soal figural 1 variabel tanpa menebak' },
  { dayNumber: 3, week: 1, date: '2027-01-03', dayLabel: 'Min, 3 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 1 (Paket Baru)', description: 'Simulasi CAT penuh 110 soal (100 menit). Fokus terapkan teknik coret dan 1 jangkar figural.', targetOutput: 'Target skor >= 355, TIU >= 95, durasi <= 97 menit' },
  { dayNumber: 4, week: 1, date: '2027-01-04', dayLabel: 'Sen, 4 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK', 'TIU', 'TKP'], title: 'Audit TO 1 + TWK Pilar Negara', description: 'Input seluruh salah TO 1 ke Error Log (K/C/W/T) + pelajari nilai sila Pancasila & fungsi lembaga UUD 1945.', targetOutput: '100% salah TO 1 tercatat + 20 soal kasus Pilar Negara' },
  { dayNumber: 5, week: 1, date: '2027-01-05', dayLabel: 'Sel, 5 Jan', mode: 'MATERI_0', subtests: ['TKP', 'TIU'], title: '6 Aspek TKP & Analogi Verbal', description: 'Pahami 6 aspek TKP (fokus buang opsi skor 1-2) + latihan hubungan kata analogi verbal TIU.', targetOutput: '30 soal TKP (0 skor 1-2) + 20 soal analogi verbal' },
  { dayNumber: 6, week: 1, date: '2027-01-06', dayLabel: 'Rab, 6 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 2 (Paket Baru)', description: 'Simulasi CAT penuh 110 soal untuk menguji perbaikan dari kesalahan TO 1.', targetOutput: 'Target skor >= 370, TIU >= 100' },
  { dayNumber: 7, week: 1, date: '2027-01-07', dayLabel: 'Kam, 7 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK', 'TIU', 'TKP'], title: 'Audit TO 2 + Rekap Mingguan', description: 'Audit salah TO 2 ke Error Log dan tentukan 3 subtopik pembocor nilai terbesar di Minggu 1.', targetOutput: 'Ringkasan evaluasi Minggu 1 + ulangi 10 soal salah tersulit' },

  { dayNumber: 8, week: 2, date: '2027-01-08', dayLabel: 'Jum, 8 Jan', mode: 'MATERI_0', subtests: ['TIU'], title: 'Jarak-Kecepatan-Waktu & Aritmetika Sosial', description: 'Soal berpapasan, menyusul, jeda istirahat, untung/rugi, dan diskon ganda pakai rasio cepat.', targetOutput: '20 soal cerita kuantitatif (batas <= 75 dtk/soal)' },
  { dayNumber: 9, week: 2, date: '2027-01-09', dayLabel: 'Sab, 9 Jan', mode: 'MATERI_0', subtests: ['TIU'], title: 'Silogisme & Penalaran Analitis/Jalur', description: 'Modus ponens/tollens, kuantor semua/sebagian, negasi, urutan duduk, dan pemetaan rute/jalur.', targetOutput: '20 soal silogisme + 10 soal analitis dengan skema coret' },
  { dayNumber: 10, week: 2, date: '2027-01-10', dayLabel: 'Min, 10 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 3 (Paket Baru)', description: 'Simulasi CAT penuh; mulai wajibkan aturan skip & flag jika buntu > 60 detik.', targetOutput: 'Target skor >= 380, TIU >= 105, durasi <= 96 menit' },
  { dayNumber: 11, week: 2, date: '2027-01-11', dayLabel: 'Sen, 11 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK'], title: 'Audit TO 3 + TWK Nasionalisme/Bela Negara/Integritas', description: 'Audit salah TO 3 + buat tabel pembeda studi kasus Nasionalisme, Bela Negara, dan Integritas.', targetOutput: 'Error Log TO 3 tuntas + 25 soal kasus TWK' },
  { dayNumber: 12, week: 2, date: '2027-01-12', dayLabel: 'Sel, 12 Jan', mode: 'TAMBAL_FOKUS', subtests: ['TIU'], title: 'Figural Lanjutan (Eliminasi 30 Detik)', description: 'Teknik 1 Jangkar Tetap, Lapisan Luar-Dalam, Matriks 3x3, dan XOR pada soal figural padat isi.', targetOutput: '25 soal figural (batas 45 dtk/soal, akurasi >= 75%)' },
  { dayNumber: 13, week: 2, date: '2027-01-13', dayLabel: 'Rab, 13 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 4 (Paket Baru)', description: 'Simulasi CAT penuh dengan target nol tebakan buta pada soal figural.', targetOutput: 'Target skor >= 395, TIU >= 115' },
  { dayNumber: 14, week: 2, date: '2027-01-14', dayLabel: 'Kam, 14 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TKP'], title: 'Audit TO 4 + TKP Opsi 4 vs 5', description: 'Audit salah TO 4 + latihan membedakan opsi skor 4 vs 5 (solusi tuntas, proaktif, taat SOP, adaptif TIK).', targetOutput: '45 soal TKP dalam <= 35 menit, skor >= 188' },

  { dayNumber: 15, week: 3, date: '2027-01-15', dayLabel: 'Jum, 15 Jan', mode: 'MATERI_0', subtests: ['TWK', 'TIU'], title: 'TWK Bahasa Indonesia & TIU Kecukupan Data', description: 'Ide pokok, kalimat efektif, EYD V + kecukupan data (data sufficiency) dan perbandingan P vs Q.', targetOutput: '20 soal Bahasa Indonesia + 15 soal HOTS kuantitatif' },
  { dayNumber: 16, week: 3, date: '2027-01-16', dayLabel: 'Sab, 16 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 5 (Paket Baru)', description: 'Memasuki fase akselerasi 3x TO/minggu. Target selesai <= 94 menit.', targetOutput: 'Target skor >= 400, TIU >= 120' },
  { dayNumber: 17, week: 3, date: '2027-01-17', dayLabel: 'Min, 17 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TIU'], title: 'Audit TO 5 + Speed Drill Topik Terlemah', description: 'Audit salah TO 5 lalu kerjakan speed drill 20 soal khusus 1 topik paling banyak kode W/K.', targetOutput: 'Error Log TO 5 tuntas + speed drill akurasi >= 80%' },
  { dayNumber: 18, week: 3, date: '2027-01-18', dayLabel: 'Sen, 18 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 6 (Paket Baru)', description: 'Uji strategi urutan pengerjaan terbaik (misal TKP -> TWK -> TIU) dan bandingkan fokusnya.', targetOutput: 'Target skor >= 408, catat urutan paling nyaman' },
  { dayNumber: 19, week: 3, date: '2027-01-19', dayLabel: 'Sel, 19 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK', 'TIU', 'TKP'], title: 'Audit TO 6 + Flashcard Review TO 5 & 6', description: 'Audit salah TO 6 dan kerjakan ulang seluruh Error Log TO 5 & TO 6 tanpa melihat kunci.', targetOutput: 'Akurasi pengerjaan ulang >= 80%' },
  { dayNumber: 20, week: 3, date: '2027-01-20', dayLabel: 'Rab, 20 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 7 (Paket Baru)', description: 'Simulasi penuh menjaga stabilitas di atas 410 dengan durasi <= 92 menit.', targetOutput: 'Target skor >= 415, TWK >= 95, TIU >= 125' },
  { dayNumber: 21, week: 3, date: '2027-01-21', dayLabel: 'Kam, 21 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK', 'TIU', 'TKP'], title: 'Audit TO 7 + Evaluasi Grafik TO 1-7', description: 'Cek tren Radar 4 Kesalahan; identifikasi 2 subtopik terakhir yang menghambat skor ke 420+.', targetOutput: 'Daftar final 2 topik prioritas untuk Minggu 4' },

  { dayNumber: 22, week: 4, date: '2027-01-22', dayLabel: 'Jum, 22 Jan', mode: 'TAMBAL_FOKUS', subtests: ['TIU', 'TWK'], title: 'Tambal Celah Final (2 Topik Terlemah)', description: 'Latihan intensif 30 soal pada 2 subtopik dengan akurasi terendah sepanjang TO 1-7.', targetOutput: '30 soal tuntas dengan akurasi >= 85%' },
  { dayNumber: 23, week: 4, date: '2027-01-23', dayLabel: 'Sab, 23 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 8 (Simulasi Hari-H)', description: 'Simulasi kondisi ujian asli: tanpa jeda, meja bersih, kertas buram terbatas, timer CAT ketat.', targetOutput: 'Target skor >= 418, durasi <= 92 menit' },
  { dayNumber: 24, week: 4, date: '2027-01-24', dayLabel: 'Min, 24 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK', 'TIU', 'TKP'], title: 'Audit TO 8 + Tuntaskan Error Log', description: 'Bedah salah TO 8 dan uji ulang kartu Error Log yang belum berstatus Mastered.', targetOutput: 'Sisa kartu Error Log belum dikuasai <= 10%' },
  { dayNumber: 25, week: 4, date: '2027-01-25', dayLabel: 'Sen, 25 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 9 (Simulasi Hari-H)', description: 'Simulasi kondisi ujian asli untuk menguji konsistensi di zona 420+.', targetOutput: 'Target skor >= 420 (TWK >= 100, TIU >= 130, TKP >= 190)' },
  { dayNumber: 26, week: 4, date: '2027-01-26', dayLabel: 'Sel, 26 Jan', mode: 'BEDAH_TAMBAL', subtests: ['TWK', 'TIU', 'TKP'], title: 'Audit TO 9 + 10 Aturan Pengingat Pribadi', description: 'Audit salah TO 9 lalu rangkum 10 jebakan pribadi yang wajib dihindari saat ujian.', targetOutput: 'Dokumen ringkas 10 Aturan Emas di Cheat Sheet' },
  { dayNumber: 27, week: 4, date: '2027-01-27', dayLabel: 'Rab, 27 Jan', mode: 'TRY_OUT', subtests: ['TWK', 'TIU', 'TKP'], title: 'TRY OUT 10 (Benchmark Akhir)', description: 'Simulasi penutup program 28 hari dengan sisa waktu minimal 5-8 menit.', targetOutput: 'Target skor >= 425, semua subtes jauh di atas PG' },
  { dayNumber: 28, week: 4, date: '2027-01-28', dayLabel: 'Kam, 28 Jan', mode: 'EVALUASI_RINGAN', subtests: ['TWK', 'TIU', 'TKP'], title: 'Review Ringan & Tapering', description: 'Cek singkat salah TO 10, baca ulang Cheat Sheet & 10 Aturan Emas, istirahatkan otak.', targetOutput: 'Siap ujian atau lanjut siklus pemeliharaan 2x TO/minggu' },
];

export const WEEK_TARGETS: Record<number, { title: string; target: string }> = {
  1: { title: 'Minggu 1 — Fondasi', target: '2× TO · hitung cepat, deret, TKP 6 aspek · target TO ≥ 370, TIU ≥ 100' },
  2: { title: 'Minggu 2 — Disiplin Waktu', target: '2× TO · aturan Skip & Flag, figural · target TO ≥ 395, TIU ≥ 115' },
  3: { title: 'Minggu 3 — Akselerasi', target: '3× TO · TO ≥ 415, TIU ≥ 125, durasi ≤ 92 menit' },
  4: { title: 'Minggu 4 — Simulasi Hari-H', target: '3× TO · TO ≥ 425, TWK ≥ 100, TIU ≥ 130, TKP ≥ 190' },
};

export const MODE_LABEL: Record<DayMode, string> = {
  MATERI_0: 'Materi 0',
  TRY_OUT: 'TRY OUT',
  BEDAH_TAMBAL: 'Bedah + Tambal',
  TAMBAL_FOKUS: 'Tambal Fokus',
  EVALUASI_RINGAN: 'Evaluasi Ringan',
};

export function makeBlocks(dayNumber: number, mode: DayMode): StudyBlock[] {
  if (mode === 'TRY_OUT') {
    return [
      { id: `d${dayNumber}-sim`, label: 'Kerjakan simulasi CAT 100 menit', durationMin: 100, completed: false },
      { id: `d${dayNumber}-log`, label: 'Catat skor di Try Out Logger', durationMin: 5, completed: false },
    ];
  }
  return [
    { id: `d${dayNumber}-konsep`, label: 'Blok Konsep — pahami materi (25 mnt)', durationMin: 25, completed: false },
    { id: `d${dayNumber}-latihan`, label: 'Blok Latihan Soal (50 mnt)', durationMin: 50, completed: false },
    { id: `d${dayNumber}-errorlog`, label: 'Blok Error Log — catat & rangkum (25 mnt)', durationMin: 25, completed: false },
  ];
}

export function buildSchedule(startDate?: string): ScheduleDay[] {
  return raw.map((d, idx) => {
    const date = startDate ? addDays(startDate, idx) : d.date;
    return {
      ...d,
      date,
      dayLabel: startDate ? dayLabel(date) : d.dayLabel,
      subtests: d.subtests as Subtest[],
      blocks: makeBlocks(d.dayNumber, d.mode),
      completed: false,
    };
  });
}
