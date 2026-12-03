import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SelectField, TextField } from '@/components/fields';
import { Alert, Button, ButtonLink, Card, PageHeader, StatusBadge, TableWrap, td, th } from '@/components/ui';
import { getDb } from '@/db';
import { statusEnum, type ApplicationStatus } from '@/db/schema';
import { formatDate, relativeDays, todayJakarta } from '@/lib/dates';
import { isFinal, STATUSES } from '@/lib/status';
import { listApplications, type ListFilter } from '@/server/applications';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Lamaran' };

type SearchParams = PageProps<'/lamaran'>['searchParams'];

function parseFilter(sp: Record<string, string | string[] | undefined>): ListFilter & { message?: string } {
  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined);
  const status = one('status');
  const sort = one('urut');
  return {
    status:
      status === 'aktif' || statusEnum.enumValues.includes(status as ApplicationStatus)
        ? (status as ListFilter['status'])
        : undefined,
    q: one('cari')?.slice(0, 100),
    sort: sort === 'terlama' || sort === 'perusahaan' ? sort : 'terbaru',
    message: one('pesan'),
  };
}

async function ApplicationsTable({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const filter = parseFilter(await searchParams);
  const apps = await listApplications(getDb(), user.id, filter);
  const today = todayJakarta();
  const filtered = Boolean(filter.status || filter.q);

  return (
    <div className="grid gap-6">
      {filter.message === 'dihapus' && <Alert tone="success" role="status" title="Lamaran sudah dihapus" />}

      <Card>
        <form
          className="grid items-end gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]"
          role="search"
          aria-label="Saring lamaran"
        >
          <TextField name="cari" label="Cari perusahaan atau posisi" type="search" defaultValue={filter.q} />
          <SelectField
            name="status"
            label="Status"
            defaultValue={filter.status ?? ''}
            options={[{ value: '', label: 'Semua' }, { value: 'aktif', label: 'Masih berjalan' }, ...STATUSES]}
          />
          <SelectField
            name="urut"
            label="Urutkan"
            defaultValue={filter.sort}
            options={[
              { value: 'terbaru', label: 'Terbaru dilamar' },
              { value: 'terlama', label: 'Terlama dilamar' },
              { value: 'perusahaan', label: 'Nama perusahaan' },
            ]}
          />
          <Button type="submit">Terapkan</Button>
        </form>
      </Card>

      <p aria-live="polite" className="text-muted">
        {apps.length} lamaran{filtered && ' sesuai filter'}. {filtered && <Link href="/lamaran">Hapus filter</Link>}
      </p>

      {apps.length === 0 ? (
        <Card>
          <p className="mb-4">
            {filtered ? 'Tidak ada lamaran yang cocok dengan filter.' : 'Belum ada lamaran yang dicatat.'}
          </p>
          {!filtered && <ButtonLink href="/lamaran/baru">Catat lamaran pertama</ButtonLink>}
        </Card>
      ) : (
        <TableWrap label="Daftar lamaran">
          <table className="bg-surface w-full border-collapse">
            <thead>
              <tr>
                <th scope="col" className={th}>
                  Perusahaan dan posisi
                </th>
                <th scope="col" className={th}>
                  Status
                </th>
                <th scope="col" className={`${th} max-sm:hidden`}>
                  Dilamar
                </th>
                <th scope="col" className={`${th} max-sm:hidden`}>
                  Follow-up
                </th>
                <th scope="col" className={`${th} max-lg:hidden`}>
                  Sumber
                </th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => {
                const overdue = a.followUpOn && !isFinal(a.status) && a.followUpOn <= today;
                return (
                  <tr key={a.id} className="hover:bg-surface-2">
                    <th scope="row" className={`${td} text-left font-normal`}>
                      <Link href={`/lamaran/${a.id}`} className="font-semibold">
                        {a.company}
                      </Link>
                      <div className="text-muted">{a.position}</div>
                      {/* Di layar kecil kolom tanggal disembunyikan, jadi ringkasannya ditaruh di sini. */}
                      <div className="text-muted mt-1 text-[0.9375rem] sm:hidden">
                        Dilamar {formatDate(a.appliedOn)}
                        {a.followUpOn && !isFinal(a.status) && (
                          <span className={overdue ? 'text-warning-ink block font-semibold' : 'block'}>
                            Follow-up {relativeDays(a.followUpOn, today)}
                          </span>
                        )}
                      </div>
                    </th>
                    <td className={td}>
                      <StatusBadge status={a.status} />
                    </td>
                    <td className={`${td} whitespace-nowrap max-sm:hidden`}>{formatDate(a.appliedOn)}</td>
                    <td className={`${td} whitespace-nowrap max-sm:hidden`}>
                      {a.followUpOn && !isFinal(a.status) ? (
                        <span className={overdue ? 'text-warning-ink font-semibold' : undefined}>
                          {formatDate(a.followUpOn)}
                          <span className="text-muted block text-[0.9375rem] font-normal">
                            {relativeDays(a.followUpOn, today)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                    <td className={`${td} max-lg:hidden`}>{a.source}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}

export default function ApplicationsPage(props: PageProps<'/lamaran'>) {
  return (
    <>
      <PageHeader
        title="Lamaran"
        description="Semua lamaran yang pernah kamu kirim, beserta status dan jadwal follow-up."
        action={<ButtonLink href="/lamaran/baru">Tambah lamaran</ButtonLink>}
      />
      <Suspense fallback={<p className="text-muted py-12 text-center">Memuat lamaran…</p>}>
        <ApplicationsTable searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
