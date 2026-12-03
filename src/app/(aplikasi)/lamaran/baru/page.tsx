import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ApplicationForm } from '@/components/application-form';
import { Alert, ButtonLink, Card, PageHeader } from '@/components/ui';
import { getDb } from '@/db';
import { LIMITS } from '@/lib/billing';
import { todayJakarta } from '@/lib/dates';
import { countActive } from '@/server/applications';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Tambah lamaran' };

async function NewApplication() {
  const user = await requireUser();
  const active = await countActive(getDb(), user.id);
  const limit = LIMITS[user.effectivePlan].activeApplications;

  return (
    <div className="grid gap-6">
      {active >= limit && (
        <Alert tone="warning" title={`Batas ${limit} lamaran aktif di paket Gratis sudah tercapai`}>
          <p className="mb-3">
            Lamaran baru tetap bisa dicatat kalau statusnya Ditolak atau Mundur. Untuk lamaran yang masih berjalan,
            tandai dulu lamaran lama yang sudah selesai, atau pindah ke paket Pro.
          </p>
          <ButtonLink href="/paket">Lihat paket Pro</ButtonLink>
        </Alert>
      )}
      <Card>
        <ApplicationForm
          id={null}
          cancelHref="/lamaran"
          defaults={{
            company: '',
            position: '',
            location: '',
            source: '',
            url: '',
            status: 'dilamar',
            appliedOn: todayJakarta(),
            followUpOn: '',
            jobDescription: '',
            notes: '',
          }}
        />
      </Card>
    </div>
  );
}

export default function NewApplicationPage() {
  return (
    <>
      <PageHeader
        title="Tambah lamaran"
        description="Kolom bertanda opsional boleh dikosongkan dan diisi belakangan."
      />
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat…</p>}>
        <NewApplication />
      </Suspense>
    </>
  );
}
