import {
  BarChart3,
  Briefcase,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Clock,
  FileText,
  Gauge,
  Info,
  LayoutDashboard,
  ListChecks,
  Moon,
  Send,
  Sparkles,
  Sun,
  TriangleAlert,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import type { ApplicationStatus } from '@/db/schema';
import { STATUS_LABEL } from '@/lib/status';

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** Ikon selalu dekoratif (aria-hidden); maknanya harus ada di teks sebelahnya. */
const ICONS = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
  dashboard: LayoutDashboard,
  applications: Briefcase,
  cv: FileText,
  match: Gauge,
  stats: BarChart3,
  plan: Wallet,
  sun: Sun,
  moon: Moon,
  send: Send,
  reminder: CalendarClock,
  clock: Clock,
  list: ListChecks,
  sparkles: Sparkles,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  const Component = ICONS[name];
  return <Component size={size} strokeWidth={1.9} aria-hidden="true" className={cx('shrink-0', className)} />;
}

const BUTTON_BASE =
  'inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-control border px-5 font-semibold whitespace-nowrap no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-45';

const BUTTON_VARIANTS = {
  primary: 'border-transparent bg-primary text-on-primary hover:bg-primary-hover hover:text-on-primary',
  secondary: 'border-field bg-surface text-ink hover:bg-surface-2 hover:text-ink',
  danger: 'border-transparent bg-error text-on-error hover:bg-error-hover hover:text-on-error',
} as const;

type Variant = keyof typeof BUTTON_VARIANTS;

export function Button({ variant = 'primary', className, ...props }: ComponentProps<'button'> & { variant?: Variant }) {
  return <button className={cx(BUTTON_BASE, BUTTON_VARIANTS[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = 'primary',
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(BUTTON_BASE, BUTTON_VARIANTS[variant], className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cx('border-line bg-surface border p-6 max-sm:p-5', className)} {...props} />;
}

/** Kartu bersudut besar, khusus untuk angka ringkasan. */
export function SummaryCard({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cx('rounded-card border-line bg-surface border p-6 max-sm:p-5', className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  action,
  id,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="border-line -mx-6 -mt-6 mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-6 py-4 max-sm:-mx-5 max-sm:-mt-5 max-sm:px-5">
      <div className="min-w-0 flex-1">
        <h2 id={id}>{title}</h2>
        {description && <p className="text-muted mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-line mb-7 flex flex-wrap items-end justify-between gap-4 border-b pb-5">
      <div className="grid gap-1.5">
        <h1>{title}</h1>
        {description && <p className="text-muted text-[1.0625rem]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const ALERT_TONE = {
  info: 'border-primary [&_strong]:text-primary [&>svg]:text-primary',
  success: 'border-success [&_strong]:text-success-ink [&>svg]:text-success-ink',
  warning: 'border-warning [&_strong]:text-warning-ink [&>svg]:text-warning-ink',
  error: 'border-error [&_strong]:text-error-ink [&>svg]:text-error-ink',
} as const;

export function Alert({
  tone,
  title,
  children,
  role,
  className,
}: {
  tone: keyof typeof ALERT_TONE;
  title: ReactNode;
  children?: ReactNode;
  role?: 'alert' | 'status';
  className?: string;
}) {
  return (
    <div role={role} className={cx('bg-surface flex gap-3 border px-5 py-4', ALERT_TONE[tone], className)}>
      <Icon name={tone} size={22} className="mt-px" />
      <div className="grid gap-0.5">
        <strong className="font-bold">{title}</strong>
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

// Tag hanya punya dua gaya: isi penuh untuk status yang perlu dilihat, polos bergaris untuk sisanya.
export const TAG = 'rounded-tag inline-flex items-center border px-2 py-0.5 whitespace-nowrap';

export const TAG_TONE = {
  plain: 'border-line text-ink',
  primary: 'border-primary bg-primary text-on-primary',
  success: 'border-success-solid bg-success-solid text-white',
  warning: 'border-warning-solid bg-warning-solid text-white',
  error: 'border-error-solid bg-error-solid text-white',
} as const;

const STATUS_TONE: Record<ApplicationStatus, keyof typeof TAG_TONE> = {
  dilamar: 'plain',
  screening: 'primary',
  tes: 'primary',
  interview: 'primary',
  tawaran: 'success',
  diterima: 'success',
  ditolak: 'error',
  mundur: 'plain',
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={cx(TAG, 'text-[0.9375rem] font-semibold', TAG_TONE[STATUS_TONE[status]])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function PlanBadge({ plan }: { plan: 'gratis' | 'pro' }) {
  return (
    <span className={cx(TAG, 'text-sm font-semibold', plan === 'pro' ? TAG_TONE.primary : TAG_TONE.plain)}>
      {plan === 'pro' ? 'Pro' : 'Gratis'}
    </span>
  );
}

/** Deretan angka kunci dalam satu kartu, dipisah garis. Isinya komponen Stat. */
export function StatGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <dl
      className={cx(
        'rounded-card border-line bg-surface grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] overflow-hidden border',
        className,
      )}
    >
      {children}
    </dl>
  );
}

export function Stat({ label, value, hint }: { label: ReactNode; value: ReactNode; hint?: ReactNode }) {
  return (
    // Garis kiri dan atas digeser 1px keluar, supaya baris yang terlipat tetap punya pemisah tanpa garis ganda.
    <div className="border-line -mt-px -ml-px grid content-start gap-1 border-t border-l px-6 py-5 max-sm:px-4 max-sm:py-4">
      <dt className="text-muted text-[0.9375rem] font-medium">{label}</dt>
      <dd className="tabular text-[1.75rem] leading-tight font-bold tracking-tight max-sm:text-[1.375rem]">{value}</dd>
      {hint && <dd className="text-muted text-[0.9375rem]">{hint}</dd>}
    </div>
  );
}

/** Tabel dibungkus area gulir yang bisa difokus keyboard (WCAG 2.1.1). */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-line overflow-x-auto border" tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  );
}

export const th =
  'whitespace-nowrap border-b border-field px-4 py-3 text-left text-[0.9375rem] font-semibold text-muted';
export const td = 'border-b border-line px-4 py-3 align-middle';
export { cx };
