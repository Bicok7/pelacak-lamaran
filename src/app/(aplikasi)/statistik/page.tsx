import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Card, CardHeader, PageHeader, Stat, StatGroup, StatusBadge, TableWrap, td, th } from '@/components/ui';
import { getDb } from '@/db';
import { formatDate, todayJakarta } from '@/lib/dates';
import { computeStats, STALE_AFTER_DAYS, type Stats } from '@/lib/stats';
import { STATUSES } from '@/lib/status';
import { statsInput } from '@/server/applications';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Statistik' };

const pct = (v: number | null) => (v == null ? '–' : `${Math.round(v * 100)}%`);

function Funnel({ funnel }: { funnel: Stats['funnel'] }) {
  const steps = [
    { label: 'Dilamar', value: funnel.applied },
    { label: 'Ada respons', value: funnel.responded },
    { label: 'Sampai interview', value: funnel.interview },
    { label: 'Sampai tawaran', value: funnel.offer },
  ];
  const max = Math.max(1, funnel.applied);
  return (
    <dl className="grid gap-4">
      {steps.map((s) => (
        <div key={s.label} className="grid gap-1.5 sm:grid-cols-[180px_1fr_110px] sm:items-center sm:gap-4">
          <dt className="font-semibold">{s.label}</dt>
          <dd aria-hidden="true" className="bg-surface-2 h-6 overflow-hidden">
            <div className="bg-primary h-full" style={{ width: `${(s.value / max) * 100}%` }} />
          </dd>
          <dd className="tabular">
            {s.value} <span className="text-muted">({pct(funnel.applied ? s.value / funnel.applied : null)})</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function WeeklyChart({ perWeek }: { perWeek: Stats['perWeek'] }) {
  const W = 720;
  const H = 220;
  const pad = { top: 16, right: 8, bottom: 32, left: 32 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(4, ...perWeek.map((w) => w.count));
  const step = max <= 5 ? 1 : max <= 10 ? 2 : 5;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const top = ticks[ticks.length - 1]!;
  const slot = innerW / perWeek.length;
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-labelledby="grafik-mingguan-cap">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="stroke-line" />
            <text
              x={pad.left - 8}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize="13"
              className="fill-muted"
            >
              {t}
            </text>
          </g>
        ))}
        {perWeek.map((w, i) => {
          const barW = slot * 0.6;
          const x = pad.left + i * slot + (slot - barW) / 2;
          return (
            <g key={w.weekStart}>
              {w.count > 0 && (
                <rect
                  x={x}
                  y={y(w.count)}
                  width={barW}
                  height={pad.top + innerH - y(w.count)}
                  className="fill-primary"
                  rx="2"
                />
              )}
              {i % 2 === 0 && (
                <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize="13" className="fill-muted">
                  {formatDate(w.weekStart).replace(/ \d{4}$/, '')}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption id="grafik-mingguan-cap" className="text-muted mt-2">
        Jumlah lamaran per minggu, 12 minggu terakhir. Label menunjukkan hari Senin awal minggu.
      </figcaption>
      <details className="border-line mt-3 border-t">
        <summary className="text-primary flex min-h-11 cursor-pointer items-center pt-2 font-semibold">
          Lihat sebagai tabel
        </summary>
        <TableWrap label="Lamaran per minggu">
          <table className="bg-surface w-full border-collapse">
            <thead>
              <tr>
                <th scope="col" className={th}>
                  Minggu mulai
                </th>
                <th scope="col" className={`${th} text-right`}>
                  Lamaran
                </th>
              </tr>
            </thead>
            <tbody>
              {perWeek.map((w) => (
                <tr key={w.weekStart}>
                  <th scope="row" className={`${td} text-left font-normal`}>
                    {formatDate(w.weekStart)}
                  </th>
                  <td className={`${td} tabular text-right`}>{w.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </details>
    </figure>
  );
}

async function StatsView() {
  const user = await requireUser();
  const today = todayJakarta();
  const { apps, events } = await statsInput(getDb(), user.id);
  const s = computeStats(apps, events, today);

  if (s.total === 0) {
    return (
      <Card>
        <p>Belum ada lamaran. Statistik muncul setelah kamu mencatat lamaran pertama.</p>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <StatGroup>
        <Stat label="Total lamaran" value={s.total} hint={`${s.active} masih berjalan`} />
        <Stat label="Tingkat respons" value={pct(s.responseRate)} hint="Termasuk yang ditolak" />
        <Stat
          label="Median waktu balasan"
          value={s.medianDaysToResponse == null ? '–' : `${s.medianDaysToResponse} hari`}
          hint="Dari melamar sampai respons pertama"
        />
        <Stat label="Tanpa kabar" value={s.stale} hint={`Lebih dari ${STALE_AFTER_DAYS} hari`} />
      </StatGroup>

      <Card aria-labelledby="funnel">
        <CardHeader
          id="funnel"
          title="Sampai tahap mana lamaranmu"
          description="Dihitung dari riwayat. Lamaran yang ditolak setelah interview tetap terhitung sampai interview."
        />
        <Funnel funnel={s.funnel} />
      </Card>

      <Card aria-labelledby="mingguan">
        <CardHeader id="mingguan" title="Lamaran per minggu" />
        <WeeklyChart perWeek={s.perWeek} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="sumber">
          <CardHeader
            id="sumber"
            title="Respons per sumber lowongan"
            description="Sumber dengan sedikit lamaran belum bisa disimpulkan."
          />
          <TableWrap label="Respons per sumber">
            <table className="bg-surface w-full border-collapse">
              <thead>
                <tr>
                  <th scope="col" className={th}>
                    Sumber
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Lamaran
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    Dibalas
                  </th>
                </tr>
              </thead>
              <tbody>
                {s.bySource.map((r) => (
                  <tr key={r.source}>
                    <th scope="row" className={`${td} text-left font-normal`}>
                      {r.source}
                    </th>
                    <td className={`${td} tabular text-right`}>{r.total}</td>
                    <td className={`${td} tabular text-right`}>
                      {r.responded} ({pct(r.rate)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>

        <Card aria-labelledby="per-status">
          <CardHeader id="per-status" title="Status saat ini" />
          <ul className="divide-line grid divide-y">
            {STATUSES.filter((st) => s.byStatus[st.value] > 0).map((st) => (
              <li key={st.value} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                <StatusBadge status={st.value} />
                <span className="tabular font-semibold">{s.byStatus[st.value]}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default function StatsPage() {
  return (
    <>
      <PageHeader title="Statistik" description="Gambaran pencarian kerjamu sejauh ini." />
      <Suspense fallback={<p className="text-muted py-12 text-center">Menghitung statistik…</p>}>
        <StatsView />
      </Suspense>
    </>
  );
}
