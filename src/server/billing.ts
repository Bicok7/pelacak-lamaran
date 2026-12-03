import 'server-only';
import { and, eq } from 'drizzle-orm';
import type { Db } from '@/db';
import { orders, paymentEvents, users } from '@/db/schema';
import { PRO_DAYS, PRO_PRICE, parseWebhook, verifyWebhookSignature } from '@/lib/billing';
import { isValidId } from './applications';

export async function createOrder(db: Db, userId: string): Promise<string> {
  const [row] = await db.insert(orders).values({ userId, amount: PRO_PRICE }).returning({ id: orders.id });
  return row!.id;
}

export async function getOrder(db: Db, userId: string, id: string) {
  if (!isValidId(id)) return null;
  return (await db.query.orders.findFirst({ where: and(eq(orders.id, id), eq(orders.userId, userId)) })) ?? null;
}

export type WebhookOutcome = { status: number; message: string };

/**
 * Memproses webhook dari penyedia pembayaran (di sini: simulator lokal).
 *
 * Penyedia pembayaran bisa mengirim event yang sama lebih dari sekali, dan bisa terlambat.
 * Karena itu: tanda tangan dicek dulu, event dicatat dengan event ID sebagai primary key
 * (insert kedua gagal = sudah pernah diproses), dan semuanya dalam satu transaksi
 * supaya pesanan tidak bisa "dibayar" dua kali walaupun dua webhook datang bersamaan.
 */
export async function handlePaymentWebhook(
  db: Db,
  body: string,
  headers: { timestamp: string | null; signature: string | null },
  secret: string,
  now = new Date(),
): Promise<WebhookOutcome> {
  const sig = verifyWebhookSignature(
    body,
    headers.timestamp,
    headers.signature,
    secret,
    Math.floor(now.getTime() / 1000),
  );
  if (!sig.ok) return { status: 401, message: sig.reason };

  const event = parseWebhook(body);
  if (!event || !isValidId(event.orderId)) return { status: 400, message: 'Payload tidak valid' };

  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, event.orderId)).for('update');
    if (!order) return { status: 404, message: 'Pesanan tidak ditemukan' };

    const inserted = await tx
      .insert(paymentEvents)
      .values({ eventId: event.eventId, orderId: order.id, type: event.type, payload: event })
      .onConflictDoNothing()
      .returning({ eventId: paymentEvents.eventId });
    if (inserted.length === 0) return { status: 200, message: 'Event sudah pernah diproses' };

    if (order.status !== 'menunggu') return { status: 200, message: `Pesanan sudah ${order.status}` };

    if (event.type === 'payment.failed') {
      await tx.update(orders).set({ status: 'gagal' }).where(eq(orders.id, order.id));
      return { status: 200, message: 'Pembayaran gagal dicatat' };
    }

    if (event.amount !== order.amount) {
      // Jangan aktifkan paket kalau nominal tidak cocok. Event tetap tercatat untuk ditelusuri.
      return { status: 400, message: `Nominal ${event.amount} tidak sama dengan tagihan ${order.amount}` };
    }

    await tx.update(orders).set({ status: 'dibayar', paidAt: now }).where(eq(orders.id, order.id));

    // Perpanjang dari tanggal berakhir yang lama kalau masih aktif, bukan dari hari ini,
    // supaya membayar lebih awal tidak menghanguskan sisa hari.
    const [user] = await tx
      .select({ proUntil: users.proUntil })
      .from(users)
      .where(eq(users.id, order.userId))
      .for('update');
    const base = user?.proUntil && user.proUntil > now ? user.proUntil : now;
    await tx
      .update(users)
      .set({ plan: 'pro', proUntil: new Date(base.getTime() + PRO_DAYS * 86_400_000) })
      .where(eq(users.id, order.userId));

    return { status: 200, message: 'Paket Pro aktif' };
  });
}
