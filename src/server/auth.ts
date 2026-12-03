import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { Db } from '@/db';
import { loginFailures, sessions, users, type User } from '@/db/schema';

const SESSION_DAYS = 30;
const RENEW_WHEN_DAYS_LEFT = 15;
export const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

// Hash dari kata sandi acak. Dipakai saat email tidak terdaftar supaya waktu respons
// tetap sama, sehingga penyerang tidak bisa menebak email mana yang terdaftar dari kecepatannya.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hash(randomBytes(16).toString('hex')));

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

function sessionId(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'plan' | 'proUntil'>;

function toPublic(u: User): PublicUser {
  return { id: u.id, email: u.email, name: u.name, plan: u.plan, proUntil: u.proUntil };
}

export async function registerUser(
  db: Db,
  input: { name: string; email: string; password: string },
): Promise<{ ok: true; user: PublicUser } | { ok: false; error: 'email-terdaftar' }> {
  const passwordHash = await hashPassword(input.password);
  const [row] = await db
    .insert(users)
    .values({ name: input.name, email: input.email, passwordHash })
    .onConflictDoNothing()
    .returning();
  return row ? { ok: true, user: toPublic(row) } : { ok: false, error: 'email-terdaftar' };
}

export type LoginResult =
  | { ok: true; user: PublicUser }
  | { ok: false; error: 'salah' }
  | { ok: false; error: 'terkunci'; retryAfterMinutes: number };

/**
 * Login dibatasi per email: 5 kali gagal dalam 15 menit mengunci email itu sampai jendela 15 menitnya lewat.
 * Batas per email (bukan per IP) dipilih karena aplikasi ini di belakang proxy yang IP-nya bisa sama untuk banyak orang.
 */
export async function authenticate(db: Db, email: string, password: string, now = new Date()): Promise<LoginResult> {
  const windowStart = new Date(now.getTime() - LOCK_MINUTES * 60_000);
  const [failures] = await db
    .select({ count: sql<number>`count(*)::int`, oldest: sql<Date | null>`min(${loginFailures.createdAt})` })
    .from(loginFailures)
    .where(and(eq(loginFailures.email, email), gt(loginFailures.createdAt, windowStart)));

  if (failures && failures.count >= MAX_FAILURES) {
    const unlockAt = new Date(new Date(failures.oldest!).getTime() + LOCK_MINUTES * 60_000);
    return {
      ok: false,
      error: 'terkunci',
      retryAfterMinutes: Math.max(1, Math.ceil((unlockAt.getTime() - now.getTime()) / 60_000)),
    };
  }

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  const valid = await verify(user?.passwordHash ?? (await getDummyHash()), password);

  if (!user || !valid) {
    await db.insert(loginFailures).values({ email, createdAt: now });
    return { ok: false, error: 'salah' };
  }

  await db.delete(loginFailures).where(eq(loginFailures.email, email));
  return { ok: true, user: toPublic(user) };
}

export async function createSession(db: Db, userId: string, now = new Date()) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000);
  await db.insert(sessions).values({ id: sessionId(token), userId, expiresAt });
  return { token, expiresAt };
}

/**
 * Mengembalikan pengguna pemilik token, atau null. Sesi yang tinggal kurang dari 15 hari
 * diperpanjang otomatis, jadi pengguna aktif tidak pernah tiba-tiba keluar.
 */
export async function validateSession(
  db: Db,
  token: string,
  now = new Date(),
): Promise<{ user: PublicUser; expiresAt: Date; renewed: boolean } | null> {
  const id = sessionId(token);
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.id, id));
  if (!row) return null;

  if (row.session.expiresAt <= now) {
    await db.delete(sessions).where(eq(sessions.id, id));
    return null;
  }

  let expiresAt = row.session.expiresAt;
  let renewed = false;
  if (expiresAt.getTime() - now.getTime() < RENEW_WHEN_DAYS_LEFT * 86_400_000) {
    expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
    renewed = true;
  }
  return { user: toPublic(row.user), expiresAt, renewed };
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sessionId(token)));
}
