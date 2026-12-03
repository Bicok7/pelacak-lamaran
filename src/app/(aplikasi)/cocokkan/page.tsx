import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MatchForm } from '@/components/match-form';
import { Card, CardHeader, PageHeader, TableWrap, td, th } from '@/components/ui';
import { getDb } from '@/db';
import { LIMITS } from '@/lib/billing';
import { formatDate } from '@/lib/dates';
import { listApplications } from '@/server/applications';
import { listCvs } from '@/server/cvs';
import { matchesThisMonth, recentMatches } from '@/server/matching';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Cocokkan CV' };

async function MatchPage({ searchParams }: { searchParams: PageProps<'/cocokkan'>['searchParams'] }) {
  const user = await requireUser();
  const db = getDb();
  const [sp, cvs, apps, used, history] = await Promise.all([
    searchParams,
    listCvs(db, user.id),
    listApplications(db, user.id),
    matchesThisMonth(db, user.id),
    recentMatches(db, user.id),
  ]);
  const limit = LIMITS[user.effectivePlan].matchesPerMonth;
  const withJd = apps.filter((a) => a.jobDescription);
  const appName = new Map(apps.map((a) => [a.id, `${a.position}, ${a.company}`]));
  const cvName = new Map(cvs.map((c) => [c.id, c.title]));

  if (cvs.length === 0) {
    return (
      <Card>
        <p>
          Belum ada CV untuk dicocokkan. <Link href="/cv">Tambahkan CV dulu</Link>.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <Card aria-labelledby="form-cocok">
        <CardHeader
          id="form-cocok"
          title="Pilih CV dan lowongan"
          description={
            Number.isFinite(limit)
              ? `Kuota bulan ini: ${used} dari ${limit} terpakai.`
              : 'Paket Pro: pencocokan tanpa batas.'
          }
        />
        <MatchForm
          cvs={cvs.map((c) => ({ value: c.id, label: c.title }))}
          applications={withJd.map((a) => ({ value: a.id, label: `${a.position}, ${a.company}` }))}
          defaults={{
            cvId: typeof sp.cv === 'string' ? sp.cv : undefined,
            applicationId: typeof sp.lamaran === 'string' ? sp.lamaran : undefined,
          }}
        />
      </Card>

      {history.length > 0 && (
        <Card aria-labelledby="riwayat-cocok">
          <CardHeader id="riwayat-cocok" title="Pencocokan terakhir" />
          <TableWrap label="Riwayat pencocokan">
            <table className="bg-surface w-full border-collapse">
              <thead>
                <tr>
                  <th scope="col" className={th}>
                    Tanggal
                  </th>
                  <th scope="col" className={th}>
                    CV
                  </th>
                  <th scope="col" className={th}>
                    Lowongan
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Skor
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className={`${td} whitespace-nowrap`}>
                      <Link href={`/cocokkan/${h.id}`}>{formatDate(h.createdAt.toISOString().slice(0, 10))}</Link>
                    </td>
                    <td className={td}>{(h.cvId && cvName.get(h.cvId)) ?? 'CV sudah dihapus'}</td>
                    <td className={td}>{(h.applicationId && appName.get(h.applicationId)) ?? 'Teks yang ditempel'}</td>
                    <td className={`${td} tabular text-right font-semibold`}>{h.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      )}
    </div>
  );
}

export default function Page(props: PageProps<'/cocokkan'>) {
  return (
    <>
      <PageHeader
        title="Cocokkan CV dengan lowongan"
        description="Skor dihitung dari skill yang diminta lowongan dan terlihat di CV. Syarat wajib berbobot 3, bagian umum 2, nilai tambah 1."
      />
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat…</p>}>
        <MatchPage searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
