import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ScoreMeter } from '@/components/meters';
import { Suggestions } from '@/components/suggestions';
import { Alert, ButtonLink, Card, CardHeader, PageHeader, SummaryCard, TAG, TAG_TONE, cx } from '@/components/ui';
import { getDb } from '@/db';
import { LIMITS } from '@/lib/billing';
import type { MatchedSkill, Priority } from '@/lib/match/score';
import { getApplication } from '@/server/applications';
import { getCv } from '@/server/cvs';
import { getMatch } from '@/server/matching';
import { ollamaAvailable } from '@/server/ollama';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Hasil pencocokan' };

const LEVEL = {
  tinggi: { label: 'Cocok', tone: 'success', bar: 'bg-success' },
  sedang: { label: 'Sebagian cocok', tone: 'warning', bar: 'bg-warning' },
  rendah: { label: 'Kurang cocok', tone: 'error', bar: 'bg-error' },
} as const;

const PRIORITY_LABEL: Record<Priority, string> = {
  wajib: 'Wajib',
  umum: 'Disebut di lowongan',
  tambahan: 'Nilai tambah',
};

function SkillGroups({ items, empty }: { items: MatchedSkill[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted">{empty}</p>;
  const groups = (['wajib', 'umum', 'tambahan'] as Priority[])
    .map((p) => ({ p, list: items.filter((i) => i.priority === p) }))
    .filter((g) => g.list.length);
  return (
    <div className="grid gap-4">
      {groups.map((g) => (
        <div key={g.p}>
          <h3 className="mb-2 text-base">{PRIORITY_LABEL[g.p]}</h3>
          <ul className="flex flex-wrap gap-2">
            {g.list.map((s) => (
              <li key={s.id} className={cx(TAG, TAG_TONE.plain)}>
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

async function Result({ params }: { params: PageProps<'/cocokkan/[id]'>['params'] }) {
  const { id } = await params;
  const user = await requireUser();
  const db = getDb();
  const match = await getMatch(db, user.id, id);
  if (!match) notFound();

  const [cv, app, aiUp] = await Promise.all([
    match.cvId ? getCv(db, user.id, match.cvId) : null,
    match.applicationId ? getApplication(db, user.id, match.applicationId) : null,
    LIMITS[user.effectivePlan].aiSuggestions ? ollamaAvailable() : Promise.resolve(false),
  ]);
  const r = match.detail;
  const level = LEVEL[r.level];

  return (
    <>
      <PageHeader
        title="Hasil pencocokan"
        description={
          <>
            {cv?.title ?? 'CV sudah dihapus'} dengan{' '}
            {app ? (
              <Link href={`/lamaran/${app.id}`}>{`${app.position}, ${app.company}`}</Link>
            ) : (
              'lowongan yang ditempel'
            )}
          </>
        }
        action={
          <ButtonLink href="/cocokkan" variant="secondary">
            Cocokkan lagi
          </ButtonLink>
        }
      />

      <div className="grid gap-6">
        <SummaryCard aria-labelledby="skor">
          <h2 id="skor" className="sr-only">
            Skor
          </h2>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="tabular text-[3.5rem] leading-none font-bold">
              {r.score}
              <span className="text-muted text-2xl font-semibold">/100</span>
            </p>
            <div className="grid min-w-60 flex-1 gap-2">
              <span className={cx(TAG, 'w-fit font-semibold', TAG_TONE[level.tone])}>{level.label}</span>
              <ScoreMeter score={r.score} barClassName={level.bar} />
              <p className="text-muted">
                {r.matched.length} dari {r.matched.length + r.missing.length} syarat terpenuhi. Skor 70 ke atas dianggap
                cocok, 45 sampai 69 sebagian cocok.
              </p>
            </div>
          </div>
        </SummaryCard>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card aria-labelledby="ada">
            <CardHeader id="ada" title={`Sudah terlihat di CV (${r.matched.length})`} />
            <SkillGroups items={r.matched} empty="Belum ada skill lowongan yang terlihat di CV." />
          </Card>
          <Card aria-labelledby="kurang">
            <CardHeader
              id="kurang"
              title={`Belum terlihat di CV (${r.missing.length})`}
              description="Kalau sebenarnya kamu punya skill ini, tuliskan dengan jelas di CV."
            />
            <SkillGroups items={r.missing} empty="Semua skill yang diminta sudah terlihat." />
          </Card>
        </div>

        {r.extra.length > 0 && (
          <Card aria-labelledby="ekstra">
            <CardHeader
              id="ekstra"
              title="Skill lain di CV"
              description="Tidak diminta lowongan ini. Pertimbangkan untuk tidak terlalu ditonjolkan."
            />
            <p>{r.extra.join(', ')}</p>
          </Card>
        )}

        <Card aria-labelledby="saran">
          <CardHeader id="saran" title="Saran perbaikan dari AI" />
          {!LIMITS[user.effectivePlan].aiSuggestions ? (
            <Alert tone="info" title="Tersedia di paket Pro">
              Saran dibuat oleh model bahasa lokal berdasarkan isi CV dan lowongan ini.{' '}
              <Link href="/paket">Lihat paket Pro</Link>
            </Alert>
          ) : !aiUp && !match.aiSuggestions ? (
            <Alert tone="warning" title="Model AI lokal sedang tidak aktif">
              Ollama tidak bisa dihubungi. Jalankan <span className="font-semibold">ollama serve</span> di komputer
              server, lalu muat ulang halaman ini.
            </Alert>
          ) : (
            <Suggestions matchId={match.id} initial={(match.aiSuggestions as string[] | null) ?? null} />
          )}
        </Card>
      </div>
    </>
  );
}

export default function MatchResultPage(props: PageProps<'/cocokkan/[id]'>) {
  return (
    <Suspense fallback={<p className="text-muted py-12 text-center">Memuat hasil…</p>}>
      <Result params={props.params} />
    </Suspense>
  );
}
