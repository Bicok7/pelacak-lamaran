import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { getDb } from '@/db';
import { effectivePlan, type Plan } from '@/lib/billing';
import { createSession, deleteSession, validateSession, type PublicUser } from './auth';

const SESSION_COOKIE = 'sesi';

export type CurrentUser = PublicUser & { effectivePlan: Plan };

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires,
  };
}

/** Dipanggil dari Server Action setelah login atau daftar berhasil. */
export async function startSession(userId: string): Promise<void> {
  const { token, expiresAt } = await createSession(getDb(), userId);
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(getDb(), token);
  store.delete(SESSION_COOKIE);
}

/**
 * Pengguna yang sedang login, atau null. Dibungkus `cache` React supaya beberapa komponen
 * di satu request hanya membaca database sekali.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Semua halaman yang login juga memakai "hari ini" (sesi kedaluwarsa, pengingat, kuota bulanan).
  // connection() menandai bahwa sisa render ini hanya berjalan saat ada request sungguhan.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await validateSession(getDb(), token);
  if (!session) return null;
  return { ...session.user, effectivePlan: effectivePlan(session.user) };
});

/** Untuk halaman dan aksi yang wajib login. Pemeriksaan ini yang mengamankan data, bukan proxy. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/masuk');
  return user;
}
