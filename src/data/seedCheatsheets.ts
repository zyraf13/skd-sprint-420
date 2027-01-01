import type { CheatSheetEntry } from '@/types/study';

export const seedCheatsheets: CheatSheetEntry[] = [
  {
    id: 'cs-kepmen-674-2026',
    category: 'Aturan Resmi 2026',
    subtest: 'TWK',
    title: 'Kisi-Kisi & Passing Grade Resmi (KepmenPANRB No. 674/2026)',
    summary: '110 soal · 100 menit · Maks 550. Update 2026: Penalaran Induktif, Matriks Figural, Perbandingan 2–3 Data, & Adaptasi TIK.',
    tags: ['674', '2026', 'kepmenpanrb', 'passing grade', 'kisi-kisi', 'induktif', 'matriks', 'tik'],
    sections: [
      {
        heading: 'Nilai Ambang Batas (Passing Grade) 2026',
        table: {
          head: ['Kategori Formasi', 'TWK', 'TIU', 'TKP', 'Kumulatif'],
          rows: [
            ['Umum (110 soal / 100 mnt)', '≥ 65', '≥ 80', '≥ 166', '311+'],
            ['Cum Laude & Diaspora', '—', '≥ 85', '—', '≥ 311'],
            ['Disabilitas & Putra/Putri Papua', '—', '≥ 60', '—', '≥ 286'],
          ],
        },
        tip: 'Bobot: TWK (30 soal, +5/0), TIU (35 soal, +5/0), TKP (45 soal, skor 1–5). Khusus disabilitas netra: 130 menit.',
      },
      {
        heading: 'Pembaruan Kisi-Kisi SKD 2026',
        lines: [
          'TIU Verbal: Silogisme, Penalaran Induktif (menggantikan analogi kata lama), dan Penalaran Analitis.',
          'TIU Numerik: Berhitung, Deret Angka, Perbandingan Kuantitatif (2 atau 3 data), dan Soal Cerita.',
          'TIU Figural: Serial, Analogi Gambar, dan Penalaran Matriks (menggantikan ketidaksamaan gambar lama).',
          'TKP: Pelayanan Publik, Jejaring Kerja, Sosial Budaya, Profesionalisme, Anti-Radikalisme, + penekanan Adaptasi Perkembangan TIK.',
        ],
      },
    ],
  },
  {
    id: 'cs-perbandingan',
    category: 'TIU Perbandingan',
    subtest: 'TIU',
    title: 'Perbandingan Berbalik Nilai: Trik Balik Pecahan',
    summary: 'Jika satu besaran naik, besaran lain turun. Cukup BALIK perbandingannya, jangan kali silang panjang.',
    tags: ['perbandingan', 'berbalik nilai', 'kecepatan', 'waktu', 'pekerja'],
    sections: [
      {
        heading: 'Langkah 3 detik',
        lines: [
          'Tentukan dulu: senilai (searah) atau berbalik nilai (berlawanan arah)?',
          'Berbalik nilai: kecepatan ↔ waktu, jumlah pekerja ↔ hari kerja, debit ↔ waktu.',
          'Kecepatan A : B = 3 : 4  →  Waktu A : B = 4 : 3 (BALIK pecahannya).',
        ],
        tip: 'Contoh: kecepatan A:B = 3:4, waktu A = 160 menit → waktu B = 160 × 3/4 = 120 menit.',
      },
      {
        heading: 'Kali Lurus, Coret Dulu',
        lines: [
          'Susun sebagai satu pecahan panjang, JANGAN hitung perkalian dulu.',
          'Coret faktor sama di pembilang & penyebut (12 dan 18 → 2 dan 3, dst.), baru kalikan sisanya.',
          'Contoh: (12 × 15) ÷ (18 × 5) → 12/18 = 2/3 dan 15/5 = 3 → 2/3 × 3 = 2.',
        ],
      },
      {
        heading: 'Rumus 1 Baris: Proyek Terhenti',
        lines: [
          'n pekerja, target d hari. Jalan a hari, lalu berhenti b hari.',
          'Tambahan pekerja = n × b ÷ (d − a − b)',
          'Total pekerja baru = n × (d − a) ÷ (d − a − b)',
        ],
        tip: 'Contoh: 12 pekerja, 40 hari, jalan 10 hari, berhenti 6 hari → tambahan = 12 × 6 ÷ (40 − 10 − 6) = 72 ÷ 24 = 3 pekerja.',
      },
    ],
  },
  {
    id: 'cs-jkw',
    category: 'TIU Perbandingan',
    subtest: 'TIU',
    title: 'Jarak–Kecepatan–Waktu & Aritmetika Sosial',
    summary: 'Berpapasan: jumlahkan kecepatan. Menyusul: kurangkan. Diskon ganda: kalikan faktor, jangan jumlahkan persen.',
    tags: ['jarak', 'kecepatan', 'waktu', 'diskon', 'untung', 'rugi'],
    sections: [
      {
        lines: [
          'Berpapasan (berlawanan arah): t = Jarak ÷ (v1 + v2)',
          'Menyusul (searah): t = Jarak awal ÷ (v1 − v2) — cari "jarak awal" (head start) dulu.',
          'Rata-rata pulang-pergi (jarak sama): 2·v1·v2 ÷ (v1 + v2) — BUKAN rata-rata biasa.',
          'Diskon 20% lalu 10% = × 0,8 × 0,9 = × 0,72 (total diskon 28%, bukan 30%).',
          'Untung/rugi selalu dihitung terhadap harga BELI (modal), kecuali soal menyebut lain.',
        ],
      },
    ],
  },
  {
    id: 'cs-deret',
    category: 'TIU Deret & Logika',
    subtest: 'TIU',
    title: 'Deret: Urutan Cek 10 Detik',
    summary: 'Cek selisih → selisih tingkat 2 → kali/bagi → selang-seling → kuadrat/Fibonacci.',
    tags: ['deret', 'pola', 'fibonacci'],
    sections: [
      {
        lines: [
          '1. Selisih tetap? (+3, +3, +3).',
          '2. Selisih berubah teratur? (+3, +5, +7 → selisih tingkat 2 tetap).',
          '3. Faktor kali/bagi? (×2, ×3, ÷2).',
          '4. Dua deret selang-seling? Pisahkan suku ganjil & genap.',
          '5. Kuadrat (1, 4, 9, 16), kubik (1, 8, 27), Fibonacci (a + b = c), bilangan prima.',
        ],
        tip: 'Buntu > 45 detik → tandai (FLAG), lanjut soal lain.',
      },
    ],
  },
  {
    id: 'cs-silogisme',
    category: 'TIU Deret & Logika',
    subtest: 'TIU',
    title: 'Silogisme & Negasi Cepat',
    summary: 'Gunakan kontraposisi untuk "jika–maka"; hati-hati kuantor Semua/Sebagian.',
    tags: ['silogisme', 'logika', 'negasi', 'modus'],
    sections: [
      {
        table: {
          head: ['Pernyataan', 'Setara / Negasi'],
          rows: [
            ['Jika P maka Q', 'Kontraposisi: Jika bukan Q maka bukan P (SELALU setara)'],
            ['Semua A adalah B', 'Negasi: Ada A yang bukan B'],
            ['Sebagian A adalah B', 'Negasi: Tidak ada A yang B (semua A bukan B)'],
            ['Modus ponens', 'P → Q, P benar ∴ Q'],
            ['Modus tollens', 'P → Q, Q salah ∴ P salah'],
          ],
        },
        tip: 'Jebakan: P → Q dan Q benar TIDAK menyimpulkan P (salah kaprah "konvers").',
      },
    ],
  },
  {
    id: 'cs-figural',
    category: 'TIU Figural',
    subtest: 'TIU',
    title: 'Figural: Checklist 15 Detik',
    summary: '1 Jangkar Tetap → Lapisan Luar-Dalam → Eliminasi 2 Opsi. Lewat 45 detik: SKIP & FLAG.',
    tags: ['figural', 'pola gambar', 'jangkar', 'eliminasi', 'matriks', 'xor'],
    sections: [
      {
        heading: 'Checklist',
        lines: [
          '1. JANGKAR TETAP — pilih 1 elemen paling mudah dilacak (bentuk, arah, jumlah, atau warna) dan ikuti hanya itu.',
          '2. LAPISAN LUAR–DALAM — pisahkan perubahan bingkai luar dan isi dalam (split-view); tiap lapisan punya aturan sendiri.',
          '3. ELIMINASI 2 OPSI — coret 2 pilihan yang jelas melanggar jangkar; pilih dari sisa 3 (peluang naik ke 33%).',
        ],
      },
      {
        heading: 'Pola yang sering muncul',
        lines: [
          'Rotasi: tentukan derajat per langkah (45°/90°) dan arah (searah / berlawanan jarum jam).',
          'Pencerminan: sumbu horizontal vs vertikal — uji dengan satu titik penanda.',
          'Jumlah elemen: +1 / ×2 per langkah.',
          'Matriks 3×3: baris/kolom ke-3 = gabungan (OR) atau XOR (bagian sama dihapus) dari dua gambar pertama.',
        ],
        tip: 'Batas 45 detik/soal. Buntu → tandai FLAG, jangan menebak buta; kembali di sesi Review 7 menit.',
      },
    ],
  },
  {
    id: 'cs-kecukupan',
    category: 'TIU Kecukupan Data',
    subtest: 'TIU',
    title: 'Kecukupan Data: Jebakan Asumsi & Jawaban "TIDAK"',
    summary: 'Cukup = menghasilkan SATU jawaban pasti — termasuk jawaban pasti "TIDAK".',
    tags: ['kecukupan data', 'data sufficiency', 'asumsi'],
    sections: [
      {
        heading: 'Prosedur',
        lines: [
          'Uji (1) sendiri → uji (2) sendiri → uji gabungan. Berhenti begitu sudah cukup; tidak perlu menghitung nilai akhir.',
          'Ikuti format opsi pada soal (A: (1) saja cukup, B: (2) saja cukup, C: bersama cukup, dst.).',
        ],
      },
      {
        heading: 'Jebakan utama',
        lines: [
          'ASUMSI TERSEMBUNYI: jangan memakai info dari kepala sendiri (mis. "pasti bilangan bulat") jika tidak ada di soal.',
          'Jawaban pasti "TIDAK" tetap dihitung CUKUP (contoh: "Apakah Budi lebih tinggi dari Citra?" — jika data memastikan Budi lebih pendek, itu CUKUP).',
          'Data yang memberi 2 kemungkinan jawaban (bisa ya, bisa tidak) = TIDAK CUKUP.',
          'Dua pernyataan yang sama-sama memuat info sama tidak otomatis membuat salah satu cukup — uji masing-masing.',
        ],
      },
    ],
  },
  {
    id: 'cs-twk-beda',
    category: 'TWK & TKP',
    subtest: 'TWK',
    title: 'Pembeda: Nasionalisme vs Bela Negara vs Integritas',
    summary: 'Tanya: apa kata kunci kasusnya? Cinta bangsa → Nasionalisme; menjaga kedaulatan → Bela Negara; jujur/anti-gratifikasi → Integritas.',
    tags: ['nasionalisme', 'bela negara', 'integritas', 'twk'],
    sections: [
      {
        table: {
          head: ['Konsep', 'Inti', 'Kata kunci kasus', 'Contoh perilaku'],
          rows: [
            ['Nasionalisme', 'Cinta, bangga, dan menjaga persatuan bangsa', 'bangga, cinta produk dalam negeri, budaya, persatuan, bahasa Indonesia', 'Memakai produk lokal, melestarikan budaya, menghargai keberagaman'],
            ['Bela Negara', 'Upaya menjaga kedaulatan, keutuhan & keselamatan negara', 'ancaman, pertahanan, rela berkorban, lapor, menjaga wilayah/lingkungan', 'Melaporkan ancaman, ikut pelatihan bela negara, menjaga ketertiban'],
            ['Integritas', 'Kesesuaian ucapan & tindakan; jujur & berpegang pada aturan', 'jujur, gratifikasi, suap, konsisten, tanggung jawab, tolak titipan', 'Menolak amplop, melaporkan korupsi, bekerja sesuai SOP'],
          ],
        },
        tip: 'Lima nilai dasar bela negara: cinta tanah air, sadar berbangsa & bernegara, yakin Pancasila sebagai ideologi, rela berkorban, kemampuan awal bela negara.',
      },
      {
        heading: 'Lembaga yang sering diuji',
        lines: [
          'MK (Pasal 24C): menguji UU terhadap UUD 1945, sengketa kewenangan lembaga, pembubaran parpol, sengketa pemilu.',
          'MA (Pasal 24A): menguji peraturan di bawah UU terhadap UU, memutus kasasi.',
        ],
      },
    ],
  },
  {
    id: 'cs-tkp',
    category: 'TWK & TKP',
    subtest: 'TKP',
    title: 'TKP: Kata Kunci Pembuang Skor 1–2 & Opsi 4 vs 5',
    summary: 'Buang opsi pasif, menyalahkan, menghindar, melanggar aturan. Skor 5 = tuntas + proaktif + sesuai aturan.',
    tags: ['tkp', 'skor', 'eliminasi', 'pelayanan publik', 'profesionalisme'],
    sections: [
      {
        heading: 'Pembuang skor 1–2 (buang dulu)',
        lines: [
          'menunggu perintah / menunda / diam saja / membiarkan',
          'menyalahkan orang lain / pihak lain / sistem',
          'menolak, menghindar, "bukan tugas saya"',
          'menyerahkan sepenuhnya ke orang lain tanpa usaha sendiri',
          'menerima imbalan, melanggar SOP demi cepat, emosional / marah',
        ],
      },
      {
        heading: 'Skor 5 vs 4',
        table: {
          head: ['Skor', 'Ciri'],
          rows: [
            ['5', 'Solusi tuntas, proaktif/inisiatif, sesuai SOP/aturan, melibatkan pihak yang tepat, adaptif teknologi'],
            ['4', 'Baik & benar tetapi kurang tuntas, reaktif, atau hanya sebagian solusi'],
            ['3', 'Netral / aman namun tidak menyelesaikan masalah'],
            ['1–2', 'Pasif, menghindar, menyalahkan, atau melanggar aturan'],
          ],
        },
        tip: '6 aspek TKP: Pelayanan Publik, Jejaring Kerja, Sosial Budaya, Teknologi Informasi & Komunikasi, Profesionalisme, Anti-Radikalisme.',
      },
    ],
  },
  {
    id: 'cs-golden-rules',
    category: 'Aturan Pribadi',
    subtest: 'TIU',
    title: '10 Aturan Emas Pribadi (isi di Hari 26)',
    summary: 'Rangkum 10 jebakan pribadi dari Error Log. Klik Edit untuk mengisi.',
    tags: ['aturan emas', 'pribadi', 'hari 26'],
    custom: true,
    sections: [
      {
        lines: [
          '1. …', '2. …', '3. …', '4. …', '5. …', '6. …', '7. …', '8. …', '9. …', '10. …',
        ],
      },
    ],
  },
];
