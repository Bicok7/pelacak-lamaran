import type { Metadata } from 'next';
import { loginDemo } from '@/app/actions/auth';
import { LoginForm } from '@/components/auth-forms';
import { Button, Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Masuk' };

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-md gap-6">
      <h1>Masuk</h1>
      <Card>
        <LoginForm />
      </Card>
      <Card aria-labelledby="demo-title">
        <h2 id="demo-title" className="mb-2">
          Hanya ingin melihat-lihat?
        </h2>
        <p className="text-muted mb-4">
          Akun demo sudah berisi 16 lamaran, satu CV, dan riwayat status. Data demo dipakai bersama dan dibuat ulang
          berkala.
        </p>
        <form action={loginDemo}>
          <Button type="submit" variant="secondary" className="w-full">
            Masuk dengan akun demo
          </Button>
        </form>
      </Card>
    </div>
  );
}
