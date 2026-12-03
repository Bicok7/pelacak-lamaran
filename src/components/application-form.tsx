'use client';

import { useActionState } from 'react';
import { saveApplication, type ApplicationFormState } from '@/app/actions/applications';
import { SOURCES, STATUSES } from '@/lib/status';
import { DateField, FormErrorSummary, SelectField, TextAreaField, TextField } from './fields';
import { Button, ButtonLink } from './ui';

export type ApplicationDefaults = {
  company: string;
  position: string;
  location: string;
  source: string;
  url: string;
  status: string;
  appliedOn: string;
  followUpOn: string;
  jobDescription: string;
  notes: string;
};

export function ApplicationForm({
  id,
  defaults,
  cancelHref,
}: {
  id: string | null;
  defaults: ApplicationDefaults;
  cancelHref: string;
}) {
  const [state, action, pending] = useActionState<ApplicationFormState, FormData>(
    saveApplication.bind(null, id),
    undefined,
  );
  const errors = state?.errors ?? {};
  // Setelah gagal validasi, tampilkan lagi apa yang tadi diketik, bukan nilai awal.
  const v = (key: keyof ApplicationDefaults) => state?.values?.[key] ?? defaults[key];

  return (
    <form action={action} noValidate className="grid gap-6">
      <FormErrorSummary errors={errors} />

      <fieldset>
        <legend className="mb-4 text-lg font-semibold">Lowongan</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="company" label="Perusahaan" required defaultValue={v('company')} error={errors.company} />
          <TextField name="position" label="Posisi" required defaultValue={v('position')} error={errors.position} />
          <TextField
            name="location"
            label="Lokasi"
            optional
            defaultValue={v('location')}
            error={errors.location}
            hint="Contoh: Jakarta, Remote"
          />
          <SelectField
            name="source"
            label="Sumber lowongan"
            defaultValue={v('source')}
            error={errors.source}
            options={[{ value: '', label: 'Pilih sumber' }, ...SOURCES.map((s) => ({ value: s, label: s }))]}
          />
          <div className="sm:col-span-2">
            <TextField
              name="url"
              label="Tautan lowongan"
              type="url"
              optional
              defaultValue={v('url')}
              error={errors.url}
              placeholder="https://"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="border-line border-t pt-6">
        <legend className="float-left mb-4 w-full text-lg font-semibold">Status dan jadwal</legend>
        <div className="clear-both grid gap-5 sm:grid-cols-3">
          <SelectField
            name="status"
            label="Status"
            defaultValue={v('status')}
            error={errors.status}
            options={STATUSES}
          />
          <DateField
            name="appliedOn"
            label="Tanggal melamar"
            isRequired
            defaultValue={v('appliedOn')}
            error={errors.appliedOn}
          />
          <DateField
            name="followUpOn"
            label="Tanggal follow-up"
            optional
            defaultValue={v('followUpOn')}
            error={errors.followUpOn}
            hint="Lamaran akan muncul di dasbor pada tanggal ini."
          />
        </div>
      </fieldset>

      <fieldset className="border-line border-t pt-6">
        <legend className="float-left mb-4 w-full text-lg font-semibold">Detail</legend>
        <div className="clear-both grid gap-5">
          <TextAreaField
            name="jobDescription"
            label="Deskripsi lowongan"
            optional
            rows={8}
            defaultValue={v('jobDescription')}
            error={errors.jobDescription}
            hint="Tempel teks lowongan, terutama bagian kualifikasi. Dipakai untuk mencocokkan CV."
          />
          <TextAreaField
            name="notes"
            label="Catatan pribadi"
            optional
            rows={4}
            defaultValue={v('notes')}
            error={errors.notes}
          />
        </div>
      </fieldset>

      <div className="border-line flex flex-wrap gap-3 border-t pt-6">
        <Button type="submit" disabled={pending}>
          {pending ? 'Menyimpan…' : 'Simpan lamaran'}
        </Button>
        <ButtonLink href={cancelHref} variant="secondary">
          Batal
        </ButtonLink>
      </div>
    </form>
  );
}
