import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { themeInitScript } from '@/components/theme-toggle';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Pelacak Lamaran', template: '%s Â· Pelacak Lamaran' },
  description: 'Catat lamaran kerja, dapat pengingat follow-up, lihat statistik, dan cocokkan CV dengan lowongan.',
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: skrip tema mengubah atribut data-theme sebelum React mengambil alih.
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#konten"
          className="rounded-control border-primary bg-surface absolute -top-24 left-4 z-50 border-2 px-4 py-3 font-semibold focus:top-3"
        >
          Langsung ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
