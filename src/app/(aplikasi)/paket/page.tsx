import type { Metadata } from 'next';
import { Suspense } from 'react';
import { startCheckout } from '@/app/actions/billing';
import { Alert, Button, Card, CardHeader, PageHeader, TableWrap, td, th } from '@/components/ui';
import { formatRupiah, LIMITS, PRO_DAYS, PRO_PRICE } from '@/lib/billing';
import { formatDate } from '@/lib/dates';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Paket' };

const MESSAGES: Record<string, { tone: 'success' | 'error' | 'warning'; title: string; body?: string }> = {
  berhasil: {
    tone: 'success',
    title: 'Pembayaran berhasil, paket Pro aktif',
    body: 'Batas lamaran dan pencocokan sudah dibuka, dan saran AI sudah bisa dipakai.',
  },
  gagal: { tone: 'error', title: 'Pembayaran gagal', body: 'Tidak ada perubahan pada paketmu. Silakan coba lagi.' },
  'webhook-gagal': {
    tone: 'error',
    title: 'Konfirmasi pembayaran tidak diterima',
    body: 'Server tidak menerima webhook dari simulator. Periksa APP_URL dan PAYMENT_WEBHOOK_SECRET.',
  },
  'belum-dikonfigurasi': {
    tone: 'warning',
    title: 'Pembayaran belum dikonfigurasi',
    body: 'Isi PAYMENT_WEBHOOK_SECRET di .env.',
  },
};

const unlimited = (n: number) => (Number.isFinite(n) ? String(n) : 'Tanpa batas');

async function Plan({ searchParams }: { searchParams: PageProps<'/paket'>['searchParams'] }) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const message = typeof sp.status === 'string' ? MESSAGES[sp.status] : undefined;
  const pro = user.effectivePlan === 'pro';

  return (
    <div className="grid gap-6">
      {message && (
        <Alert tone={message.tone} role="status" title={message.title}>
          {message.body}
        </Alert>
      )}

      <Card aria-labelledby="sekarang">
        <CardHeader
          id="sekarang"
          title={pro ? 'Kamu memakai paket Pro' : 'Kamu memakai paket Gratis'}
          description={
            pro && user.proUntil ? `Aktif sampai ${formatDate(user.proUntil.toISOString().slice(0, 10))}.` : undefined
          }
        />
        <TableWrap label="Perbandingan paket">
          <table className="bg-surface w-full border-collapse">
            <thead>
              <tr>
                <th scope="col" className={th}>
                  Fitur
                </th>
                <th scope="col" className={th}>
                  Gratis
                </th>
                <th scope="col" className={th}>
                  Pro
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className={`${td} text-left font-normal`}>
                  Lamaran aktif
                </th>
                <td className={td}>{unlimited(LIMITS.gratis.activeApplications)}</td>
                <td className={td}>{unlimited(LIMITS.pro.activeApplications)}</td>
              </tr>
              <tr>
                <th scope="row" className={`${td} text-left font-normal`}>
                  Pencocokan CV per bulan
                </th>
                <td className={td}>{unlimited(LIMITS.gratis.matchesPerMonth)}</td>
                <td className={td}>{unlimited(LIMITS.pro.matchesPerMonth)}</td>
              </tr>
              <tr>
                <th scope="row" className={`${td} border-b-0 text-left font-normal`}>
                  Saran perbaikan CV dari AI
                </th>
                <td className={`${td} border-b-0`}>Tidak</td>
                <td className={`${td} border-b-0`}>Ya</td>
              </tr>
            </tbody>
          </table>
        </TableWrap>

        <div className="border-line mt-6 grid gap-3 border-t pt-6">
          <p className="text-lg">
            <strong>{formatRupiah(PRO_PRICE)}</strong> untuk {PRO_DAYS} hari. Membayar saat Pro masih aktif menambah{' '}
            {PRO_DAYS} hari dari tanggal berakhir.
          </p>
          <form action={startCheckout}>
            <Button type="submit">{pro ? `Perpanjang ${PRO_DAYS} hari` : 'Upgrade ke Pro'}</Button>
          </form>
          <p className="text-muted">
            Pembayaran di proyek portofolio ini adalah simulasi. Tidak ada uang yang ditagih.
          </p>
        </div>
      </Card>
    </div>
  );
}

export default function PlanPage(props: PageProps<'/paket'>) {
  return (
    <>
      <PageHeader
        title="Paket"
        description="Paket Gratis cukup untuk sebagian besar pencari kerja. Pro membuka batas dan saran AI."
      />
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat…</p>}>
        <Plan searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
