import 'dotenv/config';
import { runMigrations } from '../../scripts/migrations';

export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url)
    throw new Error(
      'TEST_DATABASE_URL belum diatur. Jalankan `docker compose up -d db` dan salin .env.example ke .env.',
    );
  if (!/_test\b/.test(url))
    throw new Error('TEST_DATABASE_URL harus menunjuk database berakhiran _test, karena isinya dihapus setiap test.');
  await runMigrations(url);
}
