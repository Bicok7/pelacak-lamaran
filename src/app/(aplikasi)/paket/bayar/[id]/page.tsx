import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { simulatePayment } from '@/app/actions/billing';
import { Alert, Button, Card, CardHeader, PageHeader } from '@/components/ui';
import { getDb } from '@/db';
import { formatRupiah, PRO_DAYS } from '@/lib/billing';
import { getOrder } from '@/server/billing';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Simulasi pembayaran' };

async function Checkout({ params }: { params: PageProps<'/paket/bayar/[id]'>['params'] }) {
  const { id } = await params;
  const user = await requireUser();
  const order = await getOrder(getDb(), user.id, id);
  if (!order) notFound();

  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <Alert tone="info" title="Ini halaman simulasi">
        Di aplikasi sungguhan, halaman ini digantikan halaman pembayaran gateway seperti Midtrans atau Xendit (mode
        sandbox). Tombol di bawah mengirim webhook bertanda tangan HMAC ke server, persis seperti yang dilakukan
        gateway.
      </Alert>

      <Card aria-labelledby="pesanan">
        <CardHeader id="pesanan" title="Rincian pesanan" />
        <dl className="mb-6 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
          <dt className="font-semibold">Nomor pesanan</dt>
          <dd className="break-all">{order.id}</dd>
          <dt className="font-semibold">Produk</dt>
          <dd>Paket Pro, {PRO_DAYS} hari</dd>
          <dt className="font-semibold">Total</dt>
          <dd className="tabular text-xl font-bold">{formatRupiah(order.amount)}</dd>
          <dt className="font-semibold">Status</dt>
          <dd className="capitalize">{order.status}</dd>
        </dl>

        {order.status === 'menunggu' ? (
          <div className="border-line flex flex-wrap gap-3 border-t pt-6">
            <form action={simulatePayment.bind(null, order.id, 'berhasil')}>
              <Button type="submit">Bayar (simulasi berhasil)</Button>
            </form>
            <form action={simulatePayment.bind(null, order.id, 'gagal')}>
              <Button type="submit" variant="secondary">
                Simulasikan pembayaran gagal
              </Button>
            </form>
          </div>
        ) : (
          <p className="border-line border-t pt-6">
            Pesanan ini sudah {order.status}. <Link href="/paket">Kembali ke halaman paket</Link>
          </p>
        )}
      </Card>
    </div>
  );
}

export default function CheckoutPage(props: PageProps<'/paket/bayar/[id]'>) {
  return (
    <>
      <PageHeader title="Pembayaran" />
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat pesanan…</p>}>
        <Checkout params={props.params} />
      </Suspense>
    </>
  );
}
