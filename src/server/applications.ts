import 'server-only';
import { and, asc, desc, eq, ilike, lte, notInArray, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import type { Db, DbOrTx } from '@/db';
import { applications, statusEvents, type Application, type ApplicationStatus } from '@/db/schema';
import { LIMITS, type Plan } from '@/lib/billing';
import { addDays } from '@/lib/dates';
import { STALE_AFTER_DAYS } from '@/lib/stats';
import { FINAL_STATUSES } from '@/lib/status';
import type { ApplicationInput } from '@/lib/validation';
import { lockQuota } from './locks';

const FINAL = [...FINAL_STATUSES];

/** ID dari URL dicek dulu. Tanpa ini, string acak sampai ke Postgres dan jadi error 500. */
export function isValidId(id: string): boolean {
  return z.uuid().safeParse(id).success;
}

export type ListFilter = {
  status?: ApplicationStatus | 'aktif';
  q?: string;
  sort?: 'terbaru' | 'terlama' | 'perusahaan';
};

export async function listApplications(db: Db, userId: string, filter: ListFilter = {}): Promise<Application[]> {
  const conditions: SQL[] = [eq(applications.userId, userId)];
  if (filter.status === 'aktif') conditions.push(notInArray(applications.status, FINAL));
  else if (filter.status) conditions.push(eq(applications.status, filter.status));

  const q = filter.q?.trim();
  if (q) {
    // % dan _ dari pengguna di-escape supaya dicari sebagai karakter biasa.
    const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    conditions.push(or(ilike(applications.company, pattern), ilike(applications.position, pattern))!);
  }

  const order =
    filter.sort === 'terlama'
      ? [asc(applications.appliedOn), asc(applications.createdAt)]
      : filter.sort === 'perusahaan'
        ? [asc(sql`lower(${applications.company})`)]
        : [desc(applications.appliedOn), desc(applications.createdAt)];

  return db
    .select()
    .from(applications)
    .where(and(...conditions))
    .orderBy(...order);
}

export async function getApplication(db: Db, userId: string, id: string) {
  if (!isValidId(id)) return null;
  const app = await db.query.applications.findFirst({
    where: and(eq(applications.id, id), eq(applications.userId, userId)),
  });
  if (!app) return null;
  const events = await db
    .select()
    .from(statusEvents)
    .where(eq(statusEvents.applicationId, id))
    .orderBy(asc(statusEvents.changedOn), asc(statusEvents.createdAt));
  return { ...app, events };
}

export async function countActive(db: DbOrTx, userId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(applications)
    .where(and(eq(applications.userId, userId), notInArray(applications.status, FINAL)));
  return row?.n ?? 0;
}

export type MutationResult = { ok: true; id: string } | { ok: false; error: 'batas-paket' | 'tidak-ditemukan' };

export async function createApplication(
  db: Db,
  userId: string,
  plan: Plan,
  input: ApplicationInput,
): Promise<MutationResult> {
  return db.transaction(async (tx) => {
    if (!FINAL_STATUSES.has(input.status)) {
      await lockQuota(tx, 'lamaran', userId);
      if ((await countActive(tx, userId)) >= LIMITS[plan].activeApplications) {
        return { ok: false as const, error: 'batas-paket' as const };
      }
    }

    const [row] = await tx
      .insert(applications)
      .values({ ...input, userId })
      .returning({ id: applications.id });
    await tx.insert(statusEvents).values({
      applicationId: row!.id,
      fromStatus: null,
      toStatus: input.status,
      changedOn: input.appliedOn,
    });
    return { ok: true as const, id: row!.id };
  });
}

/**
 * Mengubah lamaran. `patch` boleh sebagian: form edit mengirim semua field,
 * tombol ubah status cepat hanya mengirim `{ status }`.
 */
export async function updateApplication(
  db: Db,
  userId: string,
  plan: Plan,
  id: string,
  patch: Partial<ApplicationInput>,
  today: string,
): Promise<MutationResult> {
  if (!isValidId(id)) return { ok: false, error: 'tidak-ditemukan' };

  return db.transaction(async (tx) => {
    // FOR UPDATE: dua tab yang mengubah status bersamaan tidak boleh mencatat riwayat ganda.
    const [current] = await tx
      .select({ status: applications.status, followUpOn: applications.followUpOn })
      .from(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .for('update');
    if (!current) return { ok: false as const, error: 'tidak-ditemukan' as const };

    const nextStatus = patch.status ?? current.status;
    const reopening = FINAL_STATUSES.has(current.status) && !FINAL_STATUSES.has(nextStatus);
    if (reopening) {
      await lockQuota(tx, 'lamaran', userId);
      if ((await countActive(tx, userId)) >= LIMITS[plan].activeApplications) {
        return { ok: false as const, error: 'batas-paket' as const };
      }
    }

    // Lamaran yang sudah selesai tidak perlu diingatkan lagi.
    const followUpOn = FINAL_STATUSES.has(nextStatus)
      ? null
      : 'followUpOn' in patch
        ? patch.followUpOn
        : current.followUpOn;
    await tx
      .update(applications)
      .set({ ...patch, followUpOn, updatedAt: new Date() })
      .where(eq(applications.id, id));

    if (current.status !== nextStatus) {
      await tx.insert(statusEvents).values({
        applicationId: id,
        fromStatus: current.status,
        toStatus: nextStatus,
        changedOn: today,
      });
    }
    return { ok: true as const, id };
  });
}

export async function deleteApplication(db: Db, userId: string, id: string): Promise<boolean> {
  if (!isValidId(id)) return false;
  const rows = await db
    .delete(applications)
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .returning({ id: applications.id });
  return rows.length > 0;
}

export type FollowUp = Application & { reason: 'jadwal' | 'tanpa-kabar' };

/**
 * Lamaran yang perlu ditindaklanjuti: jadwal follow-up sudah tiba, atau masih "dilamar"
 * lebih dari 14 hari tanpa jadwal follow-up sama sekali.
 */
export async function dueFollowUps(db: Db, userId: string, today: string): Promise<FollowUp[]> {
  const staleBefore = addDays(today, -STALE_AFTER_DAYS);
  const rows = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.userId, userId),
        notInArray(applications.status, FINAL),
        or(
          lte(applications.followUpOn, today),
          and(
            eq(applications.status, 'dilamar'),
            sql`${applications.followUpOn} is null`,
            sql`${applications.appliedOn} < ${staleBefore}`,
          ),
        ),
      ),
    )
    .orderBy(asc(sql`coalesce(${applications.followUpOn}, ${applications.appliedOn})`));

  return rows.map((r) => ({ ...r, reason: r.followUpOn ? 'jadwal' : 'tanpa-kabar' }));
}

/** "Sudah follow-up": jadwalkan pengingat berikutnya, bawaan 7 hari lagi. */
export async function snoozeFollowUp(db: Db, userId: string, id: string, today: string, days = 7): Promise<boolean> {
  if (!isValidId(id)) return false;
  const rows = await db
    .update(applications)
    .set({ followUpOn: addDays(today, days), updatedAt: new Date() })
    .where(and(eq(applications.id, id), eq(applications.userId, userId), notInArray(applications.status, FINAL)))
    .returning({ id: applications.id });
  return rows.length > 0;
}

export async function statsInput(db: Db, userId: string) {
  const apps = await db
    .select({
      id: applications.id,
      status: applications.status,
      source: applications.source,
      appliedOn: applications.appliedOn,
      followUpOn: applications.followUpOn,
    })
    .from(applications)
    .where(eq(applications.userId, userId));
  const events = await db
    .select({
      applicationId: statusEvents.applicationId,
      fromStatus: statusEvents.fromStatus,
      toStatus: statusEvents.toStatus,
      changedOn: statusEvents.changedOn,
    })
    .from(statusEvents)
    .innerJoin(applications, eq(statusEvents.applicationId, applications.id))
    .where(eq(applications.userId, userId));
  return { apps, events };
}
