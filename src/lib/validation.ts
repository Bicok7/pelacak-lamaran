import { z } from 'zod';
import { statusEnum } from '@/db/schema';
import { SOURCES } from './status';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Tanggal tidak valid');

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .transform((v) => (v === '' ? null : v));

export const credentialsSchema = z.object({
  // trim dan huruf kecil dulu, baru dicek formatnya. Di Zod 4, urutan ini menentukan hasil.
  email: z.string().trim().toLowerCase().max(200).pipe(z.email('Alamat email tidak valid')),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(200),
});

export const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100),
  password: z.string().min(10, 'Kata sandi minimal 10 karakter').max(200, 'Kata sandi terlalu panjang'),
});

export const applicationSchema = z
  .object({
    company: z.string().trim().min(1, 'Nama perusahaan wajib diisi').max(150),
    position: z.string().trim().min(1, 'Posisi wajib diisi').max(150),
    location: optionalText(100),
    source: z.enum(SOURCES, { error: 'Pilih sumber lowongan' }),
    url: optionalText(500).refine(
      (v) => v === null || /^https?:\/\/\S+$/i.test(v),
      'Tautan harus diawali http:// atau https://',
    ),
    status: z.enum(statusEnum.enumValues),
    appliedOn: isoDate,
    followUpOn: z.union([z.literal('').transform(() => null), isoDate]),
    jobDescription: optionalText(20_000),
    notes: optionalText(5_000),
  })
  .refine((v) => v.followUpOn === null || v.followUpOn >= v.appliedOn, {
    message: 'Tanggal follow-up tidak boleh sebelum tanggal melamar',
    path: ['followUpOn'],
  });

export type ApplicationInput = z.output<typeof applicationSchema>;

export const cvSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi').max(100),
  content: z.string().trim().min(50, 'Isi CV terlalu pendek (minimal 50 karakter)').max(30_000),
});

export type FieldErrors = Record<string, string>;

/** Pesan pertama per field, dalam bentuk yang gampang dipasang ke form. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form';
    out[key] ??= issue.message;
  }
  return out;
}

export function formToObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) if (typeof value === 'string') out[key] = value;
  return out;
}
