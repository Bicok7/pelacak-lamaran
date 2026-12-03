'use client';

import { useSyncExternalStore } from 'react';
import { Button, Tooltip, TooltipTrigger } from 'react-aria-components';
import { Icon } from './ui';

const THEME_KEY = 'pelacak-lamaran:tema';
const CHANGE_EVENT = 'pelacak-lamaran:tema-berubah';

type Theme = 'light' | 'dark';

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

/** Tema aktif: pilihan manual (atribut data-theme) kalau ada, kalau tidak mengikuti setelan sistem. */
function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === 'light' || chosen === 'dark') return chosen;
  return darkQuery().matches ? 'dark' : 'light';
}

function subscribe(onChange: () => void) {
  const media = darkQuery();
  media.addEventListener('change', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    media.removeEventListener('change', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * Tombol ganti tema. Pilihan awal dipasang oleh skrip di <head> (lihat layout.tsx) sebelum halaman digambar,
 * jadi tidak ada kedipan tema terang saat memakai tema gelap.
 */
export function ThemeToggle() {
  // Di server tema belum diketahui; label tombol menyesuaikan setelah hydration.
  const theme = useSyncExternalStore<Theme | null>(subscribe, currentTheme, () => null);

  function toggle() {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Tanpa penyimpanan, pilihan tetap berlaku sampai halaman ditutup.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const label = theme === 'dark' ? 'Pakai tema terang' : 'Pakai tema gelap';
  return (
    <TooltipTrigger delay={400}>
      <Button
        onPress={toggle}
        aria-label={label}
        className="border-field bg-surface hover:bg-surface-2 text-ink rounded-control grid size-11 shrink-0 place-items-center border"
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </Button>
      <Tooltip
        offset={8}
        className="bg-ink text-page shadow-overlay rounded-pop z-50 px-2.5 py-1.5 text-sm font-medium"
      >
        {label}
      </Tooltip>
    </TooltipTrigger>
  );
}

/** Dijalankan sebelum React, di <head>, supaya tema pilihan pengguna langsung terpasang. */
export const themeInitScript = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;
