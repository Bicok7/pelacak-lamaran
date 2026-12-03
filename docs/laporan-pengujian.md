# Laporan Pengujian: Pelacak Lamaran

Tanggal: 29 November 2026
Lingkungan: Windows 11, Node 20.19.5, npm 11.6, PostgreSQL 17 (Docker), Chromium (Playwright 1.65), Ollama 0.40 dengan `qwen2.5:7b`
Build: produksi (`next build`, Next.js 16.4.6 dengan Cache Components)

## Ringkasan

| Pemeriksaan | Hasil |
| --- | --- |
| ESLint, Prettier, TypeScript strict | Bersih |
| Unit test | 33 / 33 lulus |
| Test integrasi ke Postgres | 33 / 33 lulus |
| End-to-end | 23 / 23 lulus (12 skenario; cek header laptop hanya di desktop) |
| Aksesibilitas axe, WCAG 2.1 AA | 0 pelanggaran di 12 halaman (desktop dan HP) dan 5 halaman di tema gelap |
| Evaluasi pencocok CV | Spearman 0,88; CV terbaik benar di 5/5 lowongan |
| Evaluasi saran AI | Format valid 10/10, membahas skill yang kurang 9/10, menyuruh mengarang 1/10 |
| Docker Compose dari nol | Jalan: migrasi, seed, aplikasi, webhook, saran AI ke Ollama di host |
| Lighthouse (halaman publik) | HP 97-100, desktop 100 di keempat kategori |

## Unit test (Vitest, tanpa database)

| Modul | Jumlah | Yang diuji |
| --- | --- | --- |
| `lib/match` (pencocok CV) | 14 | Alias dan nama resmi, alias panjang menutup alias pendek ("React Native" tidak ikut dihitung "React"), kata yang mirip tidak salah tangkap (JavaScript bukan Java, PostgreSQL bukan SQL, "excellent" bukan Excel, "JNE Express" bukan Express.js, "dashboard" bukan visualisasi data), skill bersimbol (C#, C++, ASP.NET, CI/CD), huruf tunggal diabaikan, prioritas per bagian, "diutamakan" di tengah kalimat, syarat "A atau B", ambang level 70/45, penolakan lowongan yang terlalu pendek |
| `lib/stats` | 6 | Funnel dari riwayat (lamaran yang ditolak setelah interview tetap terhitung sampai interview), median lama respons, "mundur" bukan respons, lamaran 14 hari tanpa kabar, pengelompokan per minggu mulai Senin, pengguna tanpa data |
| `lib/dates`, `lib/billing`, `lib/ics`, `lib/validation` | 13 | Tanggal WIB walau server di UTC, tanda tangan webhook (benar, body diubah, request lama, header kosong), payload webhook, masa berlaku Pro, file kalender (escape teks, pelipatan baris maksimal 75 byte), validasi form |

## Test integrasi (Vitest ke Postgres `lamaran_test`)

| Area | Jumlah | Yang diuji |
| --- | --- | --- |
| Pendaftaran dan login | 6 | Email ganda ditolak, termasuk beda huruf besar-kecil; hash argon2id; pesan yang sama untuk email tidak terdaftar dan kata sandi salah; terkunci setelah 5 kali gagal dan terbuka lagi setelah 15 menit; login berhasil menghapus hitungan gagal |
| Sesi | 4 | Token disimpan sebagai hash; sesi kedaluwarsa ditolak dan dihapus; diperpanjang kalau sisa kurang dari 15 hari; logout |
| Kepemilikan data | 2 | Pengguna lain tidak bisa membaca, mengubah, atau menghapus; ID bukan UUID tidak sampai ke database |
| Riwayat status | 3 | Status awal dan setiap perubahan tercatat, tapi edit tanpa perubahan status tidak; ubah status saja mempertahankan field lain; status akhir menghapus jadwal follow-up |
| Batas paket | 3 | Lamaran aktif ke-26 ditolak di paket Gratis, tapi lamaran berstatus akhir tetap boleh; membuka kembali lamaran yang sudah selesai ikut dihitung; 30 lamaran yang dikirim bersamaan hanya diterima 25 |
| Daftar dan pengingat | 3 | Filter, pencarian tanpa membedakan huruf, karakter `%` diperlakukan biasa; pengingat jadwal dan "tanpa kabar"; "sudah follow-up" memindahkan pengingat 7 hari |
| Webhook pembayaran | 7 | Sukses mengaktifkan Pro 30 hari; event ganda diproses sekali; **dua webhook bersamaan untuk pesanan yang sama hanya memperpanjang sekali**; perpanjangan dari tanggal berakhir lama; tanda tangan salah; nominal tidak sesuai; event sukses yang datang setelah event gagal diabaikan |
| Kuota pencocokan | 3 | Berhenti di 5 per bulan, reset tanggal 1 WIB (bukan UTC); 8 pencocokan bersamaan hanya diterima 5; percobaan yang kurang data tidak memotong kuota |
| Akun demo | 2 | 4 pemanggilan bersamaan menghasilkan satu akun; data dibuat ulang setelah 3 hari dengan tanggal relatif |

## End-to-end (Playwright, build produksi)

Setiap skenario dijalankan di desktop 1280x900 dan Pixel 7.

| Skenario | Desktop | HP |
| --- | --- | --- |
| Halaman aplikasi tanpa login diarahkan ke `/masuk?lanjut=...`, lalu kembali ke halaman itu setelah login | Lulus | Lulus |
| Kata sandi salah: pesan yang tidak membocorkan apakah email terdaftar | Lulus | Lulus |
| Pendaftaran: kata sandi pendek ditandai, email tetap terisi | Lulus | Lulus |
| Dasbor demo: 4 pengingat dengan alasan yang benar ("kemarin", "hari ini", "45 hari") | Lulus | Lulus |
| Statistik demo: funnel 16, 4, 1 | Lulus | Lulus |
| Pencocokan dari lamaran: skor tampil, GraphQL dan Docker tercatat sebagai kurang, saran AI terkunci di Gratis | Lulus | Lulus |
| Alur lengkap: validasi form, simpan, ubah status, riwayat, unduh `.ics` (tanggal diperiksa), hapus | Lulus | Lulus |
| Filter status dan pencarian di daftar lamaran | Lulus | Lulus |
| Upgrade Pro lewat halaman simulasi dan webhook HTTP, badge berubah jadi Pro | Lulus | Lulus |
| 12 halaman: tidak ada scroll horizontal, 0 pelanggaran axe | Lulus | Lulus |
| Tema gelap: tombol mengganti tema, pilihan bertahan setelah reload, 5 halaman lolos axe | Lulus | Lulus |
| Header satu baris dan tanpa scroll horizontal di lebar 1024 dan 1280 px | Lulus | Tidak relevan (menu ada di tab bar) |

## Diuji manual di Docker Compose

| Langkah | Hasil |
| --- | --- |
| `docker compose up --build` dari image kosong | Migrasi selesai, akun demo dibuat, aplikasi siap di port 3000 |
| `/dasbor` tanpa cookie | 307 ke `/masuk?lanjut=%2Fdasbor` |
| Upgrade Pro dari dalam container | Webhook diterima, paket aktif |
| Saran AI dari container ke Ollama di host (`host.docker.internal`) | Saran muncul dalam 9,8 detik |

## Lighthouse

Dijalankan ke build produksi (`next start`) dengan Lighthouse CLI, setelan bawaan (HP, throttling 4G lambat) dan `--preset=desktop`. Halaman aplikasi tidak diukur karena butuh sesi login.

| Halaman | Perangkat | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | HP | 99 | 100 | 100 | 100 | 2,2 s | 0 |
| `/` | Desktop | 100 | 100 | 100 | 100 | 0,5 s | 0 |
| `/masuk` | HP | 97 | 100 | 100 | 100 | 2,5 s | 0 |
| `/masuk` | Desktop | 100 | 100 | 100 | 100 | 0,5 s | 0 |

## Ganti desain (Institutional Trust + iOS)

Tampilan diganti ke gabungan panduan Institutional Trust dan Pristine iOS (lihat bagian Desain di README). Semua test di atas dijalankan ulang setelahnya. Temuan selama ganti desain:

| # | Temuan | Perbaikan | Ditemukan oleh |
| --- | --- | --- | --- |
| 1 | ESLint `react-hooks/set-state-in-effect` di tombol tema | Tema dibaca lewat `useSyncExternalStore` (atribut `data-theme` dan `matchMedia`), bukan `useEffect` + `useState` | ESLint |
| 2 | Nama aplikasi terlipat dua baris di header HP | Di HP hanya logo yang tampil; nama tetap dibacakan pembaca layar | Screenshot HP |
| 3 | "Cocokkan CV" dan nama pengguna terlipat dua-tiga baris di header 1280 px | Label menu pendek, ikon menu disembunyikan di bawah 1280 px, nama pengguna hanya di layar 1536 px ke atas | Screenshot desktop, lalu dikunci dengan test E2E |
| 4 | Badge "Cocok" di hasil pencocokan masih kotak bergaris, beda dari badge status lain | Diganti pil dengan titik warna | Screenshot desktop |
| 5 | Menu atas berbentuk segmented control (enam tombol di wadah abu-abu) terasa seperti filter, bukan navigasi | Diganti tautan teks biasa yang langsung menyusul logo; halaman aktif ditandai garis 2 px di tepi bawah header. Ikon menu dihapus dari header dan tetap ada di tab bar HP | Review pemilik proyek |

## Redesain kedua: bentuk 50/50 dan komponen React Aria

Hasil review: tampilan masih terasa template karena semua kotak berupa kartu bundar 16 px, setiap angka punya kartu dan ikon sendiri, fitur di halaman depan berupa kartu berikon, dan pesan berupa blok warna penuh. Yang diubah: sudut 6 px untuk panel, tombol, input, tabel, dan pesan; tag 4 px; 16 px hanya untuk kartu angka kunci dan skor kecocokan. Judul panel dipisah garis dari isinya. Logo berupa daftar dengan tanda centang, tanpa kotak; favicon ikut diganti. Pilihan, tanggal, konfirmasi hapus, batang kuota dan skor, serta tombol tema memakai React Aria Components 1.22.

| # | Temuan | Penyebab | Perbaikan | Ditemukan oleh |
| --- | --- | --- | --- | --- |
| 1 | Tombol sekunder ("Sudah follow-up", "Daftar gratis") tampil tanpa garis tepi | Kelas `border-transparent` di dasar tombol menimpa `border-field` milik varian sekunder | Warna tepi hanya ditulis di masing-masing varian | Review screenshot |
| 2 | `getByLabel('Perusahaan')` menemukan dua elemen | React Aria Select menyimpan `<select>` tersembunyi untuk isi otomatis browser; namanya diambil dari teks pilihannya ("Situs perusahaan") | Test memakai `getByRole('textbox', ...)` | Test E2E |
| 3 | Pilihan kosong ("Semua", "Pilih sumber") tidak bisa dipakai sebagai kunci React Aria | Kunci tidak boleh string kosong | Kunci pengganti di komponen, nilai yang dikirim ke server tetap `''` lewat input tersembunyi | Typecheck dan test filter |
| 4 | Lamaran bisa terhapus hanya dengan membuka panel lalu satu klik | Konfirmasi berupa `<details>` | Dialog `alertdialog` dengan tombol Batal sebagai fokus awal | Review alur |
| 5 | Kolom tanggal tampil `11/30/2026` di browser berbahasa Inggris | Input tanggal bawaan mengikuti bahasa browser | Pemilih tanggal React Aria dengan locale `id-ID` | Review screenshot |

Setelah perubahan: typecheck dan ESLint lulus, 33 unit test lulus, 23 test E2E lulus (desktop dan HP, termasuk axe tema terang dan gelap), screenshot diperbarui. Plugin pemangkas teks bawaan React Aria belum tersedia untuk Turbopack, jadi teks bawaan 34 bahasa ikut di bundle klien.

## Bug yang ditemukan saat pengujian

| # | Gejala | Penyebab | Perbaikan | Ditemukan oleh |
| --- | --- | --- | --- | --- |
| 1 | Build gagal: `usePathname()` di luar `<Suspense>` | Dengan Cache Components, nilai URL hanya ada saat request | Navigasi dibungkus `<Suspense>` dengan fallback menu yang sama tanpa penanda aktif | `next build` |
| 2 | Halaman login gagal tampil dengan error "`new Date()` saat prerender" | Waktu sekarang dipakai tanpa menandai bagian itu sebagai per-request | `await connection()` di `getCurrentUser()` | Log server saat E2E |
| 3 | Isian login hilang dan pesan error tidak muncul, hanya saat test paralel | Form login dirender dua kali: fallback `<Suspense>`, lalu versi yang membaca `?lanjut=` | Form dirender sekali; `?lanjut=` dibaca saat form dikirim | E2E (gagal hanya saat paralel) |
| 4 | Data demo dibuat ulang setiap hari | Ambang "basi" tidak memperhitungkan lamaran terbaru yang selalu bertanggal "2 hari lalu" | Ambang dihitung dari tanggal lamaran terbaru di data demo | Test integrasi |
| 5 | Dua klik "Coba akun demo" bersamaan berpotensi bentrok | Pengecekan "sudah ada?" lalu insert tanpa kunci | `pg_advisory_xact_lock` dan pengecekan ulang di dalam transaksi | Review kode, lalu dibuktikan test |
| 6 | Tautan di paragraf tidak bergaris bawah | Preflight Tailwind menghapus `text-decoration` | Garis bawah dikembalikan di CSS dasar | axe (`link-in-text-block`) |
| 7 | Tabel lamaran meluber di HP | Lima kolom di layar 412 px | Kolom tanggal dan sumber disembunyikan di HP, ringkasannya dipindah ke bawah nama perusahaan | Screenshot HP |
| 8 | CV backend hanya dapat skor 57 untuk lowongan backend | "Golang atau Java" dihitung dua syarat wajib | Skill dalam satu baris dengan "atau" jadi satu syarat | Eval pencocok CV |
| 9 | CV frontend terdeteksi punya skill "Visualisasi Data" | Alias `dashboard` terlalu lebar | Alias dibuang; Spearman naik 0,85 ke 0,88 | Review screenshot hasil pencocokan |
| 10 | Saran AI menyuruh mengarang pengalaman di 8 dari 10 kasus | Prompt hanya melarang secara umum | Aturan eksplisit dan contoh kalimat yang boleh; turun ke 1 dari 10 | Eval saran AI |
| 11 | `npm ci` gagal di Docker | Lockfile dari npm 11, image membawa npm 10 | npm 11 dipasang di Docker dan CI | `docker compose build` |
| 12 | `.env.example` ikut diabaikan git | `.gitignore` bawaan Next.js memakai pola `.env*` | Pengecualian `!.env.example` | `git check-ignore` |
| 13 | Batas lamaran aktif dan kuota pencocokan bisa dilewati dengan request bersamaan | Kuota dicek dulu, lalu insert, tanpa kunci | Cek dan insert di satu transaksi dengan `pg_advisory_xact_lock` per pengguna | Review kode sebelum rilis, lalu dibuktikan test (gagal tanpa kunci, lulus dengan kunci) |

## Batasan yang diketahui

- Label data evaluasi dibuat oleh satu orang dan jumlahnya hanya 30 pasangan.
- Heuristik "mengarang pengalaman" tidak menangkap semua kasus. Contoh yang lolos: "perjelas penggunaan React" untuk CV tanpa React.
- Belum di-deploy. Hosting gratis untuk Next.js dan Postgres butuh akun (misalnya Vercel dan Neon), dan saran AI tidak bisa jalan di sana tanpa server Ollama.
- Pengujian browser hanya di Chromium.

## Perapian kode

- Token warna tema terang dan gelap ditulis sekali dengan `light-dark()`; utilitas CSS yang tidak dipakai lagi dibuang.
- Dibuang: konstanta `COOKIE_MAX_AGE_SECONDS` yang tidak dipakai, impor yang tersisa, komentar dokumentasi yang terduplikasi di `server/demo.ts`, dan `export` pada nilai yang hanya dipakai di filenya sendiri (dicari dengan knip).
- Komentar yang cuma menceritakan desain dibuang.

Setelah perapian: typecheck, ESLint, dan Prettier bersih; 33 unit test, 31 test integrasi, dan 23 test E2E lulus.

## Revisi bentuk, warna, dan font

- Sudut kotak: hanya kiri atas dan kanan bawah yang membulat, dua sudut lainnya tajam. Ditulis sebagai token (`border-radius: 10px 0`), jadi berlaku sama di semua kotak: tombol, input, panel, kartu, pesan, tag.
- Warna diganti dari palet bawaan Tailwind (slate, cyan, merah, hijau standar) ke palet sendiri: navy `#173F66` di atas latar kertas hangat untuk tema terang, grafit dengan aksen biru baja untuk tema gelap. Kontras dicek ulang dengan axe di tema terang dan gelap.
- Font Inter diganti Plus Jakarta Sans. Spasi antarkata ditambah sedikit karena bawaan font ini rapat, sehingga `Rp 89.000` sempat terbaca menempel.
- Favicon dan ikon aplikasi dibuat ulang dengan bentuk sudut dan warna yang sama.

Setelah revisi: typecheck lulus, 23 test E2E lulus, screenshot diperbarui.

## Revisi bentuk kotak

Bentuk diagonal (hanya kiri atas dan kanan bawah membulat) sekarang khusus untuk kontrol: tombol, input, daftar pilihan, segmented control, dan tag. Kotak dibagi dua: kotak kerja (panel, tabel, pesan, area impor) bersudut tajam, kotak ringkasan (kartu angka, grafik, saldo, ringkasan transaksi, dialog) membulat penuh 16 px. Popover dan tooltip membulat 10 px.

Setelah revisi: semua test E2E lulus lagi (axe tema terang dan gelap), screenshot diperbarui.

## Revisi kotak pesan

Kotak pesan tidak lagi memakai garis warna tebal di kiri. Latarnya sekarang diisi warna nada pesannya (oranye untuk peringatan, merah untuk kesalahan, hijau untuk berhasil, biru untuk info) dengan opasitas 12% lewat `color-mix()`, bertepi tipis dari warna yang sama, dan judul serta ikonnya memakai versi warna yang kontras. Kontras teks dicek ulang dengan axe di tema terang dan gelap; semua test E2E lulus dan screenshot diperbarui.

## Revisi warna

Palet navy di atas kertas hangat diganti hitam-putih; warna pink yang sempat dicoba dibuang. Latar putih `#FFFFFF` dengan teks `#111111` di tema terang, latar hitam `#000000` dengan teks putih di tema gelap; kotak dipisah garis tipis, tanpa latar abu-abu.

Tag status dibuat tegas: Screening, Tes, dan Interview diisi hitam (putih di tema gelap), Tawaran dan Diterima diisi hijau, Ditolak diisi merah, Dilamar dan Mundur polos bergaris. Label hasil pencocokan (Cocok, Sebagian cocok, Kurang cocok) diisi hijau, oranye, atau merah penuh. Daftar skill dan label paket Gratis polos bergaris. Kotak pesan dan ringkasan kesalahan form berlatar polos dengan garis tepi warna nadanya; kepala tabel tidak lagi berlatar abu-abu. Kontras dicek ulang dengan axe di tema terang dan gelap. Ikon aplikasi dibuat ulang dengan warna hitam.

Setelah revisi: typecheck, ESLint, dan Prettier bersih; 64 test unit dan integrasi serta 23 test E2E lulus; screenshot diperbarui.

Tombol hapus diperbaiki: di tema gelap latarnya merah muda `#EE675C`, dan teks putih di atasnya cuma 2,9:1. Sekarang teksnya hitam di tema gelap (`--on-error`), dan hover memakai `--error-hover` supaya tetap terlihat berubah di kedua tema.

## Pemeriksaan sebelum rilis

Tanggal: 3 Desember 2026, PostgreSQL 18 lokal.

Review kode menemukan bug 13 di atas. Dua test integrasi baru ditulis lebih dulu dan gagal (8 pencocokan bersamaan semuanya lolos; lebih dari 25 lamaran aktif tersimpan), lalu lulus setelah kunci ditambahkan.

Tabel evaluasi di README sempat memuat angka lama untuk metode "tanpa bobot" (0,86 dan 91%). Angka yang benar dari `npm run eval` adalah 0,88 dan 93%, sama dengan metode berbobot, jadi kesimpulan di README ikut diubah: pembobotan bagian belum terbukti lebih akurat di data ini.

Hasil: ESLint, Prettier, dan typecheck bersih; 33 unit test, 33 test integrasi, dan 23 test E2E lulus.
