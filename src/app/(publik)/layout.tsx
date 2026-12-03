import Link from 'next/link';
import { Brand, Footer } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-bar border-line border-t-primary sticky top-0 z-20 border-t-[3px] border-b">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-3 px-8 max-sm:min-h-14 max-sm:px-5">
          <Brand />
          <nav aria-label="Akun">
            <ul className="flex items-center gap-2">
              <li>
                <Link
                  href="/masuk"
                  className="text-ink hover:text-primary inline-flex min-h-11 items-center px-3 font-semibold no-underline"
                >
                  Masuk
                </Link>
              </li>
              <li>
                <Link
                  href="/daftar"
                  className="bg-primary text-on-primary hover:bg-primary-hover hover:text-on-primary rounded-control inline-flex min-h-11 items-center px-4 font-semibold no-underline"
                >
                  Daftar
                </Link>
              </li>
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </header>
      <main id="konten" className="mx-auto w-full max-w-6xl flex-1 px-8 py-10 max-sm:px-5 max-sm:py-7">
        {children}
      </main>
      <Footer />
    </>
  );
}
