# Hasil evaluasi saran AI

Dibuat oleh `npm run eval:llm` dengan model `qwen2.5:7b` lewat Ollama lokal, 10 pasangan CV-lowongan berlabel cocok atau sebagian cocok.

| Ukuran | Hasil |
| --- | --- |
| Jawaban sesuai format | 10/10 |
| Menyebut minimal satu skill yang belum terlihat di CV | 9/10 |
| Menyuruh menulis "pengalaman" untuk skill yang tidak ada di CV (heuristik, makin kecil makin baik) | 1/10 |
| Rata-rata jumlah saran | 3.0 |
| Latensi median | 2.2 detik |
| Latensi terlama | 2.9 detik |

Diukur di satu komputer (CPU 20 thread, RAM 32 GB, GPU ikut dipakai Ollama kalau tersedia). Angka latensi akan berbeda di mesin lain.

| Lowongan | CV | Format | Relevan | Mengarang pengalaman | Detik |
| --- | --- | --- | --- | --- | --- |
| frontend-engineer | frontend | ya | ya | tidak | 2.5 |
| frontend-engineer | uiux | ya | ya | ya | 1.9 |
| frontend-engineer | mobile | ya | ya | tidak | 1.8 |
| backend-engineer | backend | ya | ya | tidak | 2.2 |
| data-analyst | data | ya | ya | tidak | 2.2 |
| data-analyst | marketing | ya | ya | tidak | 2.1 |
| mobile-developer | frontend | ya | ya | tidak | 1.8 |
| mobile-developer | mobile | ya | tidak | tidak | 2.3 |
| digital-marketing | data | ya | ya | tidak | 2.3 |
| digital-marketing | marketing | ya | ya | tidak | 2.9 |

## Contoh jawaban (frontend-engineer x mobile)

1. Kalau pernah memakai Next.js, tulis proyek dan hasilnya.
2. Perjelas penggunaan React dengan menunjukkan proyek yang dibangun menggunakan React sebanyak 3 kali.
3. Menggunakan Git untuk kolaborasi tim, tunjukkan detail proyek mana saja yang pernah bekerja sama menggunakan Git.
