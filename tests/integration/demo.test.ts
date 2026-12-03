import { describe, expect, it } from 'vitest';
import { listApplications } from '@/server/applications';
import { ensureDemoUser } from '@/server/demo';
import { db } from './setup';

describe('akun demo', () => {
  it('pemanggilan bersamaan tidak saling bentrok dan menghasilkan satu akun', async () => {
    const results = await Promise.all(Array.from({ length: 4 }, () => ensureDemoUser(db, '2026-11-29')));
    expect(new Set(results.map((u) => u.id)).size).toBe(1);
    expect(await listApplications(db, results[0]!.id)).toHaveLength(16);
  });

  it('data dibuat ulang kalau sudah basi, dengan tanggal relatif terhadap hari ini', async () => {
    const first = await ensureDemoUser(db, '2026-11-29');
    expect((await ensureDemoUser(db, '2026-12-02')).id).toBe(first.id);
    expect((await ensureDemoUser(db, '2026-12-03')).id).not.toBe(first.id);

    const later = await ensureDemoUser(db, '2027-01-15');
    expect(later.id).not.toBe(first.id);
    const apps = await listApplications(db, later.id, { sort: 'terbaru' });
    expect(apps[0]!.appliedOn).toBe('2027-01-13');
  });
});
