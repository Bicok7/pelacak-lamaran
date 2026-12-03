import { createHmac, timingSafeEqual } from 'node:crypto';

export const PRO_PRICE = 29_000;
export const PRO_DAYS = 30;

export const LIMITS = {
  gratis: { activeApplications: 25, matchesPerMonth: 5, aiSuggestions: false },
  pro: { activeApplications: Infinity, matchesPerMonth: Infinity, aiSuggestions: true },
} as const;

export type Plan = keyof typeof LIMITS;

/** Pro yang sudah lewat masa berlakunya diperlakukan sebagai gratis, tanpa perlu cron. */
export function effectivePlan(user: { plan: Plan; proUntil: Date | null }, now = new Date()): Plan {
  return user.plan === 'pro' && user.proUntil && user.proUntil > now ? 'pro' : 'gratis';
}

export type PaymentWebhook = {
  eventId: string;
  type: 'payment.succeeded' | 'payment.failed';
  orderId: string;
  amount: number;
};

/**
 * Tanda tangan HMAC-SHA256 atas `timestamp.body`, mirip skema yang dipakai banyak payment gateway.
 * Timestamp ikut ditandatangani supaya request lama yang direkam tidak bisa dikirim ulang.
 */
export function signWebhook(body: string, timestamp: number, secret: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

const WEBHOOK_TOLERANCE_SECONDS = 300;

export function verifyWebhookSignature(
  body: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): { ok: true } | { ok: false; reason: string } {
  if (!timestampHeader || !signatureHeader) return { ok: false, reason: 'Header tanda tangan tidak ada' };
  const timestamp = Number(timestampHeader);
  if (!Number.isInteger(timestamp)) return { ok: false, reason: 'Timestamp tidak valid' };
  if (Math.abs(nowSeconds - timestamp) > WEBHOOK_TOLERANCE_SECONDS) {
    return { ok: false, reason: 'Timestamp di luar batas toleransi' };
  }

  const expected = Buffer.from(signWebhook(body, timestamp, secret), 'hex');
  const given = Buffer.from(signatureHeader, 'hex');
  // timingSafeEqual melempar error kalau panjangnya beda, jadi dicek dulu.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: 'Tanda tangan tidak cocok' };
  }
  return { ok: true };
}

export function parseWebhook(body: string): PaymentWebhook | null {
  try {
    const data = JSON.parse(body) as Partial<PaymentWebhook>;
    if (
      typeof data.eventId === 'string' &&
      data.eventId.length > 0 &&
      (data.type === 'payment.succeeded' || data.type === 'payment.failed') &&
      typeof data.orderId === 'string' &&
      typeof data.amount === 'number'
    ) {
      return data as PaymentWebhook;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
    .format(value)
    .replace(/ /g, ' ');
}
