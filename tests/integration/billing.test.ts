import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { orders, users } from '@/db/schema';
import { PRO_PRICE, signWebhook } from '@/lib/billing';
import { handlePaymentWebhook, createOrder } from '@/server/billing';
import { matchesThisMonth, runMatch } from '@/server/matching';
import { makeUser } from './helpers';
import { db } from './setup';

const SECRET = 'rahasia-test';
const NOW = new Date('2026-11-29T05:00:00Z');

function send(payload: object, opts: { secret?: string; at?: Date } = {}) {
  const body = JSON.stringify(payload);
  const ts = Math.floor((opts.at ?? NOW).getTime() / 1000);
  return handlePaymentWebhook(
    db,
    body,
    { timestamp: String(ts), signature: signWebhook(body, ts, opts.secret ?? SECRET) },
    SECRET,
    NOW,
  );
}

async function proUntil(userId: string) {
  return (await db.query.users.findFirst({ where: eq(users.id, userId) }))!.proUntil;
}

describe('webhook pembayaran', () => {
  it('pembayaran sukses mengaktifkan Pro selama 30 hari', async () => {
    const budi = await makeUser();
    const orderId = await createOrder(db, budi.id);
    const r = await send({ eventId: 'ev_1', type: 'payment.succeeded', orderId, amount: PRO_PRICE });
    expect(r).toEqual({ status: 200, message: 'Paket Pro aktif' });
    expect((await proUntil(budi.id))!.toISOString()).toBe('2026-12-29T05:00:00.000Z');
  });

  it('event yang sama dikirim dua kali hanya diproses sekali', async () => {
    const budi = await makeUser();
    const orderId = await createOrder(db, budi.id);
    const event = { eventId: 'ev_dup', type: 'payment.succeeded', orderId, amount: PRO_PRICE };
    await send(event);
    const second = await send(event);
    expect(second).toEqual({ status: 200, message: 'Event sudah pernah diproses' });
    expect((await proUntil(budi.id))!.toISOString()).toBe('2026-12-29T05:00:00.000Z');
  });

  it('dua webhook berbeda untuk pesanan yang sama tidak memperpanjang dua kali, walaupun datang bersamaan', async () => {
    const budi = await makeUser();
    const orderId = await createOrder(db, budi.id);
    const results = await Promise.all([
      send({ eventId: 'ev_a', type: 'payment.succeeded', orderId, amount: PRO_PRICE }),
      send({ eventId: 'ev_b', type: 'payment.succeeded', orderId, amount: PRO_PRICE }),
    ]);
    expect(results.map((r) => r.message).sort()).toEqual(['Paket Pro aktif', 'Pesanan sudah dibayar']);
    expect((await proUntil(budi.id))!.toISOString()).toBe('2026-12-29T05:00:00.000Z');
  });

  it('membayar saat Pro masih aktif menambah dari tanggal berakhir yang lama', async () => {
    const budi = await makeUser();
    await db
      .update(users)
      .set({ plan: 'pro', proUntil: new Date('2026-12-10T00:00:00Z') })
      .where(eq(users.id, budi.id));
    const orderId = await createOrder(db, budi.id);
    await send({ eventId: 'ev_x', type: 'payment.succeeded', orderId, amount: PRO_PRICE });
    expect((await proUntil(budi.id))!.toISOString()).toBe('2027-01-09T00:00:00.000Z');
  });

  it('menolak tanda tangan yang salah tanpa mengubah apa pun', async () => {
    const budi = await makeUser();
    const orderId = await createOrder(db, budi.id);
    const r = await send(
      { eventId: 'ev_2', type: 'payment.succeeded', orderId, amount: PRO_PRICE },
      { secret: 'tebakan' },
    );
    expect(r.status).toBe(401);
    expect(await proUntil(budi.id)).toBeNull();
  });

  it('nominal yang tidak sesuai tagihan tidak mengaktifkan Pro', async () => {
    const budi = await makeUser();
    const orderId = await createOrder(db, budi.id);
    const r = await send({ eventId: 'ev_3', type: 'payment.succeeded', orderId, amount: 1000 });
    expect(r.status).toBe(400);
    expect(await proUntil(budi.id)).toBeNull();
    expect((await db.query.orders.findFirst({ where: eq(orders.id, orderId) }))!.status).toBe('menunggu');
  });

  it('pembayaran gagal menandai pesanan gagal, dan event sukses yang datang terlambat diabaikan', async () => {
    const budi = await makeUser();
    const orderId = await createOrder(db, budi.id);
    await send({ eventId: 'ev_f', type: 'payment.failed', orderId, amount: PRO_PRICE });
    const late = await send({ eventId: 'ev_s', type: 'payment.succeeded', orderId, amount: PRO_PRICE });
    expect(late.message).toBe('Pesanan sudah gagal');
    expect(await proUntil(budi.id)).toBeNull();
  });
});

describe('kuota pencocokan CV', () => {
  const jd = 'Kualifikasi:\n- TypeScript\n- React\n- PostgreSQL';
  const input = { cvId: '', cvText: 'TypeScript dan React', jobDescription: jd, applicationId: null };

  it('paket gratis berhenti di 5 per bulan, dan bulan baru mulai dari nol', async () => {
    const budi = await makeUser();
    const { createCv } = await import('@/server/cvs');
    const cvId = await createCv(db, budi.id, { title: 'CV', content: 'x'.repeat(60) });
    const run = (at: Date) => runMatch(db, budi.id, 'gratis', { ...input, cvId }, at);

    for (let i = 0; i < 5; i++) expect((await run(NOW)).ok).toBe(true);
    expect(await run(NOW)).toMatchObject({ ok: false, error: 'kuota-habis', used: 5, limit: 5 });

    // 1 Des 2026 pukul 00.30 WIB sudah bulan baru, walaupun di UTC masih 30 Nov.
    expect((await run(new Date('2026-11-30T17:30:00Z'))).ok).toBe(true);
    expect(await matchesThisMonth(db, budi.id, new Date('2026-11-30T17:30:00Z'))).toBe(1);
  });

  it('request bersamaan tidak bisa melewati kuota', async () => {
    const budi = await makeUser();
    const { createCv } = await import('@/server/cvs');
    const cvId = await createCv(db, budi.id, { title: 'CV', content: 'x'.repeat(60) });
    const results = await Promise.all(
      Array.from({ length: 8 }, () => runMatch(db, budi.id, 'gratis', { ...input, cvId }, NOW)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(5);
    expect(await matchesThisMonth(db, budi.id, NOW)).toBe(5);
  });

  it('percobaan dengan deskripsi lowongan yang kurang tidak memotong kuota', async () => {
    const budi = await makeUser();
    const { createCv } = await import('@/server/cvs');
    const cvId = await createCv(db, budi.id, { title: 'CV', content: 'x'.repeat(60) });
    const r = await runMatch(db, budi.id, 'gratis', { ...input, cvId, jobDescription: 'Dicari staf jujur' }, NOW);
    expect(r).toMatchObject({ ok: false, error: 'kurang-data' });
    expect(await matchesThisMonth(db, budi.id, NOW)).toBe(0);
  });
});
