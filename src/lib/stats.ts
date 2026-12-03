import type { ApplicationStatus } from '@/db/schema';
import { addDays, daysBetween, startOfWeek } from './dates';
import { FINAL_STATUSES, INTERVIEW_OR_LATER, OFFER_OR_LATER, RESPONDED_STATUSES } from './status';

export type StatsApplication = {
  id: string;
  status: ApplicationStatus;
  source: string;
  appliedOn: string;
  followUpOn: string | null;
};

export type StatsEvent = {
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedOn: string;
};

type SourceRow = { source: string; total: number; responded: number; rate: number };

export type Stats = {
  total: number;
  active: number;
  byStatus: Record<ApplicationStatus, number>;
  funnel: { applied: number; responded: number; interview: number; offer: number };
  responseRate: number | null;
  /** Median hari dari melamar sampai status pertama berubah dari "dilamar". */
  medianDaysToResponse: number | null;
  perWeek: { weekStart: string; count: number }[];
  bySource: SourceRow[];
  /** Masih "dilamar" dan sudah lebih dari 14 hari tanpa kabar. */
  stale: number;
};

export const STALE_AFTER_DAYS = 14;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * "Pernah sampai tahap X" dihitung dari status sekarang dan juga riwayatnya.
 * Lamaran yang ditolak setelah interview tetap dihitung sudah sampai interview.
 */
function reachedStages(app: StatsApplication, events: StatsEvent[]): Set<ApplicationStatus> {
  const reached = new Set<ApplicationStatus>([app.status]);
  for (const e of events) reached.add(e.toStatus);
  return reached;
}

export function computeStats(apps: StatsApplication[], events: StatsEvent[], today: string, weeks = 12): Stats {
  const byApp = new Map<string, StatsEvent[]>();
  for (const e of events) {
    const list = byApp.get(e.applicationId) ?? [];
    list.push(e);
    byApp.set(e.applicationId, list);
  }

  const byStatus = Object.fromEntries(
    ['dilamar', 'screening', 'tes', 'interview', 'tawaran', 'diterima', 'ditolak', 'mundur'].map((s) => [s, 0]),
  ) as Record<ApplicationStatus, number>;

  const funnel = { applied: apps.length, responded: 0, interview: 0, offer: 0 };
  const responseDays: number[] = [];
  const sources = new Map<string, { total: number; responded: number }>();
  let active = 0;
  let stale = 0;

  for (const app of apps) {
    byStatus[app.status]++;
    if (!FINAL_STATUSES.has(app.status)) active++;

    const appEvents = (byApp.get(app.id) ?? []).sort((a, b) => a.changedOn.localeCompare(b.changedOn));
    const reached = reachedStages(app, appEvents);
    const responded = [...reached].some((s) => RESPONDED_STATUSES.has(s));
    if (responded) funnel.responded++;
    if ([...reached].some((s) => INTERVIEW_OR_LATER.has(s))) funnel.interview++;
    if ([...reached].some((s) => OFFER_OR_LATER.has(s))) funnel.offer++;

    const firstResponse = appEvents.find((e) => e.fromStatus === 'dilamar' && RESPONDED_STATUSES.has(e.toStatus));
    if (firstResponse) responseDays.push(Math.max(0, daysBetween(app.appliedOn, firstResponse.changedOn)));

    if (app.status === 'dilamar' && daysBetween(app.appliedOn, today) > STALE_AFTER_DAYS) stale++;

    const src = sources.get(app.source) ?? { total: 0, responded: 0 };
    src.total++;
    if (responded) src.responded++;
    sources.set(app.source, src);
  }

  const lastWeek = startOfWeek(today);
  const perWeek = Array.from({ length: weeks }, (_, i) => ({
    weekStart: addDays(lastWeek, -7 * (weeks - 1 - i)),
    count: 0,
  }));
  const weekIndex = new Map(perWeek.map((w, i) => [w.weekStart, i]));
  for (const app of apps) {
    const i = weekIndex.get(startOfWeek(app.appliedOn));
    if (i !== undefined) perWeek[i]!.count++;
  }

  const bySource = [...sources.entries()]
    .map(([source, v]) => ({ source, ...v, rate: v.responded / v.total }))
    .sort((a, b) => b.total - a.total || a.source.localeCompare(b.source));

  return {
    total: apps.length,
    active,
    byStatus,
    funnel,
    responseRate: apps.length ? funnel.responded / apps.length : null,
    medianDaysToResponse: median(responseDays),
    perWeek,
    bySource,
    stale,
  };
}
