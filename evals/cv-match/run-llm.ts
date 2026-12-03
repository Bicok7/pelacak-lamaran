/**
 * Mengukur saran AI dari model lokal (Ollama) pada pasangan CV-lowongan yang cocok atau sebagian cocok.
 * Jalankan: npm run eval:llm   (butuh Ollama aktif; hasil ditulis ke evals/cv-match/results-llm.md)
 *
 * Yang diukur hanya hal yang bisa dicek otomatis:
 * - format: jawaban lolos validasi skema (1-5 saran, tiap saran 5-400 karakter)
 * - relevansi: minimal satu saran menyebut skill yang memang belum terlihat di CV
 * - latensi
 * Kualitas isi saran tetap perlu dibaca manusia; contohnya ikut ditulis ke laporan.
 */
import 'dotenv/config';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scoreMatch } from '../../src/lib/match/score';
import { ollamaAvailable, ollamaConfig, suggestImprovements } from '../../src/server/ollama';
import { CVS, JOBS, LABELS, type CvKey, type JobKey } from './data';

if (!(await ollamaAvailable())) {
  console.error('Ollama tidak bisa dihubungi. Jalankan `ollama serve` dan pastikan OLLAMA_URL di .env benar.');
  process.exit(1);
}

const cfg = ollamaConfig()!;
const pairs = (Object.keys(LABELS) as JobKey[]).flatMap((job) =>
  (Object.keys(CVS) as CvKey[]).filter((cv) => LABELS[job][cv] >= 1).map((cv) => ({ job, cv })),
);

type Row = {
  job: JobKey;
  cv: CvKey;
  ok: boolean;
  relevant: boolean;
  /** Ada saran yang menyuruh menulis "pengalaman" untuk skill yang tidak ada di CV, tanpa kata belajar/kursus/proyek. */
  fabricates: boolean;
  ms: number;
  count: number;
  error?: string;
  saran?: string[];
};
const rows: Row[] = [];

const HONEST_FRAMING =
  /(belajar|mempelajari|kursus|course|sertifikasi|proyek pribadi|side project|latihan|jika|kalau|bila)/;

for (const { job, cv } of pairs) {
  const match = scoreMatch(CVS[cv], JOBS[job]);
  const missing = match.status === 'ok' ? match.missing : [];
  const started = Date.now();
  const r = await suggestImprovements(CVS[cv], JOBS[job], missing);
  const ms = Date.now() - started;

  if (!r.ok) {
    rows.push({ job, cv, ok: false, relevant: false, fabricates: false, ms, count: 0, error: r.error });
  } else {
    const text = r.suggestions.saran.join(' ').toLowerCase();
    const names = missing.flatMap((m) => m.label.toLowerCase().split(' atau '));
    // Kalau tidak ada skill yang kurang, saran apa pun dianggap relevan.
    const relevant = names.length === 0 || names.some((n) => text.includes(n));
    const fabricates = r.suggestions.saran.some((s) => {
      const lower = s.toLowerCase();
      return /pengalaman/.test(lower) && names.some((n) => lower.includes(n)) && !HONEST_FRAMING.test(lower);
    });
    rows.push({
      job,
      cv,
      ok: true,
      relevant,
      fabricates,
      ms,
      count: r.suggestions.saran.length,
      saran: r.suggestions.saran,
    });
  }
  const last = rows[rows.length - 1]!;
  console.log(`${job} x ${cv}: ${last.ok ? 'ok' : 'gagal'}, ${(ms / 1000).toFixed(1)} s`);
}

const ok = rows.filter((r) => r.ok);
const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
const median = ms[Math.floor(ms.length / 2)]!;
const sample = ok.find((r) => r.job === 'frontend-engineer' && r.cv === 'mobile') ?? ok[0];

const report = `# Hasil evaluasi saran AI

Dibuat oleh \`npm run eval:llm\` dengan model \`${cfg.model}\` lewat Ollama lokal, ${rows.length} pasangan CV-lowongan berlabel cocok atau sebagian cocok.

| Ukuran | Hasil |
| --- | --- |
| Jawaban sesuai format | ${ok.length}/${rows.length} |
| Menyebut minimal satu skill yang belum terlihat di CV | ${ok.filter((r) => r.relevant).length}/${ok.length} |
| Menyuruh menulis "pengalaman" untuk skill yang tidak ada di CV (heuristik, makin kecil makin baik) | ${ok.filter((r) => r.fabricates).length}/${ok.length} |
| Rata-rata jumlah saran | ${(ok.reduce((s, r) => s + r.count, 0) / Math.max(1, ok.length)).toFixed(1)} |
| Latensi median | ${(median / 1000).toFixed(1)} detik |
| Latensi terlama | ${(ms[ms.length - 1]! / 1000).toFixed(1)} detik |

Diukur di satu komputer (CPU 20 thread, RAM 32 GB, GPU ikut dipakai Ollama kalau tersedia). Angka latensi akan berbeda di mesin lain.

| Lowongan | CV | Format | Relevan | Mengarang pengalaman | Detik |
| --- | --- | --- | --- | --- | --- |
${rows.map((r) => `| ${r.job} | ${r.cv} | ${r.ok ? 'ya' : `tidak (${r.error})`} | ${r.ok ? (r.relevant ? 'ya' : 'tidak') : '–'} | ${r.ok ? (r.fabricates ? 'ya' : 'tidak') : '–'} | ${(r.ms / 1000).toFixed(1)} |`).join('\n')}

## Contoh jawaban (${sample?.job} x ${sample?.cv})

${sample?.saran?.map((s, i) => `${i + 1}. ${s}`).join('\n') ?? '–'}
`;

writeFileSync(join(import.meta.dirname, 'results-llm.md'), report);
console.log(`\n${report}`);
