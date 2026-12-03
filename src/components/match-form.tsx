'use client';

import { useActionState } from 'react';
import { startMatch, type MatchFormState } from '@/app/actions/matching';
import { FormErrorSummary, SelectField, TextAreaField } from './fields';
import { Button } from './ui';

type Option = { value: string; label: string };

export function MatchForm({
  cvs,
  applications,
  defaults,
}: {
  cvs: Option[];
  applications: Option[];
  defaults: { cvId?: string; applicationId?: string };
}) {
  const [state, action, pending] = useActionState<MatchFormState, FormData>(startMatch, undefined);
  const errors = state?.errors ?? {};
  const v = state?.values;

  return (
    <form action={action} noValidate className="grid gap-5">
      <FormErrorSummary errors={errors} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="cvId"
          label="CV"
          defaultValue={v?.cvId ?? defaults.cvId ?? cvs[0]?.value}
          error={errors.cvId}
          options={cvs}
        />
        <SelectField
          name="applicationId"
          label="Lamaran"
          optional
          defaultValue={v?.applicationId ?? defaults.applicationId ?? ''}
          error={errors.applicationId}
          hint="Hanya lamaran yang sudah punya deskripsi lowongan."
          options={[{ value: '', label: 'Tidak dari lamaran' }, ...applications]}
        />
      </div>
      <TextAreaField
        name="jobDescription"
        label="Deskripsi lowongan"
        optional
        rows={10}
        defaultValue={v?.jobDescription}
        error={errors.jobDescription}
        hint="Kosongkan kalau memilih lamaran di atas. Kalau diisi, teks ini yang dipakai."
      />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Menghitung…' : 'Hitung kecocokan'}
        </Button>
      </div>
    </form>
  );
}
