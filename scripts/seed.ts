import 'dotenv/config';
import { createDb } from '../src/db';
import { todayJakarta } from '../src/lib/dates';
import { DEMO_EMAIL, ensureDemoUser } from '../src/server/demo';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum diatur');

const db = createDb(url);
await ensureDemoUser(db, todayJakarta());
await db.$client.end();
console.log(`Akun demo siap: ${DEMO_EMAIL}`);
