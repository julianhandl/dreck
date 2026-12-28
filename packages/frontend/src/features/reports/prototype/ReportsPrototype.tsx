// PROTOTYP (wegwerfbar): wählt die Variante, hält den In-Memory-Zustand.
import { type ReactElement, useState } from 'react';
import { TODAY } from './fake-evaluate';
import { PrototypeSwitcher } from './PrototypeSwitcher';
import type { PrototypeParams, Variant } from './usePrototypeParams';
import { VariantA } from './VariantA';
import { VariantB } from './VariantB';
import { VariantC } from './VariantC';
import { VariantD } from './VariantD';

const COMPONENTS = { A: VariantA, B: VariantB, C: VariantC, D: VariantD };

/**
 * Rahmen der Prototyp-Varianten samt Umschaltleiste.
 * @example <ReportsPrototype params={params} />
 */
export function ReportsPrototype({
  params,
}: {
  /** URL-Schalter mit gesetzter Variante. */
  params: PrototypeParams & { variant: Variant };
}): ReactElement {
  const [marked, setMarked] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const Component = COMPONENTS[params.variant];

  function handleNotify(text: string): void {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 4000);
  }

  return (
    <div className="pb-32">
      <Component
        key={`${params.scenario}-${params.year}`}
        scenario={params.scenario}
        year={params.year}
        marked={marked}
        onYearChange={(year) => params.update({ year: String(year) })}
        onMark={(key) => setMarked((prev) => ({ ...prev, [key]: TODAY }))}
        onNotify={handleNotify}
      />
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-4 z-40 flex justify-center"
      >
        {message && (
          <p className="rounded-temp-control bg-temp-ink px-4 py-3 text-temp-surface shadow-temp-float">
            {message}
          </p>
        )}
      </div>
      <PrototypeSwitcher params={params} />
    </div>
  );
}
