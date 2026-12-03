import 'server-only';
import { desc, eq, sql } from 'drizzle-orm';
import type { Db, DbOrTx } from '@/db';
import { applications, cvs, statusEvents, users, type ApplicationStatus, type User } from '@/db/schema';
import { addDays } from '@/lib/dates';
import { hashPassword, type PublicUser } from './auth';

export const DEMO_EMAIL = 'demo@pelacak-lamaran.id';
// Bukan rahasia: akun ini memang untuk dicoba siapa saja, dan datanya dibuat ulang berkala.
const DEMO_PASSWORD = 'coba-akun-demo';
/** Data demo dibuat ulang kalau sudah dibuat lebih dari sekian hari yang lalu. */
const STALE_DAYS = 3;

type DemoApp = {
  company: string;
  position: string;
  source: string;
  applied: number;
  steps?: [ApplicationStatus, number][];
  followUp?: number;
  location?: string;
  jobDescription?: string;
  notes?: string;
};

const JD_KOPERASI = `Frontend Engineer (Next.js)
Tanggung jawab:
- Membangun aplikasi anggota koperasi berbasis web
- Bekerja sama dengan tim backend dan desainer
Kualifikasi:
- Menguasai React dan TypeScript
- Pengalaman dengan Next.js minimal 1 tahun
- Terbiasa dengan REST API dan GraphQL
- Menulis automated testing
Nilai tambah:
- Pengalaman dengan Docker
- Bisa membaca desain di Figma`;

const JD_SINAR = `React Developer
Kualifikasi:
- JavaScript dan TypeScript
- React dan Redux
- Tailwind CSS
- Git
Nilai tambah:
- Pengalaman dengan Playwright atau Cypress`;

const APPS: DemoApp[] = [
  {
    company: 'Bank Arunika',
    position: 'Frontend Engineer',
    source: 'Referensi',
    applied: -62,
    steps: [
      ['screening', -57],
      ['interview', -49],
      ['ditolak', -41],
    ],
    location: 'Jakarta',
  },
  {
    company: 'Kopi Kilat',
    position: 'Web Developer',
    source: 'Glints',
    applied: -55,
    steps: [['ditolak', -40]],
    location: 'Bandung',
  },
  {
    company: 'Pustaka Digital',
    position: 'Software Engineer (Frontend)',
    source: 'Kalibrr',
    applied: -40,
    steps: [['ditolak', -30]],
    location: 'Remote',
  },
  {
    company: 'Logistik Cepat Indonesia',
    position: 'Frontend Engineer',
    source: 'LinkedIn',
    applied: -45,
    location: 'Jakarta',
  },
  {
    company: 'Agro Nusa Teknologi',
    position: 'Fullstack Developer',
    source: 'Situs perusahaan',
    applied: -35,
    steps: [
      ['screening', -30],
      ['interview', -22],
      ['ditolak', -15],
    ],
    location: 'Yogyakarta',
  },
  {
    company: 'Klinik Sehat Bersama',
    position: 'Frontend Developer',
    source: 'Glints',
    applied: -30,
    followUp: 0,
    location: 'Surabaya',
  },
  {
    company: 'Ruang Belajar Kita',
    position: 'Frontend Engineer',
    source: 'Referensi',
    applied: -28,
    steps: [
      ['screening', -26],
      ['interview', -20],
    ],
    followUp: -1,
    location: 'Jakarta',
    notes: 'Interview teknis kedua dijanjikan minggu ini. Tanyakan jadwal ke Mbak Dewi (HR).',
  },
  {
    company: 'Pasar Rakyat Online',
    position: 'UI Engineer',
    source: 'LinkedIn',
    applied: -25,
    steps: [['ditolak', -18]],
    location: 'Remote',
  },
  {
    company: 'Sinar Data Nusantara',
    position: 'React Developer',
    source: 'JobStreet',
    applied: -20,
    steps: [
      ['screening', -17],
      ['tes', -13],
      ['interview', -8],
      ['tawaran', -2],
    ],
    followUp: 2,
    location: 'Tangerang',
    jobDescription: JD_SINAR,
    notes: 'Tawaran Rp 12 juta. Minta waktu sampai Jumat untuk memutuskan.',
  },
  { company: 'Mitra Kargo', position: 'Frontend Developer', source: 'JobStreet', applied: -21, location: 'Semarang' },
  {
    company: 'Teknologi Hijau Lestari',
    position: 'React Native Developer',
    source: 'LinkedIn',
    applied: -18,
    steps: [['screening', -12]],
    followUp: 3,
    location: 'Bali',
  },
  {
    company: 'Wisata Nusantara',
    position: 'Frontend Engineer',
    source: 'Glints',
    applied: -14,
    followUp: 2,
    location: 'Remote',
  },
  {
    company: 'Media Kabar Kini',
    position: 'Web Engineer',
    source: 'Kalibrr',
    applied: -10,
    steps: [['tes', -5]],
    followUp: 1,
    location: 'Jakarta',
  },
  { company: 'Asuransi Amanah', position: 'Frontend Engineer', source: 'LinkedIn', applied: -7, location: 'Jakarta' },
  {
    company: 'Studio Kreatif Lima',
    position: 'Frontend Developer',
    source: 'Referensi',
    applied: -4,
    steps: [['screening', -1]],
    location: 'Bandung',
  },
  {
    company: 'Koperasi Digital Maju',
    position: 'Frontend Engineer (Next.js)',
    source: 'Situs perusahaan',
    applied: -2,
    location: 'Remote',
    jobDescription: JD_KOPERASI,
  },
];

const DEMO_CV = `Rina Anggraini, Frontend Developer
Jakarta. Pengalaman 3 tahun membangun aplikasi web.

Pengalaman
PT Contoh Ritel Digital (2023 - sekarang), Frontend Developer
- Membangun dashboard penjualan dengan React dan TypeScript, dipakai 200+ toko.
- Memigrasikan halaman katalog ke Next.js; waktu muat turun 40%.
- Menulis unit test dengan Jest dan pengujian end-to-end dengan Playwright.
- Mengintegrasikan REST API dari tim backend, mengelola state dengan Redux.

Agensi Web Kecil (2022 - 2023), Web Developer
- Membuat situs klien dengan HTML, CSS, JavaScript, dan Tailwind CSS.

Keahlian: React, TypeScript, Next.js, Tailwind CSS, Jest, Playwright, Git, GitHub Actions, Figma (membaca desain).
Bahasa: Indonesia, Bahasa Inggris (aktif).`;

const NEWEST_OFFSET = Math.max(...APPS.map((a) => a.applied));

/** Akun demo beserta status datanya: segar kalau lamaran terbarunya belum lebih tua dari STALE_DAYS. */
async function freshDemoUser(db: DbOrTx, today: string): Promise<{ user: User | undefined; fresh: boolean }> {
  const user = await db.query.users.findFirst({ where: eq(users.email, DEMO_EMAIL) });
  if (!user) return { user, fresh: false };
  const [latest] = await db
    .select({ appliedOn: applications.appliedOn })
    .from(applications)
    .where(eq(applications.userId, user.id))
    .orderBy(desc(applications.appliedOn))
    .limit(1);
  // Lamaran terbaru di data demo bertanggal NEWEST_OFFSET hari sebelum data dibuat,
  // jadi ambang basi dihitung dari situ, bukan langsung dari hari ini.
  return { user, fresh: Boolean(latest && latest.appliedOn >= addDays(today, NEWEST_OFFSET - STALE_DAYS)) };
}

const toPublic = (u: User): PublicUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  plan: u.plan,
  proUntil: u.proUntil,
});

/**
 * Akun demo selalu ada dan datanya tetap terlihat baru: kalau lamaran terbarunya sudah
 * lebih dari 3 hari, seluruh data demo dihapus lalu dibuat ulang relatif terhadap hari ini.
 */
export async function ensureDemoUser(db: Db, today: string): Promise<PublicUser> {
  const quick = await freshDemoUser(db, today);
  if (quick.user && quick.fresh) return toPublic(quick.user);

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  return db.transaction(async (tx) => {
    // Dua pengunjung yang menekan "Coba akun demo" bersamaan tidak boleh sama-sama membuat ulang data.
    // Yang kedua menunggu kunci ini, lalu mendapati data sudah segar.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('pelacak-lamaran:demo-reset'))`);
    const { user: existing, fresh } = await freshDemoUser(tx, today);
    if (existing && fresh) return toPublic(existing);

    if (existing) await tx.delete(users).where(eq(users.id, existing.id));
    const [user] = await tx
      .insert(users)
      .values({ email: DEMO_EMAIL, name: 'Rina (akun demo)', passwordHash })
      .returning();

    for (const a of APPS) {
      const appliedOn = addDays(today, a.applied);
      const steps = a.steps ?? [];
      const status = steps.length ? steps[steps.length - 1]![0] : 'dilamar';
      const [row] = await tx
        .insert(applications)
        .values({
          userId: user!.id,
          company: a.company,
          position: a.position,
          source: a.source,
          location: a.location ?? null,
          status,
          appliedOn,
          followUpOn: a.followUp === undefined ? null : addDays(today, a.followUp),
          jobDescription: a.jobDescription ?? null,
          notes: a.notes ?? null,
        })
        .returning({ id: applications.id });

      let previous: ApplicationStatus | null = null;
      for (const [to, day] of [['dilamar', a.applied] as [ApplicationStatus, number], ...steps]) {
        await tx
          .insert(statusEvents)
          .values({ applicationId: row!.id, fromStatus: previous, toStatus: to, changedOn: addDays(today, day) });
        previous = to;
      }
    }

    await tx.insert(cvs).values({ userId: user!.id, title: 'CV Frontend Developer 2026', content: DEMO_CV });
    return toPublic(user!);
  });
}
