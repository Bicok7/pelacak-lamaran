import 'server-only';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import type { Db, DbOrTx } from '@/db';
import { matchResults } from '@/db/schema';
import { LIMITS, type Plan } from '@/lib/billing';
import { todayJakarta } from '@/lib/dates';
import { scoreMatch, type MatchResult } from '@/lib/match/score';
import { isValidId } from './applications';
import { lockQuota } from './locks';

/** Awal bulan berjalan menurut WIB, sebagai batas kuota pencocokan bulanan. */
function monthStartJakarta(now = new Date()): Date {
  const [y, m] = todayJakarta(now).split('-');
  return new Date(`${y}-${m}-01T00:00:00+07:00`);
}

export async function matchesThisMonth(db: DbOrTx, userId: string, now = new Date()): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(matchResults)
    .where(and(eq(matchResults.userId, userId), gte(matchResults.createdAt, monthStartJakarta(now))));
  return row?.n ?? 0;
}

export type RunMatchResult =
  | { ok: true; id: string; result: Extract<MatchResult, { status: 'ok' }> }
  | { ok: false; error: 'kuota-habis'; used: number; limit: number }
  | { ok: false; error: 'kurang-data'; reason: string };

/**
 * Hasil yang "kurang data" tidak disimpan dan tidak memotong kuota,
 * karena pengguna belum mendapat apa-apa dari percobaan itu.
 */
export async function runMatch(
  db: Db,
  userId: string,
  plan: Plan,
  input: { cvId: string; cvText: string; jobDescription: string; applicationId: string | null },
  now = new Date(),
): Promise<RunMatchResult> {
  const result = scoreMatch(input.cvText, input.jobDescription);
  const limit = LIMITS[plan].matchesPerMonth;

  return db.transaction(async (tx): Promise<RunMatchResult> => {
    await lockQuota(tx, 'pencocokan', userId);
    const used = await matchesThisMonth(tx, userId, now);
    if (used >= limit) return { ok: false, error: 'kuota-habis', used, limit };
    if (result.status !== 'ok') return { ok: false, error: 'kurang-data', reason: result.reason };

    const [row] = await tx
      .insert(matchResults)
      .values({
        userId,
        cvId: input.cvId,
        applicationId: input.applicationId,
        score: result.score,
        detail: result,
        jobDescription: input.jobDescription,
        createdAt: now,
      })
      .returning({ id: matchResults.id });
    return { ok: true, id: row!.id, result };
  });
}

export async function getMatch(db: Db, userId: string, id: string) {
  if (!isValidId(id)) return null;
  const row = await db.query.matchResults.findFirst({
    where: and(eq(matchResults.id, id), eq(matchResults.userId, userId)),
  });
  return row ? { ...row, detail: row.detail as Extract<MatchResult, { status: 'ok' }> } : null;
}

export async function saveSuggestions(db: Db, userId: string, id: string, saran: string[]): Promise<void> {
  if (!isValidId(id)) return;
  await db
    .update(matchResults)
    .set({ aiSuggestions: saran })
    .where(and(eq(matchResults.id, id), eq(matchResults.userId, userId)));
}

export async function recentMatches(db: Db, userId: string, limit = 10) {
  return db
    .select({
      id: matchResults.id,
      score: matchResults.score,
      createdAt: matchResults.createdAt,
      applicationId: matchResults.applicationId,
      cvId: matchResults.cvId,
    })
    .from(matchResults)
    .where(eq(matchResults.userId, userId))
    .orderBy(desc(matchResults.createdAt))
    .limit(limit);
}
