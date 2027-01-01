import { NextResponse } from 'next/server';

export const maxDuration = 60;

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
  imageDataUrl?: string;
}

const NGODEAI_MODELS = [
  { id: 'ngodeai/gemini-3.5-flash-lite', label: 'Gemini', desc: 'Cepat & baca gambar' },
  { id: 'ngodeai/glm-5.3-flash', label: 'GLM', desc: 'Ringan & responsif' },
  { id: 'ngodeai/deepseek-v4-pro', label: 'DeepSeek', desc: 'Analisis mendalam' },
] as const;

const MODEL_LABEL_MAP: Record<string, string> = {
  'ngodeai/gemini-3.5-flash-lite': 'Gemini',
  'ngodeai/glm-5.3-flash': 'GLM',
  'ngodeai/deepseek-v4-pro': 'DeepSeek',
};

const ALLOWED_NGODEAI = new Set<string>(NGODEAI_MODELS.map((m) => m.id));
const DEFAULT_NGODEAI_BASE = 'https://llm.ngodeai.net/v1';
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/* ---------- Keamanan: Rate Limiter (per IP) & Validasi ---------- */
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 menit
const MAX_REQ_PER_WINDOW = 25;
const BURST_WINDOW_MS = 60 * 1000; // 1 menit
const MAX_REQ_PER_MIN = 6;
const MAX_BODY_BYTES = 1_500_000; // 1.5 MB
const MAX_TEXT_LEN = 2000;
const MAX_CTX_LEN = 5000;
const ALLOWED_IMG_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const hits = new Map<string, number[]>();

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  const recentMin = list.filter((t) => now - t < BURST_WINDOW_MS);
  if (recentMin.length >= MAX_REQ_PER_MIN) {
    return { allowed: false, retryAfterSec: Math.ceil((BURST_WINDOW_MS - (now - recentMin[0])) / 1000) };
  }
  if (list.length >= MAX_REQ_PER_WINDOW) {
    return { allowed: false, retryAfterSec: Math.ceil((RATE_WINDOW_MS - (now - list[0])) / 1000) };
  }
  list.push(now);
  hits.set(ip, list);
  // Cegah pertumbuhan map tanpa batas
  if (hits.size > 500) {
    for (const [k, v] of hits.entries()) {
      if (v.every((t) => now - t >= RATE_WINDOW_MS)) hits.delete(k);
    }
  }
  return { allowed: true };
}

function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // same-origin / server call
  const host = req.headers.get('host');
  try {
    const u = new URL(origin);
    if (host && u.host === host) return true;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    return false;
  } catch {
    return false;
  }
}

function parseSafeImage(dataUrl: string): { mimeType: string; data: string } | null {
  if (dataUrl.length > 900_000) return null; // maks ~650KB biner
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m || !ALLOWED_IMG_MIMES.has(m[1])) return null;
  return { mimeType: m[1], data: m[2] };
}

function sanitizeError(msg: string): string {
  return msg
    .replace(/ngodeai_[A-Za-z0-9_-]+/gi, '[REDACTED]')
    .replace(/AIza[A-Za-z0-9_-]+/gi, '[REDACTED]')
    .replace(/AQ\.[A-Za-z0-9._-]+/gi, '[REDACTED]')
    .slice(0, 220);
}

function getProvider() {
  const ngodeKey = process.env.NGODEAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (ngodeKey) {
    return {
      provider: 'ngodeai' as const,
      apiKey: ngodeKey,
      baseUrl: (process.env.NGODEAI_BASE_URL?.trim() || DEFAULT_NGODEAI_BASE).replace(/\/+$/, ''),
      defaultModel: process.env.NGODEAI_MODEL?.trim() || NGODEAI_MODELS[0].id,
      models: NGODEAI_MODELS,
    };
  }
  if (geminiKey) {
    const raw = process.env.GEMINI_MODEL?.trim();
    const model = !raw || raw === 'gemini-2.5-flash' ? DEFAULT_GEMINI_MODEL : raw;
    return {
      provider: 'gemini' as const,
      apiKey: geminiKey,
      defaultModel: model,
      models: [{ id: model, label: 'Gemini', desc: 'Cepat & baca gambar' }],
    };
  }
  return {
    provider: 'none' as const,
    apiKey: '',
    defaultModel: NGODEAI_MODELS[0].id,
    models: NGODEAI_MODELS,
  };
}

export async function GET() {
  const p = getProvider();
  return NextResponse.json({
    configured: p.provider !== 'none',
    model: p.defaultModel,
    models: p.models,
  });
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: 'Akses lintas domain tidak diizinkan.' }, { status: 403 });
  }

  const contentLen = Number(req.headers.get('content-length') || 0);
  if (contentLen > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Ukuran pesan atau gambar terlalu besar (maks 1,5 MB).' }, { status: 413 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(ip);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfterSec ?? 30} detik.` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec ?? 30) } },
    );
  }

  const p = getProvider();
  if (p.provider === 'none') {
    return NextResponse.json(
      { error: 'Layanan AI belum dikonfigurasi di server.', code: 'MISSING_API_KEY' },
      { status: 503 },
    );
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Gagal membaca permintaan.' }, { status: 400 });
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Ukuran permintaan terlalu besar.' }, { status: 413 });
  }

  let body: { messages?: IncomingMessage[]; progressContext?: string; model?: string };
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const incoming = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
  if (incoming.length === 0) {
    return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
  }

  const safeCtx = typeof body.progressContext === 'string' ? body.progressContext.slice(0, MAX_CTX_LEN) : '';
  const systemText = [
    'Kamu adalah Tutor AI pribadi di aplikasi "Belajar RIZZz" untuk membantu peserta seleksi CPNS mencapai target skor SKD (TWK, TIU, TKP).',
    'Gaya jawaban: Bahasa Indonesia yang jelas, ramah, terstruktur, langsung ke inti, dan praktis.',
    'Format penulisan: JANGAN pernah memakai sintaks LaTeX seperti $\\ge$, $\\le$, $\\times$, $\\div$, atau $...$. Gunakan simbol teks biasa langsung seperti ≥, ≤, ×, ÷, →, ≠, ≈.',
    'Aturan penting:',
    '- Gunakan data progres, instansi, dan target skor terkini pengguna di bawah ini agar saran, evaluasi, dan latihan selalu personal.',
    '- Jangan mencampur skor Pengulangan paket lama dengan rekor Paket Baru.',
    '- Jika pengguna mengirim soal atau gambar soal, bahas langkah demi langkah dengan ringkas, berikan jawaban benar, dan akhiri dengan "Trik Cepat 1 Kalimat" serta saran kode kesalahan (K/C/W/T) bila relevan.',
    '- Acuan resmi SKD CPNS terbaru adalah KepmenPANRB Nomor 674 Tahun 2026: 110 soal, 100 menit (maks 550); PG Umum TWK 65 (30 soal), TIU 80 (35 soal), TKP 166 (45 soal); Cum Laude/Diaspora kumulatif 311 & TIU 85; Disabilitas/Papua kumulatif 286 & TIU 60.',
    '- Kisi-kisi terbaru 2026: TIU Verbal (Silogisme, Penalaran Induktif, Analitis), TIU Numerik (Berhitung, Deret, Perbandingan Kuantitatif 2–3 data, Soal Cerita), TIU Figural (Serial, Analogi Gambar, Penalaran Matriks), TWK (Nasionalisme, Integritas, Bela Negara, Empat Konsensus, Bahasa Indonesia), TKP (termasuk Adaptasi Perkembangan TIK).',
    '- Jika pengguna meminta soal latihan, buat soal realistis setara CAT BKN 2026 (KepmenPANRB 674/2026) lengkap dengan 5 opsi (A-E).',
    '',
    '=== DATA PROGRES TERKINI PENGGUNA (REAL-TIME) ===',
    safeCtx || '(Belum ada data progres.)',
  ].join('\n');

  // Hanya izinkan maks 1 gambar (pada pesan terakhir) agar hemat bandwidth & aman
  let imagesUsed = 0;

  try {
    if (p.provider === 'ngodeai') {
      const requested = typeof body.model === 'string' ? body.model.trim() : '';
      let model = requested && ALLOWED_NGODEAI.has(requested) ? requested : p.defaultModel;

      // Cek apakah pesan terakhir membawa gambar valid; jika iya, pakai Gemini yang mendukung vision
      const lastMsg = incoming[incoming.length - 1];
      const lastImage = lastMsg?.role !== 'model' && lastMsg?.imageDataUrl ? parseSafeImage(lastMsg.imageDataUrl) : null;
      if (lastImage && model !== 'ngodeai/gemini-3.5-flash-lite') {
        model = 'ngodeai/gemini-3.5-flash-lite';
      }

      const messages = [
        { role: 'system', content: systemText },
        ...incoming.map((m, idx) => {
          const role = m.role === 'model' ? 'assistant' : 'user';
          const text = typeof m.text === 'string' ? m.text.trim().slice(0, MAX_TEXT_LEN) : '';
          if (idx === incoming.length - 1 && role === 'user' && lastImage && imagesUsed < 1) {
            imagesUsed++;
            return {
              role,
              content: [
                { type: 'text', text: text || 'Tolong bahas soal pada gambar ini.' },
                { type: 'image_url', image_url: { url: `data:${lastImage.mimeType};base64,${lastImage.data}` } },
              ],
            };
          }
          return { role, content: text || '(Lampiran gambar soal)' };
        }),
      ];

      const res = await fetch(`${p.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${p.apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.6,
          max_tokens: 2048,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = sanitizeError(String(json?.error?.message || json?.message || `Status ${res.status}`));
        return NextResponse.json({ error: `Layanan AI sedang sibuk (${msg}). Coba pilih model lain.` }, { status: res.status >= 400 && res.status < 500 ? res.status : 502 });
      }

      const content = json?.choices?.[0]?.message?.content;
      const reply = Array.isArray(content)
        ? content.map((c: { text?: string }) => c?.text ?? '').join('\n').trim()
        : String(content ?? '').trim();

      if (!reply) {
        return NextResponse.json({ error: 'Model tidak mengembalikan jawaban. Coba pilih model lain.' }, { status: 502 });
      }
      return NextResponse.json({ reply, model: MODEL_LABEL_MAP[model] ?? 'AI' });
    }

    // Fallback: Google Gemini API langsung
    const contents = incoming.map((m, idx) => {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      const text = typeof m.text === 'string' ? m.text.trim().slice(0, MAX_TEXT_LEN) : '';
      if (m.imageDataUrl && m.role !== 'model' && idx === incoming.length - 1 && imagesUsed < 1) {
        const parsed = parseSafeImage(m.imageDataUrl);
        if (parsed) {
          imagesUsed++;
          parts.push({ inlineData: parsed });
        }
      }
      if (text) parts.push({ text });
      if (parts.length === 0) parts.push({ text: '(Lampiran gambar soal)' });
      return { role: m.role === 'model' ? 'model' : 'user', parts };
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(p.defaultModel)}:generateContent?key=${encodeURIComponent(p.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: { temperature: 0.6, maxOutputTokens: 1600 },
      }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = sanitizeError(String(json?.error?.message || `Status ${res.status}`));
      return NextResponse.json({ error: `Layanan AI sedang sibuk (${msg}).` }, { status: res.status >= 400 && res.status < 500 ? res.status : 502 });
    }
    const reply = (json?.candidates?.[0]?.content?.parts ?? [])
      .map((part: { text?: string }) => part.text ?? '')
      .join('\n')
      .trim();
    if (!reply) return NextResponse.json({ error: 'AI tidak mengembalikan teks jawaban.' }, { status: 502 });
    return NextResponse.json({ reply, model: 'Gemini' });
  } catch {
    return NextResponse.json({ error: 'Koneksi ke server AI gagal. Coba beberapa saat lagi.' }, { status: 502 });
  }
}
