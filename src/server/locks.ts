import 'server-only';
import { sql } from 'drizzle-orm';
import type { DbOrTx } from '@/db';

/**
 * Kunci per pengguna sampai transaksi selesai. Cek kuota lalu insert tidak atomik: tanpa kunci ini,
 * dua request bersamaan sama-sama melihat sisa kuota 1 dan keduanya lolos.
 */
export async function lockQuota(tx: DbOrTx, kind: 'lamaran' | 'pencocokan', userId: string): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`pelacak-lamaran:${kind}:${userId}`}))`);
}
