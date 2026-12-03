import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { markFollowedUp } from '@/app/actions/applications';
import { UsageMeter } from '@/components/meters';
import { Button, ButtonLink, Card, CardHeader, PageHeader, Stat, StatGroup, StatusBadge } from '@/components/ui';
import { getDb } from '@/db';
import { LIMITS } from '@/lib/billing';
import { daysBetween, formatDate, relativeDays, todayJakarta } from '@/lib/dates';
import { computeStats } from '@/lib/stats';
import { countActive, dueFollowUps, listApplications, statsInput } from '@/server/applications';
import { matchesThisMonth } from '@/server/matching';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Dasbor' };

const pct = (v: number | null) => (v == null ? '–' : `${Math.round(v * 100)}%`);

async function Dashboard() {
  const user = await requireUser();
  const db = getDb();
  const today = todayJakarta();
  const [due, recent, input, active, matches] = await Promise.all([
    dueFollowUps(db, user.id, today),
    listApplications(db, user.id, { sort: 'terbaru' }),
    statsInput(db, user.id),
    countActive(db, user.id),
    matchesThisMonth(db, user.id),
  ]);
  const stats = computeStats(input.apps, input.events, today);
  const limits = LIMITS[user.effectivePlan];

  return (
    <>
      <PageHeader
        title={`Halo, ${user.name}`}
        description={`Hari ini ${formatDate(today)}.`}
        action={<ButtonLink href="/lamaran/baru">Tambah lamaran</ButtonLink>}
      />

      <div className="grid gap-6">
        <Card aria-labelledby="tindak-lanjut">
          <CardHeader
            id="tindak-lanjut"
            title={
              due.length
                ? `${due.length} lamaran perlu ditindaklanjuti`
                : 'Tidak ada yang perlu ditindaklanjuti hari ini'
            }
            description="Jadwal follow-up yang sudah tiba, dan lamaran yang lebih dari 14 hari tanpa kabar."
          />
          {due.length === 0 ? (
            <p className="text-muted">Semua lamaran aktif masih dalam jadwal.</p>
          ) : (
            <ul className="divide-line grid divide-y">
              {due.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0"
                >
                  <div className="grid gap-1">
                    <Link href={`/lamaran/${a.id}`} className="font-semibold">
                      {a.position} di {a.company}
                    </Link>
                    <span className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={a.status} />
                      <span className="text-warning-ink font-semibold">
                        {a.reason === 'jadwal'
                          ? `Jadwal follow-up ${relativeDays(a.followUpOn!, today)}`
                          : `Belum ada kabar ${daysBetween(a.appliedOn, today)} hari sejak melamar`}
                      </span>
                    </span>
                  </div>
                  <form action={markFollowedUp.bind(null, a.id)}>
                    <Button
                      type="submit"
                      variant="secondary"
                      aria-label={`Sudah follow-up ${a.company}, ingatkan lagi 7 hari lagi`}
                    >
                      Sudah follow-up
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <section aria-labelledby="angka">
          <h2 id="angka" className="sr-only">
            Ringkasan angka
          </h2>
          <StatGroup>
            <Stat label="Lamaran aktif" value={stats.active} hint={`dari ${stats.total} total`} />
            <Stat
              label="Tingkat respons"
              value={pct(stats.responseRate)}
              hint={`${stats.funnel.responded} perusahaan membalas`}
            />
            <Stat
              label="Sampai interview"
              value={stats.funnel.interview}
              hint={`${stats.funnel.offer} sampai tawaran`}
            />
            <Stat
              label="Median waktu balasan"
              value={stats.medianDaysToResponse == null ? '–' : `${stats.medianDaysToResponse} hari`}
              hint={<Link href="/statistik">Lihat statistik lengkap</Link>}
            />
          </StatGroup>
        </section>

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Card aria-labelledby="terbaru">
            <CardHeader id="terbaru" title="Lamaran terbaru" action={<Link href="/lamaran">Lihat semua</Link>} />
            {recent.length === 0 ? (
              <p className="text-muted">
                Belum ada lamaran. <Link href="/lamaran/baru">Catat yang pertama</Link>.
              </p>
            ) : (
              <ul className="divide-line grid divide-y">
                {recent.slice(0, 5).map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span>
                      <Link href={`/lamaran/${a.id}`} className="font-semibold">
                        {a.company}
                      </Link>
                      <span className="text-muted block">
                        {a.position}, {formatDate(a.appliedOn)}
                      </span>
                    </span>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card aria-labelledby="pemakaian">
            <CardHeader id="pemakaian" title={`Paket ${user.effectivePlan === 'pro' ? 'Pro' : 'Gratis'}`} />
            <div className="grid gap-5">
              <UsageMeter label="Lamaran aktif" used={active} limit={limits.activeApplications} />
              <UsageMeter label="Pencocokan CV bulan ini" used={matches} limit={limits.matchesPerMonth} />
            </div>
            {user.effectivePlan === 'gratis' && (
              <p className="mt-4">
                <Link href="/paket">Lihat paket Pro</Link>
              </p>
            )}
            {user.effectivePlan === 'pro' && user.proUntil && (
              <p className="text-muted mt-4">Aktif sampai {formatDate(user.proUntil.toISOString().slice(0, 10))}.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-muted py-12 text-center">Memuat dasbor…</p>}>
      <Dashboard />
    </Suspense>
  );
}
