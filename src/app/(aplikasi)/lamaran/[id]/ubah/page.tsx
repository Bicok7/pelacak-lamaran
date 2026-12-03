import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ApplicationForm } from '@/components/application-form';
import { Card, PageHeader } from '@/components/ui';
import { getDb } from '@/db';
import { getApplication } from '@/server/applications';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Ubah lamaran' };

async function EditForm({ params }: { params: PageProps<'/lamaran/[id]/ubah'>['params'] }) {
  const { id } = await params;
  const user = await requireUser();
  const app = await getApplication(getDb(), user.id, id);
  if (!app) notFound();

  return (
    <>
      <PageHeader title={`Ubah lamaran: ${app.company}`} />
      <Card>
        <ApplicationForm
          id={app.id}
          cancelHref={`/lamaran/${app.id}`}
          defaults={{
            company: app.company,
            position: app.position,
            location: app.location ?? '',
            source: app.source,
            url: app.url ?? '',
            status: app.status,
            appliedOn: app.appliedOn,
            followUpOn: app.followUpOn ?? '',
            jobDescription: app.jobDescription ?? '',
            notes: app.notes ?? '',
          }}
        />
      </Card>
    </>
  );
}

export default function EditApplicationPage(props: PageProps<'/lamaran/[id]/ubah'>) {
  return (
    <>
      <p className="mb-4">
        <Link href="/lamaran">Kembali ke daftar lamaran</Link>
      </p>
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat…</p>}>
        <EditForm params={props.params} />
      </Suspense>
    </>
  );
}
