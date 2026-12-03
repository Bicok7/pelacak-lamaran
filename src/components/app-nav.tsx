'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './ui';

type NavLink = { href: string; label: string; short: string; icon: IconName };

const LINKS: NavLink[] = [
  { href: '/dasbor', label: 'Dasbor', short: 'Dasbor', icon: 'dashboard' },
  { href: '/lamaran', label: 'Lamaran', short: 'Lamaran', icon: 'applications' },
  { href: '/cv', label: 'CV', short: 'CV', icon: 'cv' },
  { href: '/cocokkan', label: 'Cocokkan CV', short: 'Cocokkan', icon: 'match' },
  { href: '/statistik', label: 'Statistik', short: 'Statistik', icon: 'stats' },
  { href: '/paket', label: 'Paket', short: 'Paket', icon: 'plan' },
];

const isActive = (pathname: string | null, href: string) =>
  pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));

/** Menu atas untuk layar lebar. Tanpa pathname (fallback Suspense), tidak ada menu yang ditandai aktif. */
export function TopNavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Menu utama" className="ml-3 self-stretch max-lg:hidden">
      <ul className="flex h-full">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-label={link.label}
              aria-current={isActive(pathname, link.href) ? 'page' : undefined}
              className="text-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:after:bg-primary relative flex h-full items-center px-3 font-medium whitespace-nowrap no-underline after:absolute after:inset-x-3 after:-bottom-px after:h-[3px] focus-visible:outline-offset-[-3px] aria-[current=page]:font-semibold"
            >
              {link.short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Tab bar untuk HP dan tablet. Label pendek karena ruangnya sempit; nama lengkap ada di aria-label. */
export function TabBarList({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Menu utama (layar kecil)"
      className="bg-bar border-line fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid grid-cols-6">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-label={link.label}
              aria-current={isActive(pathname, link.href) ? 'page' : undefined}
              className="text-muted aria-[current=page]:text-primary grid min-h-15 justify-items-center gap-0.5 px-0.5 pt-2 pb-1.5 text-[0.75rem] font-semibold no-underline"
            >
              <Icon name={link.icon} size={22} />
              {link.short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// usePathname() hanya tersedia saat request, jadi di halaman dinamis komponen ini
// harus berada di dalam <Suspense>. Fallback-nya daftar yang sama tanpa penanda aktif.
export function TopNav() {
  return <TopNavList pathname={usePathname()} />;
}

export function TabBar() {
  return <TabBarList pathname={usePathname()} />;
}
