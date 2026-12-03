import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export type Db = ReturnType<typeof createDb>;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
/** Fungsi yang bisa dipanggil di dalam maupun di luar transaksi. */
export type DbOrTx = Db | Tx;

export function createDb(url: string) {
  const client = postgres(url, { max: 10 });
  return drizzle(client, { schema, casing: 'snake_case' });
}

// Satu koneksi dipakai ulang selama proses hidup. Di mode dev, modul dimuat ulang setiap
// file berubah, jadi koneksinya disimpan di globalThis supaya pool tidak terus bertambah.
const globalForDb = globalThis as unknown as { db?: Db };

export function getDb(): Db {
  if (!globalForDb.db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL belum diatur. Salin .env.example menjadi .env.');
    globalForDb.db = createDb(url);
  }
  return globalForDb.db;
}
