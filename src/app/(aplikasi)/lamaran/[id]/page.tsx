import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { DeleteApplication, StatusChanger } from '@/components/application-actions';
import { ButtonLink, Card, CardHeader, PageHeader, StatusBadge } from '@/components/ui';
import { getDb } from '@/db';
import { formatDate, relativeDays, todayJakarta } from '@/lib/dates';
import { isFinal, STATUS_LABEL } from '@/lib/status';
import { getApplication } from '@/server/applications';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Detail lamaran' };

async function Detail({ params }: { params: PageProps<'/lamaran/[id]'>['params'] }) {
  const { id } = await params;
  const user = await requireUser();
  const app = await getApplication(getDb(), user.id, id);
  if (!app) notFound();
  const today = todayJakarta();

  return (
    <>
      <PageHeader
        title={app.company}
        description={
          <>
            {app.position}
            {app.location && <> · {app.location}</>}
          </>
        }
        action={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={`/lamaran/${app.id}/ubah`} variant="secondary">
              Ubah data
            </ButtonLink>
            {app.jobDescription && <ButtonLink href={`/cocokkan?lamaran=${app.id}`}>Cocokkan dengan CV</ButtonLink>}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-6">
          <Card aria-labelledby="ringkasan">
            <CardHeader id="ringkasan" title="Ringkasan" action={<StatusBadge status={app.status} />} />
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-3 max-sm:grid-cols-1 max-sm:gap-y-1">
              <dt className="font-semibold">Tanggal melamar</dt>
              <dd className="max-sm:mb-2">{formatDate(app.appliedOn)}</dd>
              <dt className="font-semibold">Follow-up</dt>
              <dd className="max-sm:mb-2">
                {app.followUpOn && !isFinal(app.status) ? (
                  <>
                    {formatDate(app.followUpOn)} ({relativeDays(app.followUpOn, today)}).{' '}
                    <a href={`/lamaran/${app.id}/kalender`}>Unduh ke kalender (.ics)</a>
                  </>
                ) : (
                  <span className="text-muted">
                    {isFinal(app.status) ? 'Tidak perlu, lamaran sudah selesai' : 'Belum dijadwalkan'}
                  </span>
                )}
              </dd>
              <dt className="font-semibold">Sumber</dt>
              <dd className="max-sm:mb-2">{app.source}</dd>
              <dt className="font-semibold">Tautan</dt>
              <dd className="break-all max-sm:mb-2">
                {app.url ? (
                  <a href={app.url} target="_blank" rel="noreferrer noopener">
                    {app.url}
                  </a>
                ) : (
                  <span className="text-muted">–</span>
                )}
              </dd>
            </dl>
            {app.notes && (
              <div className="border-line mt-5 border-t pt-4">
                <h3 className="mb-1">Catatan</h3>
                <p className="whitespace-pre-line">{app.notes}</p>
              </div>
            )}
          </Card>

          <Card aria-labelledby="lowongan">
            <CardHeader id="lowongan" title="Deskripsi lowongan" />
            {app.jobDescription ? (
              <p className="whitespace-pre-line">{app.jobDescription}</p>
            ) : (
              <p className="text-muted">
                Belum ada. <Link href={`/lamaran/${app.id}/ubah`}>Tempel deskripsi lowongan</Link> supaya lamaran ini
                bisa dicocokkan dengan CV.
              </p>
            )}
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card aria-labelledby="status-title">
            <CardHeader id="status-title" title="Status" />
            <StatusChanger id={app.id} status={app.status} />
          </Card>

          <Card aria-labelledby="riwayat">
            <CardHeader id="riwayat" title="Riwayat" />
            <ol className="grid gap-0">
              {app.events.map((e, i) => (
                <li key={e.id} className="border-line relative grid gap-0.5 border-l-2 pb-4 pl-5 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="border-primary bg-surface absolute top-1.5 -left-[7px] h-3 w-3 rounded-full border-2"
                  />
                  <span className="font-semibold">
                    {i === 0 ? `Dicatat sebagai ${STATUS_LABEL[e.toStatus]}` : STATUS_LABEL[e.toStatus]}
                  </span>
                  <span className="text-muted">{formatDate(e.changedOn)}</span>
                </li>
              ))}
            </ol>
          </Card>

          <DeleteApplication id={app.id} label={`${app.position} di ${app.company}`} />
        </div>
      </div>
    </>
  );
}

export default function ApplicationPage(props: PageProps<'/lamaran/[id]'>) {
  return (
    <>
      <p className="mb-4">
        <Link href="/lamaran">Kembali ke daftar lamaran</Link>
      </p>
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat lamaran…</p>}>
        <Detail params={props.params} />
      </Suspense>
    </>
  );
}
