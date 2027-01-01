import { NextResponse } from 'next/server';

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

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const m = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!m) return null;
  return { mimeType: m[1], data: m[2] };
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
    provider: p.provider,
    model: p.defaultModel,
    models: p.models,
  });
}

export async function POST(req: Request) {
  const p = getProvider();
  if (p.provider === 'none') {
    return NextResponse.json(
      {
        error:
          'API Key belum diatur. Tambahkan NGODEAI_API_KEY (atau GEMINI_API_KEY) di .env.local lalu restart server.',
        code: 'MISSING_API_KEY',
      },
      { status: 503 },
    );
  }

  let body: { messages?: IncomingMessage[]; progressContext?: string; model?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const incoming = Array.isArray(body.messages) ? body.messages.slice(-16) : [];
  if (incoming.length === 0) {
    return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
  }

  const systemText = [
    'Kamu adalah Tutor AI pribadi di aplikasi "Belajar RIZZz" untuk membantu peserta seleksi CPNS mencapai target skor SKD (TWK, TIU, TKP).',
    'Gaya jawaban: Bahasa Indonesia yang jelas, ramah, terstruktur, langsung ke inti, dan praktis.',
    'Aturan penting:',
    '- Gunakan data progres, instansi, dan target skor terkini pengguna di bawah ini agar saran, evaluasi, dan latihan selalu personal.',
    '- Jangan mencampur skor Pengulangan paket lama dengan rekor Paket Baru.',
    '- Jika pengguna mengirim soal atau gambar soal, bahas langkah demi langkah dengan ringkas, berikan jawaban benar, dan akhiri dengan "Trik Cepat 1 Kalimat" serta saran kode kesalahan (K/C/W/T) bila relevan.',
    '- Acuan resmi SKD CPNS terbaru adalah KepmenPANRB Nomor 674 Tahun 2026: 110 soal, 100 menit (maks 550); PG Umum TWK 65 (30 soal), TIU 80 (35 soal), TKP 166 (45 soal); Cum Laude/Diaspora kumulatif 311 & TIU 85; Disabilitas/Papua kumulatif 286 & TIU 60.',
    '- Kisi-kisi terbaru 2026: TIU Verbal (Silogisme, Penalaran Induktif, Analitis), TIU Numerik (Berhitung, Deret, Perbandingan Kuantitatif 2–3 data, Soal Cerita), TIU Figural (Serial, Analogi Gambar, Penalaran Matriks), TWK (Nasionalisme, Integritas, Bela Negara, Empat Konsensus, Bahasa Indonesia), TKP (termasuk Adaptasi Perkembangan TIK).',
    '- Jika pengguna meminta soal latihan, buat soal realistis setara CAT BKN 2026 (KepmenPANRB 674/2026) lengkap dengan 5 opsi (A-E).',
    '',
    '=== DATA PROGRES TERKINI PENGGUNA (REAL-TIME) ===',
    body.progressContext || '(Belum ada data progres.)',
  ].join('\n');

  try {
    if (p.provider === 'ngodeai') {
      const requested = body.model?.trim();
      const model = requested && ALLOWED_NGODEAI.has(requested) ? requested : p.defaultModel;

      const messages = [
        { role: 'system', content: systemText },
        ...incoming.map((m) => {
          const role = m.role === 'model' ? 'assistant' : 'user';
          if (m.imageDataUrl && role === 'user') {
            return {
              role,
              content: [
                { type: 'text', text: m.text?.trim() || 'Tolong bahas soal pada gambar ini.' },
                { type: 'image_url', image_url: { url: m.imageDataUrl } },
              ],
            };
          }
          return { role, content: m.text?.trim() || '(Lampiran gambar soal)' };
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
          max_tokens: 1600,
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.error?.message || json?.message || `NgodeAI mengembalikan status ${res.status}.`;
        return NextResponse.json({ error: msg }, { status: res.status >= 400 && res.status < 500 ? res.status : 502 });
      }

      const content = json?.choices?.[0]?.message?.content;
      const reply = Array.isArray(content)
        ? content.map((c: { text?: string }) => c?.text ?? '').join('\n').trim()
        : String(content ?? '').trim();

      if (!reply) {
        return NextResponse.json({ error: 'Model tidak mengembalikan jawaban. Coba pilih model lain atau ulangi.' }, { status: 502 });
      }
      return NextResponse.json({ reply, model: MODEL_LABEL_MAP[model] ?? 'AI', provider: 'ngodeai' });
    }

    // Fallback: Google Gemini API langsung
    const contents = incoming.map((m) => {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (m.imageDataUrl) {
        const parsed = parseDataUrl(m.imageDataUrl);
        if (parsed) parts.push({ inlineData: parsed });
      }
      if (m.text?.trim()) parts.push({ text: m.text.trim() });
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
      const msg = json?.error?.message || `Gemini API mengembalikan status ${res.status}.`;
      return NextResponse.json({ error: msg }, { status: res.status >= 400 && res.status < 500 ? res.status : 502 });
    }
    const reply = (json?.candidates?.[0]?.content?.parts ?? [])
      .map((part: { text?: string }) => part.text ?? '')
      .join('\n')
      .trim();
    if (!reply) return NextResponse.json({ error: 'Gemini tidak mengembalikan teks jawaban.' }, { status: 502 });
    return NextResponse.json({ reply, model: 'Gemini', provider: 'gemini' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghubungi server AI.';
    return NextResponse.json({ error: `Koneksi gagal: ${message}` }, { status: 502 });
  }
}
