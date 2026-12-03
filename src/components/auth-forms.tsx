'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login, register, type AuthState } from '@/app/actions/auth';
import { FormErrorSummary, TextField } from './fields';
import { Button } from './ui';

export function LoginForm() {
  const [state, dispatch, pending] = useActionState<AuthState, FormData>(login, undefined);
  const { _form, ...fieldErrors } = state?.errors ?? {};

  // Tujuan setelah login (?lanjut=) dibaca saat form dikirim, bukan saat render.
  // Kalau dibaca saat render, halaman ini butuh <Suspense>, dan form bisa terganti
  // setelah pengguna mulai mengetik sehingga isiannya hilang.
  function action(form: FormData) {
    form.set('lanjut', new URLSearchParams(window.location.search).get('lanjut') ?? '');
    dispatch(form);
  }

  return (
    <form action={action} noValidate className="grid gap-5">
      {_form && <FormErrorSummary errors={{ _form }} />}
      <FormErrorSummary errors={fieldErrors} />
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        error={fieldErrors.email}
      />
      <TextField
        name="password"
        label="Kata sandi"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.password}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Memeriksa…' : 'Masuk'}
      </Button>
      <p>
        Belum punya akun? <Link href="/daftar">Daftar gratis</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, undefined);
  const errors = state?.errors ?? {};

  return (
    <form action={action} noValidate className="grid gap-5">
      <FormErrorSummary errors={errors} />
      <TextField
        name="name"
        label="Nama"
        autoComplete="name"
        required
        defaultValue={state?.values?.name}
        error={errors.name}
      />
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        error={errors.email}
      />
      <TextField
        name="password"
        label="Kata sandi"
        type="password"
        autoComplete="new-password"
        required
        error={errors.password}
        hint="Minimal 10 karakter. Kalimat pendek lebih mudah diingat, misalnya: kopi-pagi-di-teras."
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Membuat akun…' : 'Buat akun'}
      </Button>
      <p>
        Sudah punya akun? <Link href="/masuk">Masuk</Link>
      </p>
    </form>
  );
}
