# Bestehende Reports, Budgets und weiterverrechnete Ausgaben

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 05, 06, 08
Map: ../map.md

## Question

Welcher Betrag einer Ausgabe zählt im bestehenden Report (`docs/reports.md`, „Billable expenses“, „Own costs“, CSV), im Budget (`docs/budgets.md`, „Include billable expenses“) und wenn eine billable Ausgabe auf eine Rechnung übernommen wird (`docs/invoicing.md`)? Heute rechnen alle mit `amountMinor` ohne Steuerbezug.

Vorschläge, die sich aus dem Bisherigen ergeben:
- Länderunabhängig: Der Kern kennt brutto und Steuerbetrag ([Datenmodell](05-datenmodell-einnahme-ausgabe.md)). Report und Budget zeigen netto, wenn die Vorsteuer abziehbar ist, sonst brutto (also beim Kleinunternehmer und bei `none` brutto wie heute). Welche Vorsteuer abziehbar ist, sagt der `TaxService`; die Regel läuft im Backend.
- Weiterverrechnung: Die Rechnungsposition übernimmt denselben Betrag (netto bei abziehbarer Vorsteuer), die Steuer der Rechnung kommt aus deren Steuerart.
- Ausgaben ohne Project erscheinen in Project-Reports nicht und zählen nie zu Budgets; der Report zeigt sie nur in der Gesamtsicht ohne Project-Filter (oder gar nicht, weil das die E/A-Reports leisten).
- Betrieblicher Anteil und Abzugsfähigkeit wirken nicht auf Report, Budget und Weiterverrechnung (das sind Steuerfragen).

Offen:
- Bestätigung der Regeln oben, insbesondere „netto bei abziehbarer Vorsteuer“ vs. immer brutto.
- Neue Spalten in der Report-CSV (netto, Steuer, Kategorie)?
- Bereits abgerechnete (gesperrte) Ausgaben aus der Migration bleiben brutto ([Migration](08-migration-bestand.md)): ändert sich ihr Report-Betrag?
