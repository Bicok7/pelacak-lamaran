'use server';

import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { signWebhook, type PaymentWebhook } from '@/lib/billing';
import { createOrder, getOrder } from '@/server/billing';
import { requireUser } from '@/server/session';

export async function startCheckout(): Promise<void> {
  const user = await requireUser();
  const orderId = await createOrder(getDb(), user.id);
  redirect(`/paket/bayar/${orderId}`);
}

/**
 * Meniru payment gateway: membuat event, menandatanganinya, lalu mengirimnya lewat HTTP
 * ke endpoint webhook aplikasi ini sendiri. Jalurnya sama dengan webhook sungguhan.
 */
export async function simulatePayment(orderId: string, outcome: 'berhasil' | 'gagal'): Promise<void> {
  const user = await requireUser();
  const order = await getOrder(getDb(), user.id, orderId);
  if (!order) redirect('/paket');

  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) redirect('/paket?status=belum-dikonfigurasi');

  const event: PaymentWebhook = {
    eventId: `sim_${randomUUID()}`,
    type: outcome === 'berhasil' ? 'payment.succeeded' : 'payment.failed',
    orderId: order.id,
    amount: order.amount,
  };
  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  // APP_URL dari konfigurasi, bukan dari header Host, supaya request ini tidak bisa diarahkan ke server lain.
  const base = process.env.APP_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;

  let ok = false;
  try {
    const res = await fetch(new URL('/api/webhooks/pembayaran', base), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-webhook-timestamp': String(timestamp),
        'x-webhook-signature': signWebhook(body, timestamp, secret),
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    ok = res.ok;
  } catch {
    ok = false;
  }

  if (!ok) redirect('/paket?status=webhook-gagal');
  redirect(`/paket?status=${outcome}`);
}
