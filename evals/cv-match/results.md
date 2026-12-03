# Hasil evaluasi pencocok CV

Dibuat oleh `npm run eval`. 6 CV x 5 lowongan = 30 pasangan berlabel (lihat data.ts).

| Metode | Keterangan | Spearman | Top-1 per lowongan | Urutan pasangan benar | Level sesuai label |
| --- | --- | --- | --- | --- | --- |
| Kamus skill + bobot bagian | yang dipakai aplikasi | 0.88 | 5/5 | 40/43 (93%) | 24/30 (80%) |
| Kamus skill tanpa bobot | semua skill lowongan dianggap sama penting | 0.88 | 5/5 | 40/43 (93%) | 25/30 (83%) |
| Kemiripan kata (Jaccard) | pembanding sederhana tanpa kamus | 0.74 | 5/5 | 39/43 (91%) | 20/30 (67%) |

- **Spearman**: korelasi peringkat skor dengan label (1 = sempurna).
- **Top-1 per lowongan**: CV dengan skor tertinggi memang berlabel "cocok".
- **Urutan pasangan benar**: dari setiap dua CV di lowongan yang sama dengan label berbeda, berapa kali yang labelnya lebih tinggi juga mendapat skor lebih tinggi. Skor seri dihitung salah.
- **Level sesuai label**: skor >= 70 dianggap "cocok", 45-69 "sebagian", di bawahnya "tidak".

## Skor metode aplikasi per pasangan

| Lowongan | frontend | backend | data | uiux | marketing | mobile |
| --- | --- | --- | --- | --- | --- | --- |
| frontend-engineer | 100 (cocok) | 24 (tidak) | 0 (tidak) | 6 (sebagian) | 0 (tidak) | 18 (sebagian) |
| backend-engineer | 0 (tidak) | 68 (cocok) | 0 (tidak) | 0 (tidak) | 0 (tidak) | 0 (tidak) |
| data-analyst | 0 (tidak) | 0 (tidak) | 80 (cocok) | 0 (tidak) | 15 (sebagian) | 0 (tidak) |
| mobile-developer | 39 (sebagian) | 39 (tidak) | 0 (tidak) | 0 (tidak) | 0 (tidak) | 94 (cocok) |
| digital-marketing | 0 (tidak) | 0 (tidak) | 12 (sebagian) | 0 (tidak) | 94 (cocok) | 0 (tidak) |
