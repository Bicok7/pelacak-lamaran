import { expect, type Page } from '@playwright/test';

export async function loginDemo(page: Page) {
  await page.goto('/masuk');
  await page.getByRole('button', { name: 'Masuk dengan akun demo' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Halo, Rina/ })).toBeVisible();
}

/** Setiap test yang mengubah data memakai akun baru, supaya bisa berjalan paralel. */
export async function registerFresh(page: Page, name = 'Penguji') {
  const email = `uji-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@contoh.id`;
  await page.goto('/daftar');
  await page.getByLabel('Nama').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi').fill('kata-sandi-uji-panjang');
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Halo, ${name}` })).toBeVisible();
  return email;
}

/** Pilihan dibuka lewat tombolnya (React Aria Select), lalu opsinya diklik, seperti pengguna. */
export async function pickOption(page: Page, label: string, option: string) {
  // Nama tombol = nilai terpilih + label, jadi label selalu di akhir.
  const trigger = page.getByRole('button', { name: new RegExp(`${label}$`) });
  await trigger.click();
  await page.getByRole('listbox').getByRole('option', { name: option, exact: true }).click();
  await expect(trigger).toContainText(option);
}

/** Tanggal diketik ke bagian hari, bulan, tahun (format Indonesia hh/bb/tttt); kursor pindah sendiri. */
export async function typeDate(page: Page, label: string, ddmmyyyy: string) {
  // Label kolom opsional diakhiri "(opsional)", jadi cocokkan awalnya saja.
  const group = page.getByRole('group', { name: new RegExp(`^${label}`) });
  await group.getByRole('spinbutton').first().click();
  await page.keyboard.type(ddmmyyyy.replace(/\D/g, ''));
}
