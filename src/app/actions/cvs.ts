'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { cvSchema, fieldErrors, type FieldErrors } from '@/lib/validation';
import { createCv, deleteCv, extractPdfText } from '@/server/cvs';
import { requireUser } from '@/server/session';

export type CvFormState = { errors?: FieldErrors; values?: { title: string; content: string } } | undefined;

const MAX_PDF_BYTES = 5 * 1024 * 1024;

export async function saveCv(_prev: CvFormState, form: FormData): Promise<CvFormState> {
  const user = await requireUser();
  const title = String(form.get('title') ?? '');
  let content = String(form.get('content') ?? '');
  const file = form.get('pdf');

  // Kalau ada PDF dan kolom teks kosong, teks diambil dari PDF.
  if (file instanceof File && file.size > 0 && !content.trim()) {
    const values = { title, content };
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return { errors: { pdf: 'File harus berformat PDF.' }, values };
    }
    if (file.size > MAX_PDF_BYTES) return { errors: { pdf: 'Ukuran PDF maksimal 5 MB.' }, values };
    try {
      content = await extractPdfText(await file.arrayBuffer());
    } catch {
      return {
        errors: { pdf: 'PDF tidak bisa dibaca. Coba simpan ulang PDF-nya, atau tempel teks CV secara manual.' },
        values,
      };
    }
    if (content.length < 50) {
      return {
        errors: {
          pdf: 'Teks di PDF ini hampir kosong. Kemungkinan PDF hasil scan (gambar). Tempel teks CV secara manual.',
        },
        values,
      };
    }
  }

  const parsed = cvSchema.safeParse({ title, content });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: { title, content } };

  await createCv(getDb(), user.id, parsed.data);
  redirect('/cv?pesan=tersimpan');
}

export async function removeCv(id: string): Promise<void> {
  const user = await requireUser();
  await deleteCv(getDb(), user.id, id);
  refresh();
}
