import 'server-only';
import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '@/db';
import { cvs } from '@/db/schema';
import { isValidId } from './applications';

export function listCvs(db: Db, userId: string) {
  return db.select().from(cvs).where(eq(cvs.userId, userId)).orderBy(desc(cvs.createdAt));
}

export async function getCv(db: Db, userId: string, id: string) {
  if (!isValidId(id)) return null;
  return (await db.query.cvs.findFirst({ where: and(eq(cvs.id, id), eq(cvs.userId, userId)) })) ?? null;
}

export async function createCv(db: Db, userId: string, input: { title: string; content: string }) {
  const [row] = await db
    .insert(cvs)
    .values({ ...input, userId })
    .returning({ id: cvs.id });
  return row!.id;
}

export async function deleteCv(db: Db, userId: string, id: string): Promise<boolean> {
  if (!isValidId(id)) return false;
  const rows = await db
    .delete(cvs)
    .where(and(eq(cvs.id, id), eq(cvs.userId, userId)))
    .returning({ id: cvs.id });
  return rows.length > 0;
}

/** Teks dari PDF digabung per halaman. PDF hasil scan (gambar) tidak punya teks dan akan kosong. */
export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/[ \t]+\n/g, '\n').trim();
}
