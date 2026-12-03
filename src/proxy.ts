import { NextResponse, type NextRequest } from 'next/server';

// Sama dengan nilai di server/session.ts dan server/auth.ts. Modul itu server-only, jadi tidak bisa diimpor di proxy.
const SESSION_COOKIE = 'sesi';
const MAX_AGE = 30 * 86_400;

/**
 * Pemeriksaan ringan saja: ada cookie atau tidak. Validasi sebenarnya (cek ke database)
 * dilakukan di halaman dan Server Action lewat requireUser().
 *
 * Proxy juga memperpanjang umur cookie di setiap kunjungan, karena komponen server
 * tidak boleh menulis cookie, padahal masa berlaku sesi di database ikut diperpanjang.
 */
export function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (!token) {
    const url = new URL('/masuk', request.url);
    url.searchParams.set('lanjut', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
  return response;
}

export const config = {
  matcher: [
    '/dasbor/:path*',
    '/lamaran/:path*',
    '/cv/:path*',
    '/cocokkan/:path*',
    '/statistik/:path*',
    '/paket/:path*',
  ],
};
