'use server';

import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { LIMITS } from '@/lib/billing';
import type { FieldErrors } from '@/lib/validation';
import { getApplication } from '@/server/applications';
import { getCv } from '@/server/cvs';
import { getMatch, runMatch, saveSuggestions } from '@/server/matching';
import { suggestImprovements } from '@/server/ollama';
import { requireUser } from '@/server/session';

export type MatchFormState = { errors?: FieldErrors; values?: Record<string, string> } | undefined;

export async function startMatch(_prev: MatchFormState, form: FormData): Promise<MatchFormState> {
  const user = await requireUser();
  const db = getDb();
  const values = {
    cvId: String(form.get('cvId') ?? ''),
    applicationId: String(form.get('applicationId') ?? ''),
    jobDescription: String(form.get('jobDescription') ?? ''),
  };

  const cv = await getCv(db, user.id, values.cvId);
  if (!cv) return { errors: { cvId: 'Pilih CV yang akan dicocokkan.' }, values };

  // Teks yang ditempel lebih diutamakan daripada deskripsi di lamaran,
  // supaya pengguna bisa mencoba versi lowongan yang berbeda.
  let jobDescription = values.jobDescription.trim();
  let applicationId: string | null = null;
  if (values.applicationId) {
    const app = await getApplication(db, user.id, values.applicationId);
    if (!app) return { errors: { applicationId: 'Lamaran tidak ditemukan.' }, values };
    applicationId = app.id;
    if (!jobDescription) jobDescription = app.jobDescription ?? '';
  }
  if (!jobDescription) {
    return {
      errors: { jobDescription: 'Tempel deskripsi lowongan, atau pilih lamaran yang sudah punya deskripsi lowongan.' },
      values,
    };
  }
  if (jobDescription.length > 20_000)
    return { errors: { jobDescription: 'Deskripsi lowongan maksimal 20.000 karakter.' }, values };

  const result = await runMatch(db, user.id, user.effectivePlan, {
    cvId: cv.id,
    cvText: cv.content,
    jobDescription,
    applicationId,
  });
  if (!result.ok) {
    const message =
      result.error === 'kuota-habis'
        ? `Kuota pencocokan bulan ini sudah habis (${result.used} dari ${LIMITS[user.effectivePlan].matchesPerMonth}). Kuota kembali penuh tanggal 1, atau upgrade ke Pro.`
        : result.reason;
    return { errors: { [result.error === 'kuota-habis' ? '_form' : 'jobDescription']: message }, values };
  }
  redirect(`/cocokkan/${result.id}`);
}

export type SuggestState = { saran?: string[]; error?: string; ms?: number } | undefined;

export async function requestSuggestions(matchId: string): Promise<SuggestState> {
  const user = await requireUser();
  if (!LIMITS[user.effectivePlan].aiSuggestions) return { error: 'Saran AI hanya tersedia di paket Pro.' };

  const db = getDb();
  const match = await getMatch(db, user.id, matchId);
  if (!match) return { error: 'Hasil pencocokan tidak ditemukan.' };
  const cv = match.cvId ? await getCv(db, user.id, match.cvId) : null;
  if (!cv) return { error: 'CV untuk hasil ini sudah dihapus.' };

  const result = await suggestImprovements(cv.content, match.jobDescription, match.detail.missing);
  if (!result.ok) return { error: result.error };
  await saveSuggestions(db, user.id, match.id, result.suggestions.saran);
  return { saran: result.suggestions.saran, ms: result.ms };
}
