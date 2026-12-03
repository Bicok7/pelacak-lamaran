import { getDb } from '@/db';
import { handlePaymentWebhook } from '@/server/billing';

/**
 * Endpoint yang dipanggil penyedia pembayaran. Di proyek ini pemanggilnya adalah simulator
 * di /paket/bayar/[id], tapi bentuk dan pemeriksaannya sama seperti webhook gateway sungguhan.
 */
export async function POST(request: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return Response.json({ message: 'Webhook belum dikonfigurasi' }, { status: 503 });

  // Tanda tangan dihitung dari byte body asli, jadi body dibaca sebagai teks, bukan JSON.
  const body = await request.text();
  const outcome = await handlePaymentWebhook(
    getDb(),
    body,
    { timestamp: request.headers.get('x-webhook-timestamp'), signature: request.headers.get('x-webhook-signature') },
    secret,
  );
  return Response.json({ message: outcome.message }, { status: outcome.status });
}
