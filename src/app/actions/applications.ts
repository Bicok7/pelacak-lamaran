'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { statusEnum, type ApplicationStatus } from '@/db/schema';
import { LIMITS } from '@/lib/billing';
import { todayJakarta } from '@/lib/dates';
import { applicationSchema, fieldErrors, formToObject, type FieldErrors } from '@/lib/validation';
import { createApplication, deleteApplication, snoozeFollowUp, updateApplication } from '@/server/applications';
import { requireUser } from '@/server/session';

export type ApplicationFormState = { errors?: FieldErrors; values?: Record<string, string> } | undefined;

function limitMessage() {
  return `Paket Gratis dibatasi ${LIMITS.gratis.activeApplications} lamaran aktif. Tandai lamaran yang sudah selesai sebagai Ditolak atau Mundur, atau upgrade ke Pro.`;
}

/** Dipakai untuk tambah dan ubah. `id` diikat dengan .bind() dari halaman, bukan dibaca dari form. */
export async function saveApplication(
  id: string | null,
  _prev: ApplicationFormState,
  form: FormData,
): Promise<ApplicationFormState> {
  const user = await requireUser();
  const values = formToObject(form);
  const parsed = applicationSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const db = getDb();
  const result = id
    ? await updateApplication(db, user.id, user.effectivePlan, id, parsed.data, todayJakarta())
    : await createApplication(db, user.id, user.effectivePlan, parsed.data);

  if (!result.ok) {
    if (result.error === 'tidak-ditemukan') redirect('/lamaran');
    return { errors: { _form: limitMessage() }, values };
  }
  redirect(`/lamaran/${result.id}`);
}

export type QuickActionState = { error?: string } | undefined;

export async function changeStatus(id: string, _prev: QuickActionState, form: FormData): Promise<QuickActionState> {
  const user = await requireUser();
  const status = String(form.get('status')) as ApplicationStatus;
  if (!statusEnum.enumValues.includes(status)) return { error: 'Status tidak dikenal.' };

  const result = await updateApplication(getDb(), user.id, user.effectivePlan, id, { status }, todayJakarta());
  if (!result.ok) {
    if (result.error === 'tidak-ditemukan') redirect('/lamaran');
    return { error: limitMessage() };
  }
  refresh();
  return undefined;
}

export async function removeApplication(id: string): Promise<void> {
  const user = await requireUser();
  await deleteApplication(getDb(), user.id, id);
  redirect('/lamaran?pesan=dihapus');
}

export async function markFollowedUp(id: string): Promise<void> {
  const user = await requireUser();
  await snoozeFollowUp(getDb(), user.id, id, todayJakarta());
  refresh();
}
