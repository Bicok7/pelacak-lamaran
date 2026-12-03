import 'server-only';
import { z } from 'zod';
import type { MatchedSkill } from '@/lib/match/score';

const suggestionSchema = z.object({
  saran: z.array(z.string().min(5).max(400)).min(1).max(5),
});

type Suggestions = z.infer<typeof suggestionSchema>;

export function ollamaConfig() {
  const url = process.env.OLLAMA_URL;
  return url ? { url: url.replace(/\/$/, ''), model: process.env.OLLAMA_MODEL ?? 'qwen2.5:7b' } : null;
}

/** Cek cepat apakah Ollama hidup, supaya tombol saran AI tidak ditampilkan kalau pasti gagal. */
export async function ollamaAvailable(): Promise<boolean> {
  const cfg = ollamaConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(`${cfg.url}/api/tags`, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

function buildPrompt(cv: string, job: string, missing: MatchedSkill[]): string {
  // CV dan lowongan dipotong supaya prompt tetap muat di konteks model kecil.
  const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n)}\n[dipotong]` : t);
  const missingList = missing.map((m) => m.label).join(', ');
  // Versi pertama prompt hanya bilang "jangan mengarang pengalaman", dan model tetap menyuruh menulis
  // "pengalaman dengan X" di 8 dari 10 kasus (lihat evals/cv-match). Aturan di bawah dibuat eksplisit karena itu.
  return [
    'Kamu membantu pencari kerja di Indonesia memperbaiki CV untuk satu lowongan.',
    'Beri 3 sampai 5 saran konkret dalam Bahasa Indonesia. Setiap saran satu kalimat dan merujuk isi CV atau lowongan.',
    '',
    'Aturan kejujuran, wajib diikuti:',
    `1. Anggap kandidat BELUM menguasai skill berikut: ${missingList || '(tidak ada)'}.`,
    '2. Untuk skill tersebut, JANGAN menyarankan menulis "pengalaman dengan ..." atau menambahkannya ke daftar keahlian.',
    '   Yang boleh: "Kalau pernah memakai X, tulis proyek dan hasilnya" atau "Kalau belum, tunjukkan sedang belajar X lewat proyek kecil atau kursus".',
    missingList
      ? '3. Saran pertama WAJIB membahas salah satu skill di nomor 1 dengan cara yang dibolehkan di nomor 2, dan menyebut nama skill-nya.'
      : '3. Semua skill lowongan sudah terlihat; fokus memperjelas bukti dan hasil kerja.',
    '4. Saran lain fokus pada skill yang SUDAH ada di CV: perjelas dengan angka, hasil, atau konteks proyek.',
    '',
    'Jawab HANYA dengan JSON: {"saran": ["...", "..."]}',
    '',
    '=== LOWONGAN ===',
    clip(job, 4000),
    '',
    '=== CV ===',
    clip(cv, 6000),
  ].join('\n');
}

export type SuggestResult = { ok: true; suggestions: Suggestions; ms: number } | { ok: false; error: string };

export async function suggestImprovements(cv: string, job: string, missing: MatchedSkill[]): Promise<SuggestResult> {
  const cfg = ollamaConfig();
  if (!cfg) return { ok: false, error: 'Ollama belum diatur (OLLAMA_URL kosong).' };

  const started = Date.now();
  try {
    const res = await fetch(`${cfg.url}/api/generate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: cfg.model,
        prompt: buildPrompt(cv, job, missing),
        format: 'json',
        stream: false,
        options: { temperature: 0.2, num_predict: 600 },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) return { ok: false, error: `Ollama membalas HTTP ${res.status}.` };

    const body = (await res.json()) as { response?: string };
    const parsed = suggestionSchema.safeParse(JSON.parse(body.response ?? ''));
    if (!parsed.success) return { ok: false, error: 'Jawaban model tidak sesuai format. Coba lagi.' };
    return { ok: true, suggestions: parsed.data, ms: Date.now() - started };
  } catch (e) {
    const timeout = e instanceof DOMException && e.name === 'TimeoutError';
    return {
      ok: false,
      error: timeout ? 'Model terlalu lama menjawab (lebih dari 90 detik).' : 'Tidak bisa menghubungi Ollama.',
    };
  }
}
