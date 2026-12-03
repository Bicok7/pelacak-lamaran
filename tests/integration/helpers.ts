import { registerUser } from '@/server/auth';
import type { ApplicationInput } from '@/lib/validation';
import { db } from './setup';

export async function makeUser(email = 'budi@contoh.id') {
  const r = await registerUser(db, { name: 'Budi', email, password: 'kata-sandi-panjang' });
  if (!r.ok) throw new Error('gagal membuat pengguna');
  return r.user;
}

export function appInput(over: Partial<ApplicationInput> = {}): ApplicationInput {
  return {
    company: 'PT Contoh',
    position: 'Backend Engineer',
    location: null,
    source: 'LinkedIn',
    url: null,
    status: 'dilamar',
    appliedOn: '2026-11-01',
    followUpOn: null,
    jobDescription: null,
    notes: null,
    ...over,
  };
}
