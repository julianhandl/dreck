# Land pro Wirtschaftsjahr, nicht pro Instanz

Welcher `TaxService` eine Einnahme, Ausgabe, Rechnung oder einen Report prüft, bestimmt das Land des Wirtschaftsjahres (`fiscal_years.country`, `none | AT`), nicht eine Einstellung der Instanz. So bleiben Jahre, die vor der Steuerauswertung mit `none` erfasst wurden, unangetastet, wenn ein späteres Jahr auf AT wechselt: keine Issues für Altjahre, keine Kennzeichnung „vollständig erfasst“ nötig. Ein neues Jahr kopiert das Land des Vorjahres; ein Wechsel weg von AT ist je Jahr gesperrt, sobald Datensätze des Jahres AT-Codes tragen.

## Considered Options

- **Land pro Instanz, gilt für alle Jahre:** einfacher, aber Altjahre zeigen nach dem Wechsel Issues, und Dreck müsste wissen, welche Jahre vollständig sind.
- **Instanz-Land plus „Steuerauswertung ab Jahr“:** faktisch ein Land pro Jahr, nur versteckt.

## Consequences

- Regeln über eine Jahresgrenze haben zwei mögliche Services. Entschieden: Einnahme/Ausgabe prüft der Service des Zahlungsjahres, Rechnung/Angebot der des Leistungsjahres, Anlagegut beim Schreiben der des aktuellen Jahres. Die 15-Tage-Regel verschiebt nie in ein Jahr mit anderem Land.
- Codes eines anderen Services (z. B. `standard` auf einer Rechnung aus einem `none`-Jahr, bezahlt in einem AT-Jahr) sind auch auf gesperrten Datensätzen neu zuordenbar, nur der Code.

Herkunft: `.scratch/einnahmen-ausgaben-rechnung/issues/08-migration-bestand.md`.
