import { describe, expect, it } from 'vitest';
import { computeStats, type StatsApplication, type StatsEvent } from '@/lib/stats';

const app = (id: string, over: Partial<StatsApplication> = {}): StatsApplication => ({
  id,
  status: 'dilamar',
  source: 'LinkedIn',
  appliedOn: '2026-11-02',
  followUpOn: null,
  ...over,
});

const ev = (
  applicationId: string,
  from: StatsEvent['fromStatus'],
  to: StatsEvent['toStatus'],
  changedOn: string,
): StatsEvent => ({
  applicationId,
  fromStatus: from,
  toStatus: to,
  changedOn,
});

describe('computeStats', () => {
  const today = '2026-11-29';

  it('menghitung funnel dari riwayat, bukan hanya status sekarang', () => {
    const apps = [
      app('a', { status: 'ditolak' }),
      app('b', { status: 'interview' }),
      app('c'),
      app('d', { status: 'diterima' }),
    ];
    const events = [
      ev('a', 'dilamar', 'interview', '2026-11-10'),
      ev('a', 'interview', 'ditolak', '2026-11-15'),
      ev('b', 'dilamar', 'interview', '2026-11-06'),
      ev('d', 'dilamar', 'screening', '2026-11-04'),
      ev('d', 'screening', 'tawaran', '2026-11-20'),
      ev('d', 'tawaran', 'diterima', '2026-11-22'),
    ];
    const s = computeStats(apps, events, today);
    // "d" langsung dari screening ke tawaran. Tetap dihitung lolos tahap interview,
    // supaya funnel tidak pernah naik di tahap yang lebih jauh (interview >= tawaran).
    expect(s.funnel).toEqual({ applied: 4, responded: 3, interview: 3, offer: 1 });
    expect(s.responseRate).toBe(0.75);
    expect(s.active).toBe(2);
  });

  it('median lama respons dihitung dari perubahan pertama keluar dari "dilamar"', () => {
    const apps = [app('a'), app('b'), app('c')];
    const events = [
      ev('a', 'dilamar', 'screening', '2026-11-04'),
      ev('a', 'screening', 'interview', '2026-11-20'),
      ev('b', 'dilamar', 'ditolak', '2026-11-12'),
      ev('c', 'dilamar', 'screening', '2026-11-08'),
    ];
    // 2, 10, dan 6 hari setelah 2 Nov -> median 6.
    expect(computeStats(apps, events, today).medianDaysToResponse).toBe(6);
  });

  it('"mundur" tidak dihitung sebagai respons perusahaan', () => {
    const s = computeStats([app('a', { status: 'mundur' })], [ev('a', 'dilamar', 'mundur', '2026-11-05')], today);
    expect(s.funnel.responded).toBe(0);
    expect(s.medianDaysToResponse).toBeNull();
  });

  it('menandai lamaran yang lebih dari 14 hari tanpa kabar', () => {
    const s = computeStats(
      [
        app('a', { appliedOn: '2026-11-14' }),
        app('b', { appliedOn: '2026-11-15' }),
        app('c', { appliedOn: '2026-11-01', status: 'ditolak' }),
      ],
      [],
      today,
    );
    expect(s.stale).toBe(1);
  });

  it('mengelompokkan per minggu mulai Senin dan per sumber', () => {
    const s = computeStats(
      [
        app('a', { appliedOn: '2026-11-23', source: 'Referensi', status: 'interview' }),
        app('b', { appliedOn: '2026-11-29', source: 'LinkedIn' }),
        app('c', { appliedOn: '2026-11-22', source: 'LinkedIn' }),
      ],
      [],
      today,
      2,
    );
    expect(s.perWeek).toEqual([
      { weekStart: '2026-11-16', count: 1 },
      { weekStart: '2026-11-23', count: 2 },
    ]);
    expect(s.bySource).toEqual([
      { source: 'LinkedIn', total: 2, responded: 0, rate: 0 },
      { source: 'Referensi', total: 1, responded: 1, rate: 1 },
    ]);
  });

  it('aman untuk pengguna yang belum punya lamaran', () => {
    const s = computeStats([], [], today);
    expect(s.total).toBe(0);
    expect(s.responseRate).toBeNull();
    expect(s.perWeek).toHaveLength(12);
  });
});
