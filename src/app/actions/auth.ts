'use server';

import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { todayJakarta } from '@/lib/dates';
import { credentialsSchema, fieldErrors, formToObject, registerSchema, type FieldErrors } from '@/lib/validation';
import { authenticate, registerUser } from '@/server/auth';
import { ensureDemoUser } from '@/server/demo';
import { endSession, startSession } from '@/server/session';

export type AuthState = { errors?: FieldErrors; values?: { email?: string; name?: string } } | undefined;

/** Hanya path internal yang boleh jadi tujuan, supaya ?lanjut= tidak bisa dipakai untuk mengarahkan ke situs lain. */
function safeNext(value: FormDataEntryValue | null): string {
  const path = typeof value === 'string' ? value : '';
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\') ? path : '/dasbor';
}

export async function login(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = credentialsSchema.safeParse(formToObject(form));
  const email = String(form.get('email') ?? '');
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: { email } };

  const result = await authenticate(getDb(), parsed.data.email, parsed.data.password);
  if (!result.ok) {
    const message =
      result.error === 'terkunci'
        ? `Terlalu banyak percobaan gagal. Coba lagi dalam ${result.retryAfterMinutes} menit.`
        : 'Email atau kata sandi salah.';
    return { errors: { _form: message }, values: { email } };
  }

  await startSession(result.user.id);
  redirect(safeNext(form.get('lanjut')));
}

export async function register(_prev: AuthState, form: FormData): Promise<AuthState> {
  const values = { email: String(form.get('email') ?? ''), name: String(form.get('name') ?? '') };
  const parsed = registerSchema.safeParse(formToObject(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const result = await registerUser(getDb(), parsed.data);
  if (!result.ok) return { errors: { email: 'Email ini sudah terdaftar. Silakan masuk.' }, values };

  await startSession(result.user.id);
  redirect('/dasbor');
}

export async function loginDemo(): Promise<void> {
  const user = await ensureDemoUser(getDb(), todayJakarta());
  await startSession(user.id);
  redirect('/dasbor');
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/');
}
