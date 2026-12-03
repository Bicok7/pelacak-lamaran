import { expect, test } from '@playwright/test';
import { loginDemo } from './helpers';

// Bukan test perilaku: menghasilkan gambar di docs/screenshots untuk README.
// Jalankan: SCREENSHOTS=1 npx playwright test screenshots
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 untuk memperbarui gambar README');
test.describe.configure({ mode: 'serial' });

for (const theme of ['terang', 'gelap'] as const) {
  test(`semua halaman utama (${theme})`, async ({ page }, info) => {
    const p = info.project.name;
    const suffix = theme === 'gelap' ? '-gelap' : '';

    async function shot(name: string) {
      await page.waitForLoadState('networkidle');
      // Header menempel (sticky); tanpa ini dia ikut tergambar di tengah screenshot halaman penuh.
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `docs/screenshots/${name}-${p}${suffix}.png`,
        // Di HP tab bar menempel di bawah layar; satu layar menunjukkan apa yang benar-benar dilihat pengguna.
        fullPage: p !== 'mobile',
      });
    }

    await page.emulateMedia({ colorScheme: theme === 'gelap' ? 'dark' : 'light' });
    await page.goto('/');
    await shot('beranda');

    await loginDemo(page);
    await shot('dasbor');

    await page.goto('/lamaran');
    await expect(page.getByRole('region', { name: 'Daftar lamaran' })).toBeVisible();
    await shot('lamaran');

    await page
      .getByRole('region', { name: 'Daftar lamaran' })
      .getByRole('link', { name: 'Koperasi Digital Maju' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Koperasi Digital Maju' })).toBeVisible();
    await shot('detail-lamaran');

    await page.getByRole('link', { name: 'Cocokkan dengan CV' }).click();
    await page.getByRole('button', { name: 'Hitung kecocokan' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Hasil pencocokan' })).toBeVisible();
    await shot('hasil-cocok');

    await page.goto('/statistik');
    await expect(page.getByRole('region', { name: 'Sampai tahap mana lamaranmu' })).toBeVisible();
    await shot('statistik');

    await page.goto('/lamaran/baru');
    await page.getByRole('button', { name: 'Simpan lamaran' }).click();
    await expect(page.locator('main').getByRole('alert')).toBeVisible();
    await shot('form-validasi');
  });
}
