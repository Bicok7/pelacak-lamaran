import Link from 'next/link';

/** Logo, sama dengan favicon (src/app/icon.svg). */
function BrandMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="text-primary shrink-0">
      <path
        d="M3 6.5l2 2 3.5-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="11" y="5" width="11" height="3" rx="1" fill="currentColor" />
      <rect x="3" y="11" width="19" height="3" rx="1" fill="currentColor" opacity="0.6" />
      <rect x="3" y="17" width="19" height="3" rx="1" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

/** Di header aplikasi menu langsung menyusul logo, jadi dorongan ke kanan bisa dimatikan lewat pushRest. */
export function Brand({ href = '/', pushRest = true }: { href?: string; pushRest?: boolean }) {
  return (
    <Link
      href={href}
      className={`text-ink hover:text-ink ${pushRest ? 'mr-auto' : ''}flex min-h-11 items-center gap-2.5 text-[1.0625rem] font-bold tracking-tight no-underline`}
    >
      <BrandMark />
      {/* Di HP header terlalu sempit untuk nama lengkap; nama tetap dibacakan pembaca layar. */}
      <span className="whitespace-nowrap max-sm:sr-only lg:max-xl:sr-only">Pelacak Lamaran</span>
    </Link>
  );
}

export function Footer({ withTabBar = false }: { withTabBar?: boolean }) {
  return (
    <footer className="border-line bg-surface border-t">
      <div
        className={
          withTabBar
            ? 'text-muted mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-6 gap-y-2 px-8 pt-5 pb-8 text-[0.9375rem] max-lg:pb-28 max-sm:px-5'
            : 'text-muted mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-6 gap-y-2 px-8 pt-5 pb-8 text-[0.9375rem] max-sm:px-5'
        }
      >
        <p>Pelacak Lamaran v0.2.0</p>
        <p>Proyek portofolio: pembayaran di aplikasi ini adalah simulasi dan tidak menagih uang.</p>
      </div>
    </footer>
  );
}
