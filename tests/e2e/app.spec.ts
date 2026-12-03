import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loginDemo, pickOption, registerFresh, typeDate } from './helpers';

test.describe('akses dan login', () => {
  test('halaman aplikasi tanpa login diarahkan ke halaman masuk, lalu kembali setelah login', async ({ page }) => {
    const email = await registerFresh(page);
    await page.getByRole('button', { name: 'Keluar' }).click();
    await expect(page).toHaveURL('/');

    await page.goto('/statistik');
    await expect(page).toHaveURL(/\/masuk\?lanjut=%2Fstatistik/);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Kata sandi').fill('kata-sandi-uji-panjang');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Statistik' })).toBeVisible();
  });

  test('kata sandi salah memberi pesan yang tidak membocorkan apakah email terdaftar', async ({ page }) => {
    await page.goto('/masuk');
    await page.getByLabel('Email').fill('tidak-ada@contoh.id');
    await page.getByLabel('Kata sandi').fill('apa-saja');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page.locator('main').getByRole('alert')).toContainText('Email atau kata sandi salah.');
  });

  test('pendaftaran menolak kata sandi pendek dan menandai kolomnya', async ({ page }) => {
    await page.goto('/daftar');
    await page.getByLabel('Nama').fill('Budi');
    await page.getByLabel('Email').fill('budi@contoh.id');
    await page.getByLabel('Kata sandi').fill('pendek');
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await expect(page.getByLabel('Kata sandi')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Kata sandi minimal 10 karakter').first()).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveValue('budi@contoh.id');
  });
});

test.describe('akun demo', () => {
  test('dasbor menampilkan pengingat follow-up dan ringkasan', async ({ page }) => {
    await loginDemo(page);
    await expect(page.getByRole('heading', { name: '4 lamaran perlu ditindaklanjuti' })).toBeVisible();
    const list = page.getByRole('region', { name: '4 lamaran perlu ditindaklanjuti' }).getByRole('listitem');
    await expect(list.filter({ hasText: 'Ruang Belajar Kita' })).toContainText('Jadwal follow-up kemarin');
    await expect(list.filter({ hasText: 'Klinik Sehat Bersama' })).toContainText('Jadwal follow-up hari ini');
    await expect(list.filter({ hasText: 'Logistik Cepat Indonesia' })).toContainText('Belum ada kabar 45 hari');
    await expect(page.getByText('Lamaran aktif', { exact: true }).first()).toBeVisible();
  });

  test('statistik menghitung funnel dari riwayat', async ({ page }) => {
    await loginDemo(page);
    await page.getByRole('link', { name: 'Statistik', exact: true }).click();
    const funnel = page.getByRole('region', { name: 'Sampai tahap mana lamaranmu' });
    await expect(funnel).toContainText('Dilamar16');
    await expect(funnel).toContainText('Sampai interview4');
    await expect(funnel).toContainText('Sampai tawaran1');
  });

  test('pencocokan CV dengan lowongan dari lamaran', async ({ page }) => {
    await loginDemo(page);
    await page.getByRole('link', { name: 'Lamaran', exact: true }).click();
    await page
      .getByRole('region', { name: 'Daftar lamaran' })
      .getByRole('link', { name: 'Koperasi Digital Maju' })
      .click();
    await page.getByRole('link', { name: 'Cocokkan dengan CV' }).click();
    // Lamaran yang dibuka tadi sudah terpilih di form.
    await expect(page.getByRole('button', { name: /Lamaran \(opsional\)$/ })).toContainText('Koperasi Digital Maju');
    await page.getByRole('button', { name: 'Hitung kecocokan' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Hasil pencocokan' })).toBeVisible();
    await expect(page.getByText(/^\d+\/100$/)).toBeVisible();
    const missing = page.getByRole('region', { name: /^Belum terlihat di CV/ });
    await expect(missing).toContainText('GraphQL');
    await expect(missing).toContainText('Docker');
    await expect(page.getByText('Tersedia di paket Pro')).toBeVisible();
  });
});

test.describe('alur lamaran lengkap', () => {
  test('tambah dengan validasi, ubah status, unduh pengingat, lalu hapus', async ({ page }) => {
    await registerFresh(page);
    await page.getByRole('link', { name: 'Tambah lamaran' }).click();

    await page.getByRole('button', { name: 'Simpan lamaran' }).click();
    await expect(page.locator('main').getByRole('alert')).toContainText('Nama perusahaan wajib diisi');
    await expect(page.getByRole('textbox', { name: 'Perusahaan' })).toHaveAttribute('aria-invalid', 'true');

    await page.getByRole('textbox', { name: 'Perusahaan' }).fill('PT Uji Coba');
    await page.getByRole('textbox', { name: 'Posisi' }).fill('Frontend Engineer');
    await pickOption(page, 'Sumber lowongan', 'LinkedIn');
    await typeDate(page, 'Tanggal melamar', '20/11/2026');
    await typeDate(page, 'Tanggal follow-up', '04/12/2026');
    await page.getByRole('button', { name: 'Simpan lamaran' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'PT Uji Coba' })).toBeVisible();
    await pickOption(page, 'Ubah status', 'Interview');
    await page.getByRole('button', { name: 'Simpan status' }).click();
    const history = page.getByRole('region', { name: 'Riwayat' });
    await expect(history).toContainText('Interview');
    await expect(history).toContainText('Dicatat sebagai Dilamar');

    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Unduh ke kalender (.ics)' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('follow-up-pt-uji-coba.ics');
    const ics = await (await file.createReadStream()).toArray();
    expect(Buffer.concat(ics).toString()).toContain('DTSTART;VALUE=DATE:20261204');

    await page.getByRole('button', { name: 'Hapus lamaran' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Hapus lamaran ini?' });
    await dialog.getByRole('button', { name: 'Ya, hapus permanen' }).click();
    await expect(page.locator('main').getByRole('status')).toContainText('Lamaran sudah dihapus');
    await expect(page.getByText('Belum ada lamaran yang dicatat.')).toBeVisible();
  });

  test('pencarian dan filter status di daftar lamaran', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/lamaran');
    await pickOption(page, 'Status', 'Ditolak');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.getByText('5 lamaran sesuai filter.')).toBeVisible();
    await page.getByLabel('Cari perusahaan atau posisi').fill('kopi');
    await page.getByRole('button', { name: 'Terapkan' }).click();
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText('Kopi Kilat');
  });
});

test('upgrade ke Pro lewat simulasi pembayaran dan webhook', async ({ page }) => {
  await registerFresh(page);
  await page.getByRole('link', { name: 'Paket', exact: true }).click();
  await page.getByRole('button', { name: 'Upgrade ke Pro' }).click();
  await expect(page.getByText('Ini halaman simulasi')).toBeVisible();
  await page.getByRole('button', { name: 'Bayar (simulasi berhasil)' }).click();

  await expect(page.locator('main').getByRole('status')).toContainText('Pembayaran berhasil, paket Pro aktif');
  await expect(page.getByRole('heading', { name: 'Kamu memakai paket Pro' })).toBeVisible();
  // getByRole mengabaikan layout halaman sebelumnya yang disimpan tersembunyi oleh <Activity>.
  await expect(page.getByRole('banner')).toContainText('Pro');
});

test('tidak ada scroll horizontal dan lolos axe di semua halaman', async ({ page }) => {
  await loginDemo(page);
  await page.goto('/lamaran');
  const firstApp = await page.locator('tbody a').first().getAttribute('href');

  const paths = [
    '/dasbor',
    '/lamaran',
    firstApp!,
    `${firstApp}/ubah`,
    '/lamaran/baru',
    '/cv',
    '/cocokkan',
    '/statistik',
    '/paket',
  ];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, `lebar halaman ${path}`).toBeLessThanOrEqual(page.viewportSize()!.width);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map((v) => `${path} ${v.id}: ${v.help}`)).toEqual([]);
  }

  await page.getByRole('button', { name: 'Keluar' }).click();
  for (const path of ['/', '/masuk', '/daftar']) {
    await page.goto(path);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map((v) => `${path} ${v.id}: ${v.help}`)).toEqual([]);
  }
});

test('tema gelap: bisa dipilih, bertahan setelah reload, dan tetap lolos axe', async ({ page }) => {
  await loginDemo(page);
  await page.getByRole('button', { name: 'Pakai tema gelap' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  for (const path of ['/dasbor', '/lamaran', '/statistik', '/cocokkan', '/paket']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map((v) => `gelap ${path} ${v.id}: ${v.help}`)).toEqual([]);
  }
});

test('header tetap satu baris di layar laptop', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'Di HP menu ada di tab bar bawah');
  await loginDemo(page);
  // 1024 = batas lg (navigasi atas mulai tampil), 1280 = laptop umum. Dulu "Cocokkan CV" dan nama pengguna terlipat di 1280.
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/dasbor');
    const header = await page.locator('header').first().boundingBox();
    expect(header!.height, `tinggi header di ${width}px`).toBeLessThanOrEqual(72);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scroll, `lebar halaman di ${width}px`).toBeLessThanOrEqual(width);
  }
});
