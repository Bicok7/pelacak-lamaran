import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Untuk image Docker: server Node mandiri tanpa perlu node_modules lengkap.
  output: 'standalone',
  serverExternalPackages: ['@node-rs/argon2'],
  experimental: {
    serverActions: {
      // PDF CV maksimal 5 MB, ditambah ruang untuk overhead multipart.
      bodySizeLimit: '5.2mb',
    },
  },
  turbopack: {
    // Folder induk punya package-lock.json sendiri; tanpa ini Next.js bisa salah memilih root proyek.
    root: import.meta.dirname,
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
