'use client';

import { useActionState } from 'react';
import { Button as AriaButton, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { changeStatus, removeApplication, type QuickActionState } from '@/app/actions/applications';
import type { ApplicationStatus } from '@/db/schema';
import { STATUSES } from '@/lib/status';
import { SelectField } from './fields';
import { Alert, Button } from './ui';

export function StatusChanger({ id, status }: { id: string; status: ApplicationStatus }) {
  const [state, action, pending] = useActionState<QuickActionState, FormData>(changeStatus.bind(null, id), undefined);
  return (
    <form action={action} className="grid gap-3">
      <SelectField name="status" label="Ubah status" defaultValue={status} options={STATUSES} key={status} />
      <Button type="submit" disabled={pending}>
        {pending ? 'Menyimpan…' : 'Simpan status'}
      </Button>
      {state?.error && (
        <Alert tone="error" role="alert" title="Status tidak bisa diubah">
          {state.error}
        </Alert>
      )}
    </form>
  );
}

const OUTLINE_DANGER =
  'rounded-control border-field bg-surface text-error-ink hover:bg-surface-2 inline-flex min-h-12 w-full items-center justify-center border px-5 font-semibold';

/** Menghapus lamaran lewat dialog konfirmasi. */
export function DeleteApplication({ id, label }: { id: string; label: string }) {
  return (
    <DialogTrigger>
      <AriaButton className={OUTLINE_DANGER}>Hapus lamaran</AriaButton>
      <ModalOverlay
        isDismissable
        className="bg-backdrop fixed inset-0 z-50 grid place-items-center p-5 data-[entering]:animate-[fade-in_150ms_ease-out]"
      >
        <Modal className="rounded-card border-line bg-surface shadow-overlay w-full max-w-md border">
          <Dialog role="alertdialog" className="grid gap-3 p-6 outline-none">
            {({ close }) => (
              <>
                <Heading slot="title" className="text-xl font-semibold">
                  Hapus lamaran ini?
                </Heading>
                <p>
                  Lamaran <strong>{label}</strong> beserta riwayat statusnya akan dihapus permanen. Tindakan ini tidak
                  bisa dibatalkan.
                </p>
                <form action={removeApplication.bind(null, id)} className="mt-3 flex flex-wrap justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={close} autoFocus>
                    Batal
                  </Button>
                  <Button type="submit" variant="danger">
                    Ya, hapus permanen
                  </Button>
                </form>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
