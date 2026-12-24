# Migration bestehender Ausgaben und bezahlter Rechnungen

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 05, 06
Map: ../map.md

## Question

Wie kommen bestehende Daten in das neue Modell?

- Bestehende Ausgaben haben nur `amountMinor` ohne Steuerbezug: als brutto mit Satz „unbekannt“, mit Default-Kategorie, oder muss der User nacherfassen?
- Bereits bezahlte Rechnungen (`paidOn` gesetzt): bekommen sie rückwirkend ihre Einnahme?
- Welche Jahre gelten als vollständig für die EAR, wenn Dreck mitten im Jahr eingeführt wurde?
- Aus [Steuereinstellungen](04-steuereinstellungen.md): Welche Steuerart und welches Leistungsdatum bekommen bestehende Rechnungen und Angebote (aus `taxBasisPoints`, `periodTo`/`issueDate`)? Welches Wirtschaftsjahr mit welchen Einstellungen wird für bestehende Jahre angelegt? Wohin migriert `defaultTaxBasisPoints`?
- Aus [Datenmodell](05-datenmodell-einnahme-ausgabe.md): `amountMinor` → `grossMinor`; welche Werte für `taxMinor`, Satz, Steuerart, Kategorie, Betrieblicher Anteil, Abzugsfähigkeit? `date` → Zahlungsdatum? Bezahlte Rechnungen → `incomes` mit Snapshot?
- Aus [Interface des TaxService](06-taxservice-interface.md): Bestehende Instanzen bekommen Land `none` (generischer Service); `defaultTaxBasisPoints` wird Wirtschaftsjahr-Einstellung „Standard-Steuersatz“ der bestehenden Jahre. Welche Steuerart (`standard`) bekommen bestehende Rechnungen/Angebote im generischen Service?
