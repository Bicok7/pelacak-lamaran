'use client';

import { useActionState } from 'react';
import { requestSuggestions, type SuggestState } from '@/app/actions/matching';
import { Alert, Button } from './ui';

export function Suggestions({ matchId, initial }: { matchId: string; initial: string[] | null }) {
  const [state, action, pending] = useActionState<SuggestState, FormData>(
    () => requestSuggestions(matchId),
    initial ? { saran: initial } : undefined,
  );

  return (
    <div className="grid gap-4">
      {state?.saran && (
        <ol className="grid list-decimal gap-2 pl-6">
          {state.saran.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      {state?.error && (
        <Alert tone="error" role="alert" title="Saran belum bisa dibuat">
          {state.error}
        </Alert>
      )}
      <form action={action}>
        <Button type="submit" variant={state?.saran ? 'secondary' : 'primary'} disabled={pending}>
          {pending ? 'Model sedang menulis saran…' : state?.saran ? 'Buat ulang saran' : 'Minta saran AI'}
        </Button>
      </form>
      <p aria-live="polite" className="text-muted">
        {pending
          ? 'Model berjalan di komputer lokal, biasanya butuh 10 sampai 40 detik.'
          : state?.ms
            ? `Selesai dalam ${(state.ms / 1000).toFixed(1)} detik.`
            : 'Saran dibuat oleh model bahasa yang berjalan lokal lewat Ollama. Periksa ulang sebelum dipakai.'}
      </p>
    </div>
  );
}
