'use client';

import { Label, Meter } from 'react-aria-components';
import { cx } from './ui';

// Meter React Aria (role="meter"), supaya nilainya ikut dibacakan pembaca layar.

export function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  if (!Number.isFinite(limit)) {
    return (
      <div className="grid gap-1">
        <span className="font-semibold">{label}</span>
        <span className="tabular">{used} (tanpa batas)</span>
      </div>
    );
  }
  const ratio = Math.min(1, used / limit);
  return (
    <Meter value={Math.min(used, limit)} maxValue={limit} valueLabel={`${used} dari ${limit}`} className="grid gap-2">
      {({ valueText }) => (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Label className="font-semibold">{label}</Label>
            <span className="tabular">{valueText}</span>
          </div>
          <div className="bg-surface-2 h-2.5 overflow-hidden rounded-full">
            <div
              className={cx('h-full', ratio >= 1 ? 'bg-error' : ratio >= 0.8 ? 'bg-warning' : 'bg-primary')}
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </>
      )}
    </Meter>
  );
}

export function ScoreMeter({ score, barClassName }: { score: number; barClassName: string }) {
  return (
    <Meter value={score} aria-label="Skor kecocokan" valueLabel={`${score} dari 100`} className="block">
      <div className="bg-surface-2 h-3 overflow-hidden rounded-full">
        <div className={cx('h-full', barClassName)} style={{ width: `${score}%` }} />
      </div>
    </Meter>
  );
}
