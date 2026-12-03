# Pelacak Lamaran

Aplikasi web untuk pencari kerja yang melamar ke puluhan tempat sekaligus. Kegunaannya untuk mencatat status tiap lamaran, mengingatkan kapan perlu follow-up, menunjukkan sumber lowongan mana yang paling sering dibalas, dan menilai seberapa cocok CV dengan sebuah lowongan.

![Dasbor dengan daftar lamaran yang perlu ditindaklanjuti](docs/screenshots/dasbor-desktop.png)

**Coba tanpa daftar:** tekan **Coba akun demo** di halaman depan. Akun demo berisi 16 lamaran, satu CV, dan riwayat status yang tanggalnya selalu relatif terhadap hari ini.

> Pembayaran paket Pro di aplikasi ini adalah **simulasi**. Tidak ada uang yang ditagih, dan tidak ada gateway pembayaran sungguhan yang dipakai. Detailnya ada di bagian [Pembayaran](#pembayaran-simulasi).

## Fitur

- **Catatan lamaran**: perusahaan, posisi, sumber lowongan, deskripsi lowongan, dan status dari Dilamar sampai Diterima. Setiap perubahan status tercatat dengan tanggalnya.
- **Pengingat follow-up**: dasbor menampilkan lamaran yang jadwal follow-up-nya sudah tiba, dan lamaran yang lebih dari 14 hari tanpa kabar. Pengingat bisa diunduh sebagai file kalender `.ics` (Google Calendar, Outlook, kalender HP).
- **Statistik**: funnel (dilamar → ada respons → interview → tawaran), median lama perusahaan membalas, lamaran per minggu, dan tingkat respons per sumber lowongan.
- **Pencocok CV**: skor 0-100 dari skill yang diminta lowongan dan terlihat di CV. Syarat wajib dibobot lebih berat daripada nilai tambah, dan "Golang atau Java" cukup dipenuhi salah satunya. Hasilnya bisa dijelaskan: skill apa yang sudah ada dan apa yang belum.
- **Saran perbaikan CV dari AI** (paket Pro): model bahasa yang berjalan lokal lewat [Ollama](https://ollama.com) memberi 3-5 saran. Prompt-nya diuji supaya tidak menyuruh pengguna mengarang pengalaman.
- **Paket Gratis dan Pro**: Gratis dibatasi 25 lamaran aktif dan 5 pencocokan per bulan. Upgrade lewat alur pembayaran simulasi dengan webhook bertanda tangan.
- **CV dari PDF**: teks diambil dari PDF di server, dan file PDF-nya tidak disimpan.

| Hasil pencocokan | Statistik | Tampilan HP |
| --- | --- | --- |
| ![Hasil pencocokan CV dengan skill yang ada dan belum](docs/screenshots/hasil-cocok-desktop.png) | ![Halaman statistik dengan funnel dan grafik mingguan](docs/screenshots/statistik-desktop.png) | ![Daftar lamaran di layar HP](docs/screenshots/lamaran-mobile.png) |

## Desain

Gabungan dua panduan:

- **Institutional Trust** untuk yang dipakai bekerja: panel, tabel, dan pesan bersudut tajam. Tema terang sebagai bawaan, teks minimal 16 px, area klik 44 px, label di atas setiap input, tombol utama solid, tombol sekunder bertepi (bukan ghost), dan garis pemisah tipis. Bayangan hanya untuk yang menimpa layar.
- **Pristine iOS** untuk ringkasan: sudut membulat 16 px hanya di kartu angka kunci dan kartu skor kecocokan, judul besar tebal rata kiri, ikon outline seragam ([Lucide](https://lucide.dev)) di tab bar HP, dan tema gelap.

Bentuk kotak dibagi dua: kotak kerja (panel, tabel, pesan) bersudut tajam, kotak ringkasan (kartu angka, grafik, saldo, dialog) membulat penuh 16 px. Kontrol seperti tombol, input, dan daftar pilihan hanya membulat di kiri atas dan kanan bawah. Warna: hitam-putih. Tombol utama hitam `#111111` di tema terang dan putih di tema gelap. Latar putih `#FFFFFF` dengan teks `#111111` di tema terang, latar hitam `#000000` dengan teks putih di tema gelap; kotak dipisah garis tipis, tanpa latar abu-abu. Tag dan pesan tidak memakai warna pudar: tag status yang perlu dilihat diisi penuh (hijau, oranye, merah dari palet Material Google, teks putih), tag lainnya polos bergaris; kotak pesan berlatar polos dengan garis tepi warna nadanya. Font [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans), huruf buatan Tokotype untuk identitas kota Jakarta.

Angka kunci dikumpulkan di satu kartu yang dibagi garis, bukan satu kartu dan satu ikon per angka. Fitur di halaman depan ditulis sebagai daftar bernomor, bukan kartu berikon.

Komponen yang tidak ada di HTML biasa memakai [React Aria Components](https://react-spectrum.adobe.com/react-aria/) dari Adobe: daftar pilihan (status, sumber, urutan), pemilih tanggal dengan kalender berformat hh/bb/tttt, dialog konfirmasi sebelum menghapus lamaran, batang ukur kuota dan skor (`role=meter`), serta tooltip. Nilainya dikirim lewat input form biasa, jadi Server Actions tidak berubah.

Kalau keduanya bertabrakan, aksesibilitas yang menang. Teks isi tetap 16 px, dan header serta tab bar memakai latar solid, bukan transparan dengan blur. Tema gelap mengikuti setelan sistem dan bisa diganti lewat tombol di header. Pilihannya disimpan di `localStorage` dan dipasang oleh skrip kecil di `<head>` sebelum halaman digambar, jadi tidak ada kedipan tema terang.

| Dasbor (gelap) | Statistik (gelap) | HP (gelap) |
| --- | --- | --- |
| ![Dasbor dalam tema gelap](docs/screenshots/dasbor-desktop-gelap.png) | ![Statistik dalam tema gelap](docs/screenshots/statistik-desktop-gelap.png) | ![Daftar lamaran di HP dalam tema gelap](docs/screenshots/lamaran-mobile-gelap.png) |

## Menjalankan di lokal

Butuh Docker.

```bash
git clone <url-repo> pelacak-lamaran && cd pelacak-lamaran
cp .env.example .env
docker compose up --build
```

Buka http://localhost:3000. Service `migrate` menjalankan migrasi database dan menyiapkan akun demo sebelum aplikasi mulai.

Saran AI butuh Ollama di komputer yang sama (`ollama pull qwen2.5:7b`, lalu `ollama serve`). Tanpa Ollama, semua fitur lain tetap jalan, dan halaman hasil pencocokan memberi tahu bahwa model sedang tidak aktif.

### Mode pengembangan

Butuh Node.js 20.19+ dan npm 11 (`npm install -g npm@11`).

```bash
npm ci
docker compose up -d db      # Postgres di port 5436, plus database lamaran_test
npm run db:migrate && npm run db:seed
npm run dev
```

| Perintah | Fungsi |
| --- | --- |
| `npm test` | Unit test (Vitest), tanpa database |
| `npm run test:integration` | Test ke Postgres sungguhan di database `lamaran_test` |
| `npm run test:e2e` | Build produksi lalu test end-to-end di Chromium, desktop dan HP (Playwright) |
| `npm run eval` | Evaluasi pencocok CV terhadap 30 pasangan berlabel |
| `npm run eval:llm` | Evaluasi saran AI. Butuh Ollama aktif |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Pemeriksaan statis |

## Arsitektur

```mermaid
flowchart LR
  B[Browser] -->|form + Server Actions| N[Next.js 16<br>App Router]
  B -. cookie sesi .-> P[proxy.ts<br>cek cepat ada cookie]
  P --> N
  N --> DAL[src/server/*<br>cek sesi + kepemilikan data]
  DAL --> DB[(PostgreSQL<br>Drizzle ORM)]
  N --> L[src/lib/*<br>fungsi murni: skor, statistik, ics, validasi]
  DAL -->|saran AI, paket Pro| O[Ollama lokal<br>qwen2.5:7b]
  S[Simulator pembayaran] -->|POST bertanda tangan HMAC| W[/api/webhooks/pembayaran/]
  W --> DAL
```

- **`src/lib`**: logika tanpa database dan tanpa React (skor kecocokan, statistik, file kalender, validasi). Bagian ini dites dengan unit test.
- **`src/server`**: semua akses database. Setiap fungsi menerima `userId` dan menyaringnya di query, jadi pengguna tidak bisa membaca data orang lain walaupun menebak ID. Bagian ini dites ke Postgres sungguhan.
- **`src/app`**: halaman dan Server Actions. Lapisan ini tipis: memeriksa sesi, memanggil `src/server`, lalu menampilkan hasilnya.

Skema database ada di [src/db/schema.ts](src/db/schema.ts). Riwayat status disimpan di tabel terpisah (`status_events`), bukan ditimpa, supaya statistik seperti "berapa hari sampai dibalas" bisa dihitung.

## Pencocok CV dan evaluasinya

Skor dihitung tanpa LLM. Teks lowongan dipecah per baris, dan setiap baris diberi prioritas sesuai bagiannya: di bawah "Kualifikasi" bobotnya 3, di bawah "Tanggung jawab" bobotnya 2, dan di bawah "Nilai tambah" atau yang ditandai "diutamakan" bobotnya 1. Skill dikenali lewat kamus berisi sekitar 100 skill beserta aliasnya (misalnya `k8s` → Kubernetes, `pembukuan` → Akuntansi). Skor adalah persentase bobot yang terpenuhi oleh skill di CV.

Pendekatan ini dipilih karena hasilnya bisa dijelaskan ke pengguna, cepat, gratis, dan bisa dites. Kelemahannya, skill yang tidak ada di kamus tidak terhitung.

**Evaluasi** ([evals/cv-match](evals/cv-match)): 6 CV fiktif x 5 lowongan = 30 pasangan, yang saya beri label cocok, sebagian, atau tidak cocok *sebelum* melihat skornya.

| Metode | Spearman | CV terbaik per lowongan benar | Urutan pasangan benar | Level sesuai label |
| --- | --- | --- | --- | --- |
| Kamus skill + bobot bagian (dipakai aplikasi) | 0,88 | 5/5 | 93% | 80% |
| Kamus skill tanpa bobot | 0,88 | 5/5 | 93% | 83% |
| Kemiripan kata (Jaccard), pembanding | 0,74 | 5/5 | 91% | 67% |

Dari evaluasi ini, dua perubahan masuk ke kode:

1. Lowongan backend menulis "Golang **atau** Java", tapi awalnya keduanya dihitung wajib, sehingga CV backend yang jelas cocok hanya dapat skor 57. Sekarang skill dalam satu baris dengan "atau" dihitung sebagai satu syarat (skor jadi 68).
2. Alias `dashboard` untuk "Visualisasi Data" ternyata menangkap developer frontend yang "membangun dashboard". Alias itu dibuang, dan Spearman naik dari 0,85 ke 0,88.

Jujur saja: di data sekecil ini pembobotan bagian belum terbukti membantu. Urutannya sama persis dengan versi tanpa bobot, dan level yang sesuai label malah satu pasangan lebih sedikit. Bobot tetap dipakai karena "wajib" dan "nilai tambah" memang beda arti bagi pelamar, tapi angka di atas belum mendukung klaim bahwa skornya jadi lebih akurat. Labelnya juga dibuat oleh satu orang (saya).

**Saran AI** ([evals/cv-match/results-llm.md](evals/cv-match/results-llm.md)) diuji di 10 pasangan dengan `qwen2.5:7b`. Selain format dan relevansi, dicek juga apakah model menyuruh menulis "pengalaman" untuk skill yang tidak ada di CV, karena itu sama saja menyuruh berbohong.

| Versi prompt | Format valid | Membahas skill yang kurang | Menyuruh mengarang pengalaman |
| --- | --- | --- | --- |
| 1. "Jangan menyarankan mengarang pengalaman" | 10/10 | 10/10 | 8/10 |
| 2. Aturan eksplisit: skill yang kurang dianggap tidak dimiliki | 10/10 | 6/10 | 2/10 |
| 3. Versi 2 + saran pertama wajib membahas skill yang kurang dengan cara jujur | 10/10 | 9/10 | 1/10 |

Pemeriksaan "mengarang" memakai heuristik kata kunci, jadi tidak menangkap semuanya. Contohnya, di versi 3 masih ada saran "perjelas penggunaan React" untuk CV yang tidak menyebut React sama sekali. Karena itu, di aplikasi saran AI selalu diberi catatan untuk diperiksa ulang.

## Keputusan dan trade-off

| Keputusan | Alasan | Harganya |
| --- | --- | --- |
| Sesi di database (token acak, yang disimpan hanya hash SHA-256-nya), bukan JWT | Logout dan "keluar dari semua perangkat" bisa langsung berlaku. Kalau database bocor, isinya tidak bisa dipakai sebagai cookie | Satu query per request |
| Rate limit login per email (5 kali gagal / 15 menit), disimpan di Postgres | Tidak butuh Redis. Per email, bukan per IP, karena pengguna di balik NAT kantor atau kampus berbagi IP | Penyerang bisa sengaja mengunci email orang lain selama 15 menit |
| Skor kecocokan tanpa LLM, LLM hanya untuk saran | Skor harus konsisten, cepat, dan bisa dijelaskan. LLM lokal lambat dan jawabannya bisa berubah-ubah | Skill di luar kamus tidak terhitung |
| Ollama lokal, bukan API LLM berbayar | Gratis, dan isi CV tidak dikirim ke pihak ketiga | Butuh komputer yang cukup kuat. Saran AI tidak tersedia di hosting gratis |
| Riwayat status di tabel terpisah | Statistik "sampai tahap mana" dan "berapa lama dibalas" butuh riwayat, bukan hanya status terakhir | Setiap ubah status menulis dua baris, dibungkus transaksi |
| Cache Components (Next.js 16) tetap dinyalakan | Akan jadi bawaan di versi mayor berikutnya. Halaman dapat shell statis yang tampil instan, lalu data pengguna di-stream | Setiap bagian yang membaca sesi harus di dalam `<Suspense>`. Beberapa bug di bawah berasal dari sini |
| Kuota dan masa Pro dihitung saat dibaca, tanpa cron | Paket Pro yang kedaluwarsa otomatis dianggap Gratis, dan kuota bulanan reset sendiri di tanggal 1 (WIB) | Kolom `plan` di database bisa tetap "pro" setelah kedaluwarsa. Yang dipakai adalah `effectivePlan()` |

## Pembayaran (simulasi)

Alurnya meniru payment gateway sungguhan:

1. Pengguna menekan **Upgrade ke Pro**, dan server membuat pesanan berstatus `menunggu`.
2. Halaman simulasi (pengganti halaman Midtrans atau Xendit) mengirim webhook ke `/api/webhooks/pembayaran` lewat HTTP, ditandatangani HMAC-SHA256 atas `timestamp.body`.
3. Webhook menolak tanda tangan yang salah atau request yang lebih tua dari 5 menit. Setiap event dicatat dengan ID event sebagai primary key, jadi event yang dikirim ulang tidak diproses dua kali. Pesanan dikunci (`SELECT ... FOR UPDATE`), sehingga dua webhook yang datang bersamaan tidak memperpanjang Pro dua kali. Ini dibuktikan oleh test integrasi.

Untuk memakai gateway sungguhan, cukup ganti halaman simulasi dan sesuaikan format tanda tangan di `src/lib/billing.ts`. Midtrans dan Xendit sama-sama menyediakan mode sandbox gratis, tapi butuh akun.

## Hasil pengujian

Unit, integrasi, dan E2E terakhir dijalankan pada 3 Desember 2026 di Windows 11, Node 20.19, Postgres 18, Chromium dari Playwright 1.65. Lighthouse dan Docker Compose diuji pada 29 November 2026 dengan Postgres 17. CI di GitHub Actions memakai Postgres 17.

| Jenis | Jumlah | Hasil |
| --- | --- | --- |
| Unit test (logika murni) | 33 | Semua lulus |
| Test integrasi ke Postgres (auth, kepemilikan data, kuota, webhook, akun demo) | 33 | Semua lulus |
| End-to-end, desktop 1280 px + Pixel 7 | 12 skenario, 23 run (cek header laptop hanya di desktop) | Semua lulus |
| Aksesibilitas axe (WCAG 2.1 AA), 12 halaman x 2 ukuran layar, ditambah 5 halaman di tema gelap | | 0 pelanggaran |
| Lighthouse, halaman depan dan `/masuk` | | HP 97-99, sisanya 100; desktop 100 semua |
| Docker Compose dari nol | | Migrasi, akun demo, aplikasi, webhook, dan saran AI ke Ollama di host berjalan |

Rincian setiap test ada di [docs/laporan-pengujian.md](docs/laporan-pengujian.md). Lighthouse baru diukur untuk halaman publik, karena halaman aplikasi butuh login.

## Yang akan saya ubah kalau mengulang

- Menambah label evaluasi dari orang lain (idealnya rekruter), karena 30 pasangan berlabel dari satu orang terlalu sedikit untuk menyimpulkan bahwa pembobotan bagian benar-benar membantu.
- Mengganti heuristik "mengarang pengalaman" dengan pemeriksaan yang membandingkan isi saran dengan daftar skill di CV, karena heuristik sekarang melewatkan kasus seperti contoh React di atas.
- Pengingat lewat email, bukan hanya file kalender. Fitur ini butuh layanan email dan cron, jadi ditunda karena proyek ini dibatasi tanpa biaya.
- Rate limit login juga per IP selain per email, supaya penyerang tidak bisa mengunci akun orang lain semudah sekarang.

## Struktur

```
src/
  app/            halaman (App Router), Server Actions, route webhook dan kalender
  components/     komponen UI sesuai sistem desain (tombol, field, kartu, tabel)
  db/             skema Drizzle dan koneksi
  lib/            logika murni: skor, statistik, tanggal, ics, validasi, billing
  server/         akses database, sesi, Ollama
  proxy.ts        pemeriksaan cookie sebelum halaman aplikasi
drizzle/          migrasi SQL
evals/cv-match/   data berlabel dan skrip evaluasi
scripts/          migrasi dan seed
tests/            unit, integrasi, e2e
```

## Catatan pengembangan di Windows

- Kalau Vitest gagal dengan `Cannot read properties of undefined (reading 'config')`, jalankan dari path dengan huruf drive besar (`C:\...`). Terminal VS Code kadang membuka folder sebagai `c:\...`.
- `npm ci` di Docker dan CI memakai npm 11, karena lockfile dibuat dengan npm 11 dan npm 10 menolaknya.

## Lisensi

MIT. Font [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) (OFL), ikon dari [Lucide](https://lucide.dev) (ISC).
