'use client';

import { parseDate } from '@internationalized/date';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  I18nProvider,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
  Text,
} from 'react-aria-components';
import { cx } from './ui';

const CONTROL =
  'w-full min-h-12 rounded-control border border-field bg-surface px-3.5 py-2.5 text-ink hover:border-muted aria-[invalid=true]:border-2 aria-[invalid=true]:border-error';

const POPOVER = 'rounded-pop border-line bg-surface shadow-overlay z-50 border outline-none';

type FieldProps = {
  name: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
};

function LabelText({ label, optional }: { label: ReactNode; optional?: boolean }) {
  return (
    <>
      {label}
      {optional && <span className="text-muted font-normal"> (opsional)</span>}
    </>
  );
}

function FieldShell({ name, label, error, hint, optional, children }: FieldProps & { children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={`f-${name}`} className="font-semibold">
        <LabelText label={label} optional={optional} />
      </label>
      {children}
      {error ? (
        <p id={`f-${name}-msg`} className="text-error-ink font-semibold">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`f-${name}-msg`} className="text-muted text-[0.9375rem]">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function controlProps(name: string, error?: string, hint?: ReactNode) {
  return {
    id: `f-${name}`,
    name,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? `f-${name}-msg` : undefined,
  };
}

/** Pesan bantuan atau kesalahan di bawah komponen React Aria (slot description / errorMessage). */
function HelpText({ error, hint }: { error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <Text slot="errorMessage" className="text-error-ink font-semibold">
        {error}
      </Text>
    );
  }
  return hint ? (
    <Text slot="description" className="text-muted text-[0.9375rem]">
      {hint}
    </Text>
  ) : null;
}

export function TextField({
  name,
  label,
  error,
  hint,
  optional,
  className,
  ...input
}: FieldProps & ComponentProps<'input'>) {
  return (
    <FieldShell name={name} label={label} error={error} hint={hint} optional={optional}>
      <input className={cx(CONTROL, className)} {...controlProps(name, error, hint)} {...input} />
    </FieldShell>
  );
}

// React Aria tidak menerima kunci kosong; pilihan "kosong" diberi kunci pengganti, lalu dikirim sebagai ''.
const EMPTY = '__kosong__';

/**
 * Daftar pilihan dari React Aria (Select). Nilainya dikirim lewat input tersembunyi biasa, jadi tetap
 * jalan di form server action maupun form GET tanpa JavaScript tambahan.
 */
export function SelectField({
  name,
  label,
  error,
  hint,
  optional,
  options,
  defaultValue,
}: FieldProps & { options: { value: string; label: string }[]; defaultValue?: string }) {
  const toKey = (v: string) => (v === '' ? EMPTY : v);
  const [value, setValue] = useState(() => toKey(defaultValue ?? options[0]?.value ?? ''));
  const items = options.map((o) => ({ id: toKey(o.value), label: o.label }));

  return (
    <Select
      id={`f-${name}`}
      className="grid content-start gap-1.5"
      value={value}
      onChange={(key) => key != null && setValue(String(key))}
      isInvalid={Boolean(error)}
    >
      <Label className="font-semibold">
        <LabelText label={label} optional={optional} />
      </Label>
      <Button
        className={cx(
          CONTROL,
          'data-[pressed]:bg-surface-2 flex items-center justify-between gap-3 text-left',
          error && 'border-error border-2',
        )}
      >
        <SelectValue className="truncate" />
        <ChevronDown size={18} strokeWidth={1.9} aria-hidden="true" className="text-muted shrink-0" />
      </Button>
      <HelpText error={error} hint={hint} />
      <Popover offset={6} className={cx(POPOVER, 'max-h-80 min-w-(--trigger-width) overflow-auto')}>
        <ListBox items={items} className="p-1.5 outline-none">
          {(item) => (
            <ListBoxItem
              id={item.id}
              textValue={item.label}
              className="rounded-tag data-[focused]:bg-surface-2 data-[selected]:text-primary flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-2 outline-none data-[focus-visible]:outline-2 data-[focus-visible]:-outline-offset-2 data-[selected]:font-semibold"
            >
              {({ isSelected }) => (
                <>
                  {item.label}
                  {isSelected && <Check size={18} strokeWidth={1.9} aria-hidden="true" />}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
      <input type="hidden" name={name} value={value === EMPTY ? '' : value} />
    </Select>
  );
}

const CALENDAR_BUTTON =
  'rounded-control border-line bg-surface text-ink hover:bg-surface-2 grid size-11 place-items-center border';

/**
 * Tanggal dengan kalender (React Aria DatePicker). Ditampilkan dalam format Indonesia (hh/bb/tttt),
 * dikirim ke server sebagai YYYY-MM-DD lewat input tersembunyi yang dibuat React Aria.
 */
export function DateField({
  name,
  label,
  error,
  hint,
  optional,
  defaultValue,
  isRequired,
}: FieldProps & { defaultValue?: string; isRequired?: boolean }) {
  return (
    <I18nProvider locale="id-ID">
      <DatePicker
        id={`f-${name}`}
        name={name}
        className="grid content-start gap-1.5"
        defaultValue={defaultValue ? parseDate(defaultValue) : null}
        isInvalid={Boolean(error)}
        isRequired={isRequired}
        // Pemeriksaan dilakukan server; tanpa ini browser memblokir kirim dengan pesan berbahasa sistem.
        validationBehavior="aria"
      >
        <Label className="font-semibold">
          <LabelText label={label} optional={optional} />
        </Label>
        <Group
          className={cx(
            'rounded-control border-field bg-surface hover:border-muted data-[focus-within]:border-primary data-[focus-within]:outline-primary flex min-h-12 items-center border pl-3.5 data-[focus-within]:outline-3',
            error && 'border-error border-2',
          )}
        >
          <DateInput className="tabular flex flex-1">
            {(segment) => (
              <DateSegment
                segment={segment}
                className="data-[focused]:bg-primary data-[focused]:text-on-primary data-[placeholder]:text-muted data-[type=literal]:text-muted rounded-tag px-0.5 outline-none"
              />
            )}
          </DateInput>
          <Button
            aria-label="Buka kalender"
            className="border-line text-muted grid min-h-12 w-11 place-items-center self-stretch border-l"
          >
            <CalendarDays size={20} strokeWidth={1.9} aria-hidden="true" />
          </Button>
        </Group>
        <HelpText error={error} hint={hint} />
        <Popover offset={6} className={POPOVER}>
          <Dialog aria-label="Kalender" className="p-4 outline-none">
            <Calendar>
              <header className="mb-2 flex items-center justify-between gap-2">
                <Button slot="previous" aria-label="Bulan sebelumnya" className={CALENDAR_BUTTON}>
                  <ChevronLeft size={20} strokeWidth={1.9} aria-hidden="true" />
                </Button>
                <Heading className="text-base font-semibold" />
                <Button slot="next" aria-label="Bulan berikutnya" className={CALENDAR_BUTTON}>
                  <ChevronRight size={20} strokeWidth={1.9} aria-hidden="true" />
                </Button>
              </header>
              <CalendarGrid className="[&_th]:text-muted border-collapse [&_th]:pb-2 [&_th]:text-[0.8125rem] [&_th]:font-semibold">
                {(day) => (
                  <CalendarCell
                    date={day}
                    className="rounded-tag tabular data-[hovered]:bg-surface-2 data-[selected]:bg-primary data-[selected]:text-on-primary grid size-10 cursor-pointer place-items-center outline-none data-[focus-visible]:outline-2 data-[outside-month]:hidden data-[selected]:font-semibold"
                  />
                )}
              </CalendarGrid>
            </Calendar>
          </Dialog>
        </Popover>
      </DatePicker>
    </I18nProvider>
  );
}

export function TextAreaField({
  name,
  label,
  error,
  hint,
  optional,
  ...textarea
}: FieldProps & ComponentProps<'textarea'>) {
  return (
    <FieldShell name={name} label={label} error={error} hint={hint} optional={optional}>
      <textarea
        className={cx(CONTROL, 'min-h-40 leading-relaxed')}
        {...controlProps(name, error, hint)}
        {...textarea}
      />
    </FieldShell>
  );
}

/** Ringkasan kesalahan di atas form, supaya pembaca layar langsung tahu ada yang perlu diperbaiki. */
export function FormErrorSummary({ errors }: { errors?: Record<string, string> }) {
  const list = Object.entries(errors ?? {});
  if (list.length === 0) return null;
  return (
    <div role="alert" className="bg-surface border-error mb-6 border px-5 py-4">
      <p className="text-error-ink font-bold">Periksa kembali isian berikut:</p>
      <ul className="mt-1 list-disc pl-5">
        {list.map(([key, msg]) => (
          <li key={key}>
            {key === '_form' ? (
              msg
            ) : (
              <a href={`#f-${key}`} className="text-ink">
                {msg}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
