/**
 * Mengukur seberapa sejalan skor pencocok CV dengan label manusia di data.ts.
 * Jalankan: npm run eval   (hasil ditulis ke evals/cv-match/results.md)
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractSkills, jobRequirements, LEVEL_THRESHOLDS, scoreMatch } from '../../src/lib/match/score';
import { CVS, JOBS, LABELS, type CvKey, type JobKey } from './data';

type Method = { name: string; note: string; score: (cv: string, job: string) => number };

const STOPWORDS = new Set(
  'dan yang di ke dari untuk dengan atau pada dalam ini itu adalah sebagai serta oleh para lebih bisa tim kami anda the and for with of to in a an on as is are be'.split(
    ' ',
  ),
);

function tokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .map((t) => t.replace(/^\.+|\.+$/g, ''))
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t)),
  );
}

const METHODS: Method[] = [
  {
    name: 'Kamus skill + bobot bagian',
    note: 'yang dipakai aplikasi',
    score: (cv, job) => {
      const r = scoreMatch(cv, job);
      return r.status === 'ok' ? r.score : 0;
    },
  },
  {
    name: 'Kamus skill tanpa bobot',
    note: 'semua skill lowongan dianggap sama penting',
    score: (cv, job) => {
      const reqs = jobRequirements(job);
      const cvSkills = extractSkills(cv);
      return Math.round((reqs.filter((r) => r.ids.some((id) => cvSkills.has(id))).length / reqs.length) * 100);
    },
  },
  {
    name: 'Kemiripan kata (Jaccard)',
    note: 'pembanding sederhana tanpa kamus',
    score: (cv, job) => {
      const a = tokens(cv);
      const b = tokens(job);
      const inter = [...a].filter((t) => b.has(t)).length;
      return Math.round((inter / new Set([...a, ...b]).size) * 100);
    },
  },
];

function ranks(values: number[]): number[] {
  const sorted = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const out = Array<number>(values.length);
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1]!.v === sorted[i]!.v) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[sorted[k]!.i] = avg;
    i = j + 1;
  }
  return out;
}

function spearman(x: number[], y: number[]): number {
  const rx = ranks(x);
  const ry = ranks(y);
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = mean(rx);
  const my = mean(ry);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < rx.length; i++) {
    num += (rx[i]! - mx) * (ry[i]! - my);
    dx += (rx[i]! - mx) ** 2;
    dy += (ry[i]! - my) ** 2;
  }
  return num / Math.sqrt(dx * dy);
}

const bucket = (score: number) => (score >= LEVEL_THRESHOLDS.tinggi ? 2 : score >= LEVEL_THRESHOLDS.sedang ? 1 : 0);

const cvKeys = Object.keys(CVS) as CvKey[];
const jobKeys = Object.keys(JOBS) as JobKey[];

const summary: string[] = [];
const detailRows: string[] = [];
const appScores = new Map<string, number>();

for (const method of METHODS) {
  const scores: number[] = [];
  const labels: number[] = [];
  let top1 = 0;
  let bucketHits = 0;
  // Pasangan (cocok, tidak cocok) dalam lowongan yang sama: apakah yang cocok dapat skor lebih tinggi?
  let pairsCorrect = 0;
  let pairsTotal = 0;

  for (const job of jobKeys) {
    const perCv = cvKeys.map((cv) => ({ cv, score: method.score(CVS[cv], JOBS[job]), label: LABELS[job][cv] }));
    for (const r of perCv) {
      scores.push(r.score);
      labels.push(r.label);
      if (bucket(r.score) === r.label) bucketHits++;
      if (method === METHODS[0]) appScores.set(`${job}|${r.cv}`, r.score);
    }
    const best = perCv.reduce((a, b) => (b.score > a.score ? b : a));
    if (best.label === 2) top1++;
    for (const a of perCv)
      for (const b of perCv) {
        if (a.label > b.label) {
          pairsTotal++;
          if (a.score > b.score) pairsCorrect++;
        }
      }
  }

  const n = scores.length;
  summary.push(
    `| ${method.name} | ${method.note} | ${spearman(scores, labels).toFixed(2)} | ${top1}/${jobKeys.length} | ${pairsCorrect}/${pairsTotal} (${Math.round((pairsCorrect / pairsTotal) * 100)}%) | ${bucketHits}/${n} (${Math.round((bucketHits / n) * 100)}%) |`,
  );
}

const labelName = ['tidak', 'sebagian', 'cocok'];
for (const job of jobKeys) {
  detailRows.push(
    `| ${job} | ${cvKeys.map((cv) => `${appScores.get(`${job}|${cv}`)} (${labelName[LABELS[job][cv]]})`).join(' | ')} |`,
  );
}

const report = `# Hasil evaluasi pencocok CV

Dibuat oleh \`npm run eval\`. ${cvKeys.length} CV x ${jobKeys.length} lowongan = ${cvKeys.length * jobKeys.length} pasangan berlabel (lihat data.ts).

| Metode | Keterangan | Spearman | Top-1 per lowongan | Urutan pasangan benar | Level sesuai label |
| --- | --- | --- | --- | --- | --- |
${summary.join('\n')}

- **Spearman**: korelasi peringkat skor dengan label (1 = sempurna).
- **Top-1 per lowongan**: CV dengan skor tertinggi memang berlabel "cocok".
- **Urutan pasangan benar**: dari setiap dua CV di lowongan yang sama dengan label berbeda, berapa kali yang labelnya lebih tinggi juga mendapat skor lebih tinggi. Skor seri dihitung salah.
- **Level sesuai label**: skor >= ${LEVEL_THRESHOLDS.tinggi} dianggap "cocok", ${LEVEL_THRESHOLDS.sedang}-${LEVEL_THRESHOLDS.tinggi - 1} "sebagian", di bawahnya "tidak".

## Skor metode aplikasi per pasangan

| Lowongan | ${cvKeys.join(' | ')} |
| --- | ${cvKeys.map(() => '---').join(' | ')} |
${detailRows.join('\n')}
`;

writeFileSync(join(import.meta.dirname, 'results.md'), report);
console.log(report);
