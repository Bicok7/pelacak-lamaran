import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { afterAll, beforeEach } from 'vitest';
import { createDb } from '@/db';

export const db = createDb(process.env.TEST_DATABASE_URL!);

beforeEach(async () => {
  await db.execute(
    sql`truncate table payment_events, orders, match_results, cvs, status_events, applications, login_failures, sessions, users restart identity cascade`,
  );
});

afterAll(async () => {
  await db.$client.end();
});
