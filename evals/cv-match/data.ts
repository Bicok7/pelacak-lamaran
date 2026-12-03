/**
 * Data uji pencocok CV. CV dan lowongan ditulis penulis proyek (fiktif, bukan milik orang sungguhan).
 * Label 2 = cocok, 1 = sebagian cocok, 0 = tidak cocok; diberikan sebelum skor dihitung,
 * berdasarkan penilaian "apakah orang ini layak dipanggil interview untuk posisi ini".
 */

export const CVS = {
  frontend: `Rina Anggraini, Frontend Developer
Pengalaman 3 tahun membangun aplikasi web dengan React dan TypeScript.
- Memimpin migrasi dashboard internal ke Next.js, waktu muat turun 40%.
- Menulis komponen dengan Tailwind CSS, unit test dengan Jest, dan pengujian end-to-end dengan Playwright.
- Mengintegrasikan REST API dari tim backend, mengelola state dengan Redux.
- Terbiasa bekerja dengan Git dan GitHub Actions.
Keahlian lain: HTML, CSS, Figma (membaca desain), Bahasa Inggris aktif.`,

  backend: `Dimas Prakoso, Backend Engineer
4 tahun pengalaman di perusahaan fintech.
- Membangun layanan pembayaran dengan Java dan Spring Boot dalam arsitektur microservices.
- Mendesain skema PostgreSQL dan mengoptimalkan query lambat.
- Menyiapkan antrean event dengan Kafka untuk notifikasi transaksi.
- Deploy dengan Docker di server Linux, pipeline CI/CD dengan Jenkins.
- Membuat REST API terdokumentasi dengan OpenAPI.
Tools: Git, Jira. Terbiasa dengan Agile/Scrum.`,

  data: `Putri Lestari, Data Analyst
- Menulis query SQL kompleks di BigQuery untuk laporan penjualan mingguan.
- Membersihkan dan menganalisis data dengan Python (pandas, NumPy).
- Membuat dashboard Power BI dan Looker Studio untuk tim manajemen.
- Merancang dan menganalisis A/B testing halaman checkout dengan metode statistik.
- Mahir Excel (pivot table, VLOOKUP).
Kemampuan komunikasi yang baik untuk menjelaskan temuan ke pemangku kepentingan non-teknis.`,

  uiux: `Andi Saputra, UI/UX Designer
- 3 tahun merancang aplikasi mobile dan web di Figma, dari wireframe sampai prototyping.
- Melakukan user research dan usability testing dengan 40+ responden.
- Menyusun design system bersama tim engineering.
- Paham dasar HTML dan CSS untuk berdiskusi dengan developer.
Soft skill: komunikasi, kolaborasi lintas tim, presentasi ke klien.`,

  marketing: `Maya Kusuma, Digital Marketing Specialist
- Mengelola kampanye Meta Ads dan Google Ads dengan anggaran Rp 150 juta per bulan.
- Meningkatkan trafik organik 2x lewat SEO on-page dan content marketing.
- Menulis copywriting untuk iklan dan media sosial.
- Membaca performa kampanye di Google Analytics (GA4), membuat laporan di Excel.
Bahasa Inggris pasif.`,

  mobile: `Fajar Nugroho, Mobile Developer
- Membangun 3 aplikasi Flutter (Dart) yang terbit di Play Store, total 50 ribu unduhan.
- Integrasi REST API, autentikasi dan notifikasi dengan Firebase.
- Pernah memperbaiki modul native Android dengan Kotlin.
- Menggunakan Git untuk kolaborasi tim.
Kemampuan problem solving dan kerja sama tim.`,
} as const;

export const JOBS = {
  'frontend-engineer': `Frontend Engineer
Tanggung jawab:
- Membangun fitur web untuk ribuan merchant
- Bekerja sama dengan desainer dan backend
Kualifikasi:
- Menguasai React dan TypeScript
- Pengalaman dengan Next.js
- Terbiasa mengonsumsi REST API
- Menulis automated testing
Nilai tambah:
- Bisa membaca desain di Figma
- Pengalaman dengan CI/CD`,

  'backend-engineer': `Backend Engineer
Kualifikasi:
- Pengalaman dengan Golang atau Java
- Menguasai PostgreSQL dan Redis
- Terbiasa dengan Docker dan Kubernetes
- Paham arsitektur microservices
Nilai tambah:
- Pengalaman dengan Kafka atau RabbitMQ`,

  'data-analyst': `Data Analyst
Tanggung jawab:
- Menyusun laporan dan dashboard untuk tim bisnis
Kualifikasi:
- Mahir SQL dan Excel
- Bisa Python untuk analisis data
- Pengalaman dengan Power BI atau Tableau
- Paham statistik dasar
Nilai tambah:
- Pernah memakai dbt
- Familiar dengan Looker Studio`,

  'mobile-developer': `Mobile Developer (Flutter)
Kualifikasi:
- Menguasai Flutter dan Dart
- Pengalaman integrasi REST API
- Paham Firebase
- Menggunakan Git
Nilai tambah:
- Pengalaman Android native dengan Kotlin
- Pernah menyiapkan CI/CD untuk aplikasi mobile`,

  'digital-marketing': `Digital Marketing Specialist
Kualifikasi:
- Pengalaman SEO
- Menguasai Google Analytics
- Pernah mengelola Meta Ads dan Google Ads
- Mampu membuat content marketing
Nilai tambah:
- Mahir Excel
- Bisa membuat laporan di Looker Studio`,
} as const;

export type CvKey = keyof typeof CVS;
export type JobKey = keyof typeof JOBS;

export const LABELS: Record<JobKey, Record<CvKey, 0 | 1 | 2>> = {
  'frontend-engineer': { frontend: 2, backend: 0, data: 0, uiux: 1, marketing: 0, mobile: 1 },
  'backend-engineer': { frontend: 0, backend: 2, data: 0, uiux: 0, marketing: 0, mobile: 0 },
  'data-analyst': { frontend: 0, backend: 0, data: 2, uiux: 0, marketing: 1, mobile: 0 },
  'mobile-developer': { frontend: 1, backend: 0, data: 0, uiux: 0, marketing: 0, mobile: 2 },
  'digital-marketing': { frontend: 0, backend: 0, data: 1, uiux: 0, marketing: 2, mobile: 0 },
};
