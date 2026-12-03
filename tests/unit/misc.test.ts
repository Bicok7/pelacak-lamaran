import { describe, expect, it } from 'vitest';
import { effectivePlan, parseWebhook, signWebhook, verifyWebhookSignature } from '@/lib/billing';
import { addDays, relativeDays, startOfWeek, todayJakarta } from '@/lib/dates';
import { buildReminderIcs } from '@/lib/ics';
import { applicationSchema, credentialsSchema, registerSchema } from '@/lib/validation';

describe('tanggal', () => {
  it('hari ini dihitung dalam WIB, bukan UTC', () => {
    // 28 Nov 2026 pukul 18.30 UTC = 29 Nov 2026 pukul 01.30 WIB.
    expect(todayJakarta(new Date('2026-11-28T18:30:00Z'))).toBe('2026-11-29');
  });

  it('aritmetika tanggal melewati batas bulan dan tahun', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23');
    expect(relativeDays('2026-11-27', '2026-11-29')).toBe('2 hari lalu');
  });
});

describe('webhook pembayaran', () => {
  const secret = 'rahasia-uji';
  const body = JSON.stringify({ eventId: 'ev_1', type: 'payment.succeeded', orderId: 'o1', amount: 29000 });
  const now = 1_800_000_000;

  it('menerima tanda tangan yang benar', () => {
    const sig = signWebhook(body, now, secret);
    expect(verifyWebhookSignature(body, String(now), sig, secret, now)).toEqual({ ok: true });
  });

  it('menolak body yang diubah setelah ditandatangani', () => {
    const sig = signWebhook(body, now, secret);
    const tampered = body.replace('29000', '1');
    expect(verifyWebhookSignature(tampered, String(now), sig, secret, now).ok).toBe(false);
  });

  it('menolak request lama yang dikirim ulang', () => {
    const old = now - 301;
    const sig = signWebhook(body, old, secret);
    expect(verifyWebhookSignature(body, String(old), sig, secret, now)).toMatchObject({ ok: false });
  });

  it('menolak header kosong dan tanda tangan dengan panjang aneh tanpa melempar error', () => {
    expect(verifyWebhookSignature(body, null, 'ab', secret, now).ok).toBe(false);
    expect(verifyWebhookSignature(body, String(now), 'ab', secret, now).ok).toBe(false);
  });

  it('memvalidasi bentuk payload', () => {
    expect(parseWebhook(body)).toMatchObject({ eventId: 'ev_1' });
    expect(parseWebhook('{"eventId":"x"}')).toBeNull();
    expect(parseWebhook('bukan json')).toBeNull();
  });

  it('paket Pro yang sudah lewat masa berlaku dianggap gratis', () => {
    const now = new Date('2026-11-29T00:00:00Z');
    expect(effectivePlan({ plan: 'pro', proUntil: new Date('2026-12-01') }, now)).toBe('pro');
    expect(effectivePlan({ plan: 'pro', proUntil: new Date('2026-11-01') }, now)).toBe('gratis');
    expect(effectivePlan({ plan: 'pro', proUntil: null }, now)).toBe('gratis');
  });
});

describe('ics', () => {
  it('menghasilkan acara sehari penuh dengan teks yang di-escape dan baris dilipat', () => {
    const ics = buildReminderIcs({
      uid: 'abc@pelacak-lamaran',
      date: '2026-12-03',
      title: 'Follow-up: Backend Engineer, PT Contoh; Jakarta',
      description:
        'Baris satu\nBaris dua dengan teks yang cukup panjang supaya baris ini harus dilipat menurut aturan RFC',
      now: new Date('2026-11-29T00:00:00Z'),
    });
    expect(ics).toContain('DTSTART;VALUE=DATE:20261203');
    expect(ics).toContain('SUMMARY:Follow-up: Backend Engineer\\, PT Contoh\\; Jakarta');
    expect(ics).toContain('Baris satu\\nBaris dua');
    expect(ics.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});

describe('validasi', () => {
  const valid = {
    company: 'PT Contoh',
    position: 'Frontend Engineer',
    location: '',
    source: 'LinkedIn',
    url: '',
    status: 'dilamar',
    appliedOn: '2026-11-20',
    followUpOn: '',
    jobDescription: '',
    notes: '',
  };

  it('mengubah isian kosong jadi null', () => {
    const r = applicationSchema.parse(valid);
    expect(r).toMatchObject({ location: null, url: null, followUpOn: null });
  });

  it('menolak follow-up sebelum tanggal melamar dan tautan tanpa http', () => {
    const r = applicationSchema.safeParse({ ...valid, followUpOn: '2026-11-19', url: 'contoh.com' });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['followUpOn', 'url']));
  });

  it('email dirapikan sebelum dicek', () => {
    expect(credentialsSchema.parse({ email: '  Budi@Contoh.ID ', password: 'x' }).email).toBe('budi@contoh.id');
  });

  it('kata sandi pendaftaran minimal 10 karakter', () => {
    expect(registerSchema.safeParse({ name: 'Budi', email: 'b@c.id', password: 'pendek' }).success).toBe(false);
  });
});
