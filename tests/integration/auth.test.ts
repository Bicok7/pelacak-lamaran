import { describe, expect, it } from 'vitest';
import { authenticate, createSession, deleteSession, MAX_FAILURES, registerUser, validateSession } from '@/server/auth';
import { makeUser } from './helpers';
import { db } from './setup';

describe('pendaftaran', () => {
  it('menolak email yang sudah terdaftar, termasuk beda huruf besar-kecil di database', async () => {
    await makeUser('budi@contoh.id');
    const again = await registerUser(db, { name: 'Budi 2', email: 'budi@contoh.id', password: 'kata-sandi-panjang' });
    expect(again).toEqual({ ok: false, error: 'email-terdaftar' });
    // Melewati validasi form (yang sudah mengecilkan huruf): indeks lower(email) tetap menolak.
    const upper = await registerUser(db, { name: 'Budi 3', email: 'BUDI@Contoh.ID', password: 'kata-sandi-panjang' });
    expect(upper).toEqual({ ok: false, error: 'email-terdaftar' });
  });

  it('tidak menyimpan kata sandi asli', async () => {
    await makeUser();
    const row = await db.query.users.findFirst();
    expect(row!.passwordHash).not.toContain('kata-sandi-panjang');
    expect(row!.passwordHash.startsWith('$argon2id$')).toBe(true);
  });
});

describe('login', () => {
  it('berhasil dengan kata sandi benar dan gagal dengan yang salah', async () => {
    await makeUser();
    expect((await authenticate(db, 'budi@contoh.id', 'kata-sandi-panjang')).ok).toBe(true);
    expect(await authenticate(db, 'budi@contoh.id', 'salah')).toEqual({ ok: false, error: 'salah' });
  });

  it('email tidak terdaftar menghasilkan pesan yang sama dengan kata sandi salah', async () => {
    expect(await authenticate(db, 'tidak.ada@contoh.id', 'apa-saja')).toEqual({ ok: false, error: 'salah' });
  });

  it('mengunci email setelah 5 kali gagal, termasuk untuk kata sandi yang benar', async () => {
    await makeUser();
    const t0 = new Date('2026-11-29T03:00:00Z');
    for (let i = 0; i < MAX_FAILURES; i++) {
      await authenticate(db, 'budi@contoh.id', 'salah', new Date(t0.getTime() + i * 1000));
    }
    const locked = await authenticate(db, 'budi@contoh.id', 'kata-sandi-panjang', new Date(t0.getTime() + 60_000));
    expect(locked).toMatchObject({ ok: false, error: 'terkunci', retryAfterMinutes: 14 });

    const later = await authenticate(db, 'budi@contoh.id', 'kata-sandi-panjang', new Date(t0.getTime() + 16 * 60_000));
    expect(later.ok).toBe(true);
  });

  it('login berhasil menghapus hitungan gagal sebelumnya', async () => {
    await makeUser();
    for (let i = 0; i < MAX_FAILURES - 1; i++) await authenticate(db, 'budi@contoh.id', 'salah');
    await authenticate(db, 'budi@contoh.id', 'kata-sandi-panjang');
    for (let i = 0; i < MAX_FAILURES - 1; i++) await authenticate(db, 'budi@contoh.id', 'salah');
    expect((await authenticate(db, 'budi@contoh.id', 'kata-sandi-panjang')).ok).toBe(true);
  });
});

describe('sesi', () => {
  it('token disimpan sebagai hash, bukan aslinya', async () => {
    const user = await makeUser();
    const { token } = await createSession(db, user.id);
    const row = await db.query.sessions.findFirst();
    expect(row!.id).not.toBe(token);
    expect(row!.id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('sesi kedaluwarsa ditolak dan dihapus', async () => {
    const user = await makeUser();
    const t0 = new Date('2026-11-01T00:00:00Z');
    const { token } = await createSession(db, user.id, t0);
    expect(await validateSession(db, token, new Date('2026-12-02T00:00:00Z'))).toBeNull();
    expect(await db.query.sessions.findFirst()).toBeUndefined();
  });

  it('sesi yang tinggal kurang dari 15 hari diperpanjang', async () => {
    const user = await makeUser();
    const t0 = new Date('2026-11-01T00:00:00Z');
    const { token } = await createSession(db, user.id, t0);

    const early = await validateSession(db, token, new Date('2026-11-05T00:00:00Z'));
    expect(early?.renewed).toBe(false);

    const late = await validateSession(db, token, new Date('2026-11-20T00:00:00Z'));
    expect(late?.renewed).toBe(true);
    expect(late?.expiresAt.toISOString()).toBe('2026-12-20T00:00:00.000Z');
  });

  it('logout menghapus sesi', async () => {
    const user = await makeUser();
    const { token } = await createSession(db, user.id);
    await deleteSession(db, token);
    expect(await validateSession(db, token)).toBeNull();
  });
});
