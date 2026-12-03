import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { runMigrations } from '../../scripts/migrations';
import { createDb } from '../../src/db';

/** Database test dikosongkan sebelum E2E. Akun demo dibuat oleh aplikasi saat tombol demo pertama kali ditekan. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !/_test\b/.test(url)) throw new Error('TEST_DATABASE_URL harus menunjuk database berakhiran _test');
  await runMigrations(url);
  const db = createDb(url);
  await db.execute(
    sql`truncate table payment_events, orders, match_results, cvs, status_events, applications, login_failures, sessions, users restart identity cascade`,
  );
  await db.$client.end();
}
