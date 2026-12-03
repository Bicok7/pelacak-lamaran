import Link from 'next/link';
import { Suspense } from 'react';
import { logout } from '@/app/actions/auth';
import { TabBar, TabBarList, TopNav, TopNavList } from '@/components/app-nav';
import { Brand, Footer } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';
import { PlanBadge } from '@/components/ui';
import { getCurrentUser } from '@/server/session';

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3">
      <span className="text-muted whitespace-nowrap max-2xl:hidden">{user.name}</span>
      <Link
        href="/paket"
        className="no-underline"
        aria-label={`Paket ${user.effectivePlan === 'pro' ? 'Pro' : 'Gratis'}`}
      >
        <PlanBadge plan={user.effectivePlan} />
      </Link>
      <form action={logout}>
        <button
          type="submit"
          className="border-field bg-surface text-ink hover:bg-surface-2 rounded-control min-h-11 border px-4 font-semibold"
        >
          Keluar
        </button>
      </form>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-bar border-line border-t-primary sticky top-0 z-20 border-t-[3px] border-b">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-4 px-8 max-sm:min-h-14 max-sm:px-5">
          <Brand href="/dasbor" pushRest={false} />
          <Suspense fallback={<TopNavList pathname={null} />}>
            <TopNav />
          </Suspense>
          <div className="ml-auto flex items-center gap-4">
            <Suspense fallback={<span className="min-h-11" />}>
              <UserMenu />
            </Suspense>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="konten" className="mx-auto w-full max-w-6xl flex-1 px-8 py-8 max-sm:px-5 max-sm:py-6">
        {children}
      </main>
      <Footer withTabBar />
      <Suspense fallback={<TabBarList pathname={null} />}>
        <TabBar />
      </Suspense>
    </>
  );
}
