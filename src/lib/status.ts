import type { ApplicationStatus } from '@/db/schema';

export const STATUSES: { value: ApplicationStatus; label: string }[] = [
  { value: 'dilamar', label: 'Dilamar' },
  { value: 'screening', label: 'Screening' },
  { value: 'tes', label: 'Tes' },
  { value: 'interview', label: 'Interview' },
  { value: 'tawaran', label: 'Tawaran' },
  { value: 'diterima', label: 'Diterima' },
  { value: 'ditolak', label: 'Ditolak' },
  { value: 'mundur', label: 'Mundur' },
];

export const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label])) as Record<
  ApplicationStatus,
  string
>;

/** Status akhir tidak butuh follow-up dan tidak dihitung sebagai lamaran aktif. */
export const FINAL_STATUSES: ReadonlySet<ApplicationStatus> = new Set(['diterima', 'ditolak', 'mundur']);

/** Status yang berarti perusahaan sudah merespons dengan cara apa pun, termasuk penolakan. */
export const RESPONDED_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  'screening',
  'tes',
  'interview',
  'tawaran',
  'diterima',
  'ditolak',
]);

/** Status yang berarti lamaran sampai ke tahap interview atau lebih jauh. */
export const INTERVIEW_OR_LATER: ReadonlySet<ApplicationStatus> = new Set(['interview', 'tawaran', 'diterima']);

export const OFFER_OR_LATER: ReadonlySet<ApplicationStatus> = new Set(['tawaran', 'diterima']);

export function isFinal(status: ApplicationStatus): boolean {
  return FINAL_STATUSES.has(status);
}

export const SOURCES = [
  'LinkedIn',
  'JobStreet',
  'Glints',
  'Kalibrr',
  'Situs perusahaan',
  'Referensi',
  'Lainnya',
] as const;
