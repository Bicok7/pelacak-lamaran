const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const jakartaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Tanggal hari ini di WIB dalam format YYYY-MM-DD.
 * Server bisa jalan di UTC; tanpa ini, pengingat jam 06.00 WIB masih dianggap "kemarin".
 */
export function todayJakarta(now: Date = new Date()): string {
  return jakartaDate.format(now);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '–';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

/** Senin dari minggu tanggal tersebut, untuk mengelompokkan lamaran per minggu. */
export function startOfWeek(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const offset = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -offset);
}

export function relativeDays(targetIso: string, todayIso: string): string {
  const diff = daysBetween(todayIso, targetIso);
  if (diff === 0) return 'hari ini';
  if (diff === 1) return 'besok';
  if (diff === -1) return 'kemarin';
  return diff > 0 ? `${diff} hari lagi` : `${-diff} hari lalu`;
}
