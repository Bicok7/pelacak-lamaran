import 'dotenv/config';
import { runMigrations } from './migrations';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum diatur. Salin .env.example menjadi .env.');

await runMigrations(url);
console.log('Migrasi selesai');
