// PROTOTYP (wegwerfbar): Variante D, Zeitleiste aus B mit Kennzahl-Liste aus C.
import { type ReactElement, useState } from 'react';
import { FormReport } from './FormReport';
import { periodsFor } from './fake-evaluate';
import type { VariantProps } from './shared';
import { TimelineFrame } from './TimelineFrame';

/**
 * Variante D: Jahres-Zeitleiste als Navigation, darunter der Report als Kennzahl-Liste.
 * @example <VariantD {...props} />
 */
export function VariantD(props: VariantProps): ReactElement {
  const { scenario, year, marked } = props;
  const [selected, setSelected] = useState(`u30-${year}-${year === 2026 ? 3 : 4}`);
  const [openLine, setOpenLine] = useState('');
  const period = periodsFor(year, scenario, marked).find((p) => p.key === selected);

  function handleSelect(key: string): void {
    setSelected(key);
    setOpenLine('');
  }

  return (
    <TimelineFrame {...props} selected={selected} onSelect={handleSelect}>
      {period && (
        <div className="flex min-w-0 flex-col gap-4">
          <FormReport {...props} period={period} openLine={openLine} onOpenLine={setOpenLine} />
        </div>
      )}
    </TimelineFrame>
  );
}
