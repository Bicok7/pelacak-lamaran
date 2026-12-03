import type { Metadata } from 'next';
import { Suspense } from 'react';
import { removeCv } from '@/app/actions/cvs';
import { CvForm } from '@/components/cv-form';
import { Alert, Button, ButtonLink, Card, CardHeader, PageHeader, TAG, TAG_TONE, cx } from '@/components/ui';
import { getDb } from '@/db';
import { formatDate } from '@/lib/dates';
import { extractSkills } from '@/lib/match/score';
import { SKILLS } from '@/lib/match/skills';
import { listCvs } from '@/server/cvs';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'CV' };

const LABEL = new Map(SKILLS.map((s) => [s.id, s.label]));

async function CvList({ searchParams }: { searchParams: PageProps<'/cv'>['searchParams'] }) {
  const user = await requireUser();
  const [list, sp] = await Promise.all([listCvs(getDb(), user.id), searchParams]);

  return (
    <div className="grid gap-6">
      {sp.pesan === 'tersimpan' && <Alert tone="success" role="status" title="CV tersimpan" />}
      {list.length === 0 ? (
        <Card>
          <p>Belum ada CV. Tambahkan lewat form di bawah supaya bisa dicocokkan dengan lowongan.</p>
        </Card>
      ) : (
        list.map((cv) => {
          const skills = [...extractSkills(cv.content)].map((id) => LABEL.get(id)!).sort();
          return (
            <Card key={cv.id} aria-labelledby={`cv-${cv.id}`}>
              <CardHeader
                id={`cv-${cv.id}`}
                title={cv.title}
                description={`Disimpan ${formatDate(cv.createdAt.toISOString().slice(0, 10))}, ${cv.content.length.toLocaleString('id-ID')} karakter`}
                action={<ButtonLink href={`/cocokkan?cv=${cv.id}`}>Cocokkan dengan lowongan</ButtonLink>}
              />
              <h3 className="mb-2">Skill yang terbaca ({skills.length})</h3>
              {skills.length ? (
                <ul className="mb-4 flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <li key={s} className={cx(TAG, TAG_TONE.plain)}>
                      {s}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted mb-4">
                  Tidak ada skill yang dikenali. Pastikan nama teknologi dan keahlian ditulis jelas.
                </p>
              )}
              <details className="border-line border-t">
                <summary className="text-primary flex min-h-11 cursor-pointer items-center pt-2 font-semibold">
                  Lihat isi CV
                </summary>
                <p className="mt-2 whitespace-pre-line">{cv.content}</p>
              </details>
              <form action={removeCv.bind(null, cv.id)} className="border-line mt-4 border-t pt-4">
                <Button type="submit" variant="secondary" aria-label={`Hapus ${cv.title}`}>
                  Hapus CV ini
                </Button>
              </form>
            </Card>
          );
        })
      )}
    </div>
  );
}

export default function CvPage(props: PageProps<'/cv'>) {
  return (
    <>
      <PageHeader
        title="CV"
        description="Simpan beberapa versi CV, misalnya satu untuk frontend dan satu untuk fullstack."
      />
      <div className="grid gap-8">
        <Suspense fallback={<p className="text-muted py-12 text-center">Memuat CV…</p>}>
          <CvList searchParams={props.searchParams} />
        </Suspense>
        <Card aria-labelledby="cv-baru">
          <CardHeader id="cv-baru" title="Tambah CV" />
          <CvForm />
        </Card>
      </div>
    </>
  );
}
