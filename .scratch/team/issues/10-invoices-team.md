# Rechnungen im Team

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 06
Parent: [Team-Setup](../map.md)

## Question

Wie übernimmt eine Rechnung erfasste Zeit mehrerer User? Bekommt der Import (heute: alle Projects oder eins, Zeitraum, Gruppierung pro Project und Hourly Rate / Task / Beschreibung / Time Entry, siehe `docs/invoicing.md`) einen Filter oder eine Gruppierung nach User, steht der Name des Users in der Position, und wie teilen Rates pro User (siehe [Hourly Rate pro User](06-hourly-rate-per-user.md)) die Positionen auf?

## Vorgaben aus [Time Entries im Team](05-time-entries-team.md)

- Time Entries deaktivierter User bleiben abrechenbar.
- Laufende Timer werden wie heute nicht importiert.

## Vorgaben aus [Hourly Rate pro User](06-hourly-rate-per-user.md)

- Rates pro User gibt es nur im Project: Zelle User × Task, sonst eigene Rate des Tasks, sonst Project-Rate des Users, sonst Rate des Projects. Ein Project kann also für denselben Task mehrere Rates haben, je eine pro User. Das betrifft die heutige Gruppierung „pro Hourly Rate“.

## Answer

- **Kein Filter „User“** im Import: Abgerechnet wird immer die Zeit aller User, auch deaktivierter; laufende Timer wie heute nicht.
- **Kein User in den Positionen:** kein Name in der Beschreibung, keine Aufteilung pro User. Wer wissen will, wessen Zeit in einer Position steckt, nutzt den Report mit Filter „User“; die Position im Entwurf zeigt es nicht.
- **Standard unverändert:** Der Schlüssel von `draftItems` (`packages/shared/src/invoice/invoice-items.ts`, `[projectId, taskId?, hourlyRateMinor, text]`) trennt weiter nach Rate. Rates pro User ergeben eigene Positionen mit gleicher Beschreibung und anderem Einzelpreis, wie heute nach einer Änderung der Project-Rate ohne „Übernehmen“. `docs/invoicing.md` bekommt dazu einen Satz.
- **Option „Rates zusammenfassen“** im Import-Formular, Default aus, API `import.mergeRates: boolean` (Default `false`). Ist sie an, fällt die Rate aus dem Schlüssel. Das gilt für jeden Rate-Unterschied, nicht nur für Rates pro User, weil Dreck die Herkunft einer Rate am Time Entry nicht speichert.
- **Pauschale nur für gemischte Gruppen:** Eine Gruppe mit mehr als einer Rate wird Menge 1,00 mit der exakten Summe als Einzelpreis, die Stunden stehen im Stundenformat vor dem Zeitraum: „Web, 15:00 h (…)“, „Web – Design, 15:00 h (…)“, „Web – Design: Wireframes, 15:00 h (…)“. Gruppen mit einer Rate bleiben Stunden × Rate. Grund: centgenau ohne Schema- oder Formeländerung (Position hat nur `description`, `quantityHundredths`, `unitPriceMinor` in `packages/backend/src/features/invoices/invoices.table.ts`). Verworfen: Mischpreis auf Cent gerundet (bis 0,5 Cent Abweichung pro Stunde) und eine neue Spalte „fester Betrag“.
- **Sichtbarkeit:** Die Checkbox erscheint nur, wenn sie die Live-Vorschau (`draftItems` in `packages/frontend/src/features/invoices/useNewInvoice.ts`) verändert, also bei mindestens zwei Positionen, die sich nur in der Rate unterscheiden. Bei „pro Time Entry“ nie.
- Ausgaben bleiben eine Position pro Ausgabe. Kein neuer Begriff im GLOSSARY.
