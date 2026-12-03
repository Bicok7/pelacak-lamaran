import { describe, expect, it } from 'vitest';
import { LIMITS } from '@/lib/billing';
import {
  createApplication,
  deleteApplication,
  dueFollowUps,
  getApplication,
  listApplications,
  snoozeFollowUp,
  updateApplication,
} from '@/server/applications';
import { appInput, makeUser } from './helpers';
import { db } from './setup';

describe('kepemilikan data', () => {
  it('pengguna lain tidak bisa membaca, mengubah, atau menghapus lamaran yang bukan miliknya', async () => {
    const budi = await makeUser('budi@contoh.id');
    const sari = await makeUser('sari@contoh.id');
    const r = await createApplication(db, budi.id, 'gratis', appInput());
    if (!r.ok) throw new Error();

    expect(await getApplication(db, sari.id, r.id)).toBeNull();
    expect(
      await updateApplication(db, sari.id, 'gratis', r.id, appInput({ company: 'Dibajak' }), '2026-11-29'),
    ).toEqual({
      ok: false,
      error: 'tidak-ditemukan',
    });
    expect(await deleteApplication(db, sari.id, r.id)).toBe(false);
    expect(await listApplications(db, sari.id)).toHaveLength(0);
    expect((await getApplication(db, budi.id, r.id))?.company).toBe('PT Contoh');
  });

  it('ID yang bukan UUID tidak sampai ke database', async () => {
    const budi = await makeUser();
    expect(await getApplication(db, budi.id, "1' or '1'='1")).toBeNull();
    expect(await deleteApplication(db, budi.id, 'abc')).toBe(false);
  });
});

describe('riwayat status', () => {
  it('mencatat status awal dan setiap perubahan, tapi tidak mencatat edit tanpa perubahan status', async () => {
    const budi = await makeUser();
    const r = await createApplication(db, budi.id, 'gratis', appInput());
    if (!r.ok) throw new Error();

    await updateApplication(db, budi.id, 'gratis', r.id, appInput({ status: 'interview' }), '2026-11-10');
    await updateApplication(
      db,
      budi.id,
      'gratis',
      r.id,
      appInput({ status: 'interview', notes: 'HR ramah' }),
      '2026-11-11',
    );
    await updateApplication(db, budi.id, 'gratis', r.id, appInput({ status: 'ditolak' }), '2026-11-20');

    const app = await getApplication(db, budi.id, r.id);
    expect(app!.events.map((e) => `${e.fromStatus ?? '-'}>${e.toStatus}@${e.changedOn}`)).toEqual([
      '->dilamar@2026-11-01',
      'dilamar>interview@2026-11-10',
      'interview>ditolak@2026-11-20',
    ]);
  });

  it('ubah status saja mempertahankan field lain dan jadwal follow-up', async () => {
    const budi = await makeUser();
    const r = await createApplication(db, budi.id, 'gratis', appInput({ followUpOn: '2026-11-08', notes: 'catatan' }));
    if (!r.ok) throw new Error();
    await updateApplication(db, budi.id, 'gratis', r.id, { status: 'interview' }, '2026-11-05');
    const app = await getApplication(db, budi.id, r.id);
    expect(app).toMatchObject({
      status: 'interview',
      followUpOn: '2026-11-08',
      notes: 'catatan',
      company: 'PT Contoh',
    });
  });

  it('status akhir menghapus jadwal follow-up', async () => {
    const budi = await makeUser();
    const r = await createApplication(db, budi.id, 'gratis', appInput({ followUpOn: '2026-11-08' }));
    if (!r.ok) throw new Error();
    await updateApplication(
      db,
      budi.id,
      'gratis',
      r.id,
      appInput({ status: 'ditolak', followUpOn: '2026-11-08' }),
      '2026-11-05',
    );
    expect((await getApplication(db, budi.id, r.id))!.followUpOn).toBeNull();
  });
});

describe('batas paket gratis', () => {
  it(`menolak lamaran aktif ke-${LIMITS.gratis.activeApplications + 1}, tapi lamaran berstatus akhir tetap boleh`, async () => {
    const budi = await makeUser();
    for (let i = 0; i < LIMITS.gratis.activeApplications; i++) {
      const r = await createApplication(db, budi.id, 'gratis', appInput({ company: `PT ${i}` }));
      expect(r.ok).toBe(true);
    }
    expect(await createApplication(db, budi.id, 'gratis', appInput())).toEqual({ ok: false, error: 'batas-paket' });
    expect((await createApplication(db, budi.id, 'gratis', appInput({ status: 'ditolak' }))).ok).toBe(true);
    expect((await createApplication(db, budi.id, 'pro', appInput())).ok).toBe(true);
  });

  it('membuka kembali lamaran yang sudah selesai juga dihitung terhadap batas', async () => {
    const budi = await makeUser();
    const closed = await createApplication(db, budi.id, 'gratis', appInput({ status: 'ditolak' }));
    if (!closed.ok) throw new Error();
    for (let i = 0; i < LIMITS.gratis.activeApplications; i++) {
      await createApplication(db, budi.id, 'gratis', appInput({ company: `PT ${i}` }));
    }
    const reopen = await updateApplication(
      db,
      budi.id,
      'gratis',
      closed.id,
      appInput({ status: 'interview' }),
      '2026-11-29',
    );
    expect(reopen).toEqual({ ok: false, error: 'batas-paket' });
  });

  it('request bersamaan tidak bisa melewati batas', async () => {
    const budi = await makeUser();
    const limit = LIMITS.gratis.activeApplications;
    const results = await Promise.all(
      Array.from({ length: limit + 5 }, (_, i) =>
        createApplication(db, budi.id, 'gratis', appInput({ company: `PT ${i}` })),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(limit);
  });
});

describe('daftar dan pencarian', () => {
  it('filter aktif, pencarian tanpa membedakan huruf, dan karakter % diperlakukan biasa', async () => {
    const budi = await makeUser();
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Bank Arunika', position: 'Data Analyst' }));
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Kopi Kilat', status: 'ditolak' }));
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Diskon 100% Store' }));

    expect((await listApplications(db, budi.id, { status: 'aktif' })).map((a) => a.company).sort()).toEqual([
      'Bank Arunika',
      'Diskon 100% Store',
    ]);
    expect((await listApplications(db, budi.id, { q: 'DATA' })).map((a) => a.company)).toEqual(['Bank Arunika']);
    expect((await listApplications(db, budi.id, { q: '%' })).map((a) => a.company)).toEqual(['Diskon 100% Store']);
  });
});

describe('pengingat follow-up', () => {
  it('memunculkan jadwal yang sudah tiba dan lamaran lebih dari 14 hari tanpa kabar', async () => {
    const budi = await makeUser();
    const today = '2026-11-29';
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Jadwal hari ini', followUpOn: today }));
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Jadwal besok', followUpOn: '2026-11-30' }));
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Lama tanpa kabar', appliedOn: '2026-11-10' }));
    await createApplication(db, budi.id, 'gratis', appInput({ company: 'Baru melamar', appliedOn: '2026-11-20' }));
    await createApplication(
      db,
      budi.id,
      'gratis',
      appInput({ company: 'Sudah ditolak', appliedOn: '2026-10-01', status: 'ditolak' }),
    );

    const due = await dueFollowUps(db, budi.id, today);
    expect(due.map((d) => `${d.company}:${d.reason}`)).toEqual([
      'Lama tanpa kabar:tanpa-kabar',
      'Jadwal hari ini:jadwal',
    ]);
  });

  it('"sudah follow-up" memindahkan pengingat ke 7 hari lagi', async () => {
    const budi = await makeUser();
    const r = await createApplication(db, budi.id, 'gratis', appInput({ followUpOn: '2026-11-29' }));
    if (!r.ok) throw new Error();
    await snoozeFollowUp(db, budi.id, r.id, '2026-11-29');
    expect((await getApplication(db, budi.id, r.id))!.followUpOn).toBe('2026-12-06');
    expect(await dueFollowUps(db, budi.id, '2026-11-29')).toHaveLength(0);
  });
});
