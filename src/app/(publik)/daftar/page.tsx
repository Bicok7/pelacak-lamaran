import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth-forms';
import { Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Daftar' };

export default function RegisterPage() {
  return (
    <div className="mx-auto grid max-w-md gap-6">
      <div className="grid gap-2">
        <h1>Buat akun</h1>
        <p className="text-muted">Gratis untuk 25 lamaran aktif dan 5 pencocokan CV per bulan.</p>
      </div>
      <Card>
        <RegisterForm />
      </Card>
    </div>
  );
}
