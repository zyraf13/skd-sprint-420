# Belajar RIZZz — Command Center CPNS 28 Hari

Aplikasi web interaktif (Next.js 15 App Router, TypeScript, Tailwind CSS) untuk menjalankan kurikulum belajar SKD CPNS 28 hari dengan pola **Tes → Bedah → Tambal**, target skor dinamis, manajemen waktu CAT 100 menit, audit kesalahan 4 kode (`K/C/W/T`), dan **Tutor AI** berbasis **NgodeAI / Google Gemini**.

## Fitur Utama
- **Login Lokal Multi-Akun & Onboarding**: Setiap pengguna memilih instansi tujuan, formasi, target skor (bisa dinaikkan kapan saja), dan tanggal mulai sprint 28 hari — plus **Mode Demo** 1 klik.
- **Dashboard 2 Tab**: *Fokus Hari Ini* (checklist 3 blok belajar langsung) & *Analitik & Grafik* (grafik Paket Baru vs. Pengulangan dengan sumbu Y auto-scale, Pacing & Durasi, Radar 4 Kesalahan).
- **Roadmap Interaktif 28 Hari**: Dual-view (*Fokus Hari Ini* & *Papan 4 Minggu*), fitur *Geser Jadwal*, dan pengingat audit soal salah pasca-Try Out.
- **Timer Studio**: Blok Belajar 110 menit, Simulasi CAT 100 menit tersegmentasi, dan Speed Drill per soal berbasis timestamp `Date.now()`.
- **Try Out Logger & Auto-Diagnostic**: Validasi Passing Grade otomatis & rekomendasi fokus ke hari Bedah.
- **Error Log & 4-Code Analyzer (`K/C/W/T`)**: Tempel screenshot soal langsung (`Ctrl+V`) dengan kompresi WebP/JPEG otomatis + Mode Review Flashcard.
- **Cheat Sheet & Mini-Drill**: Bank rumus cepat yang bisa ditambah sendiri + kuis berwaktu 1-klik simpan ke Error Log.
- **Tutor AI (NgodeAI / Gemini)**: Otomatis membaca progres belajar terbaru Anda, mendukung 3 model (`ngodeai/gemini-3.5-flash-lite`, `ngodeai/glm-5.3-flash`, `ngodeai/deepseek-v4-pro`), dan mendukung kirim gambar soal (`Ctrl+V`).
- **2 Tema Terang**: *Terang Berwarna* & *Krem Hangat*, plus Ekspor/Impor JSON untuk backup lintas perangkat.

## Menjalankan Secara Lokal
```bash
npm install
cp .env.example .env.local
# Isi NGODEAI_API_KEY (atau GEMINI_API_KEY) di .env.local
npm run dev
```

## Deploy ke Vercel
1. Impor repositori ini di [Vercel](https://vercel.com/new).
2. Tambahkan Environment Variable `NGODEAI_API_KEY` (dan opsional `NGODEAI_BASE_URL=https://llm.ngodeai.net/v1`).
3. Klik **Deploy**.
