'use client';

import { useActionState } from 'react';
import { saveCv, type CvFormState } from '@/app/actions/cvs';
import { FormErrorSummary, TextAreaField, TextField } from './fields';
import { Button } from './ui';

export function CvForm() {
  const [state, action, pending] = useActionState<CvFormState, FormData>(saveCv, undefined);
  const errors = state?.errors ?? {};

  return (
    <form action={action} noValidate className="grid gap-5">
      <FormErrorSummary errors={errors} />
      <TextField
        name="title"
        label="Judul"
        required
        defaultValue={state?.values?.title}
        error={errors.title}
        hint="Contoh: CV Frontend 2026"
      />
      <TextAreaField
        name="content"
        label="Isi CV"
        rows={10}
        defaultValue={state?.values?.content}
        error={errors.content}
        hint="Tempel teks CV di sini, atau kosongkan dan unggah PDF di bawah."
      />
      <TextField
        name="pdf"
        label="Atau unggah PDF"
        type="file"
        accept="application/pdf,.pdf"
        optional
        error={errors.pdf}
        hint="Maksimal 5 MB. Teksnya diambil di server lalu file PDF-nya tidak disimpan."
        className="file:border-field file:bg-surface file:text-ink file:rounded-control py-2 file:mr-4 file:min-h-11 file:border file:border-solid file:px-4 file:font-semibold"
      />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Menyimpan…' : 'Simpan CV'}
        </Button>
      </div>
    </form>
  );
}
