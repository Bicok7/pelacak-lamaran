import { loginDemo } from '@/app/actions/auth';
import { Button, ButtonLink, td, th } from '@/components/ui';
import { formatRupiah, LIMITS, PRO_PRICE } from '@/lib/billing';

const FEATURES: { title: string; body: string }[] = [
  {
    title: 'Semua lamaran di satu tabel',
    body: 'Perusahaan, posisi, sumber lowongan, dan status dari "dilamar" sampai "tawaran". Setiap perubahan status tercatat dengan tanggalnya.',
  },
  {
    title: 'Pengingat follow-up',
    body: 'Lamaran yang jadwal follow-up-nya tiba, atau sudah 14 hari tanpa kabar, muncul di dasbor. Pengingat bisa diunduh ke Google Calendar.',
  },
  {
    title: 'Statistik yang jujur',
    body: 'Tingkat respons, berapa lama perusahaan biasanya membalas, dan sumber lowongan mana yang paling sering dibalas.',
  },
  {
    title: 'Pencocok CV dengan lowongan',
    body: 'Skor kecocokan berdasarkan skill yang diminta lowongan, dibedakan antara syarat wajib dan nilai tambah. Hasilnya bisa dijelaskan, bukan angka misterius.',
  },
];

export default function Home() {
  return (
    <div className="grid gap-10">
      <section className="border-line grid gap-5 border-b pt-4 pb-10" aria-labelledby="judul">
        <h1 id="judul" className="max-w-3xl text-[2.5rem] max-sm:text-[1.875rem]">
          Catat lamaran kerja, jangan sampai lupa follow-up.
        </h1>
        <p className="text-muted max-w-2xl text-lg">
          Untuk pencari kerja yang melamar ke puluhan tempat sekaligus dan mulai kehilangan jejak: mana yang sudah
          dibalas, mana yang perlu ditanya ulang, dan CV mana yang paling cocok untuk lowongan tertentu.
        </p>
        <div className="flex flex-wrap gap-3">
          <form action={loginDemo}>
            <Button type="submit">Coba akun demo</Button>
          </form>
          <ButtonLink href="/daftar" variant="secondary">
            Daftar gratis
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="fitur" className="grid gap-2">
        <h2 id="fitur">Yang bisa dilakukan</h2>
        <ol className="grid gap-x-10 sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <li key={f.title} className="border-line grid grid-cols-[2.5rem_1fr] gap-x-3 border-t py-5">
              <span className="text-muted tabular font-semibold">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="mb-1.5">{f.title}</h3>
                <p className="text-muted">{f.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="paket" className="grid gap-4">
        <h2 id="paket">Paket</h2>
        <div className="border-line overflow-x-auto border" tabIndex={0} role="region" aria-label="Perbandingan paket">
          <table className="bg-surface w-full border-collapse">
            <thead>
              <tr>
                <th scope="col" className={th}>
                  Fitur
                </th>
                <th scope="col" className={th}>
                  Gratis
                </th>
                <th scope="col" className={th}>
                  Pro, {formatRupiah(PRO_PRICE)} per 30 hari
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className={`${td} text-left font-normal`}>
                  Lamaran aktif
                </th>
                <td className={td}>{LIMITS.gratis.activeApplications}</td>
                <td className={td}>Tanpa batas</td>
              </tr>
              <tr>
                <th scope="row" className={`${td} text-left font-normal`}>
                  Pencocokan CV per bulan
                </th>
                <td className={td}>{LIMITS.gratis.matchesPerMonth}</td>
                <td className={td}>Tanpa batas</td>
              </tr>
              <tr>
                <th scope="row" className={`${td} border-b-0 text-left font-normal`}>
                  Saran perbaikan CV dari AI
                </th>
                <td className={`${td} border-b-0`}>Tidak</td>
                <td className={`${td} border-b-0`}>Ya, model berjalan lokal</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-muted">
          Pembayaran di aplikasi ini adalah simulasi untuk keperluan portofolio. Tidak ada uang yang ditagih.
        </p>
      </section>
    </div>
  );
}
