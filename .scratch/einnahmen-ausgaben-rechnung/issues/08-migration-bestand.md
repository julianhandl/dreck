# Migration bestehender Ausgaben und bezahlter Rechnungen

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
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

## Answer

Entschieden im Grilling am 2026-12-26. Glossar: Wirtschaftsjahr trägt sein Land.

**Rahmen:** Nur die Instanz des Users hat Bestandsdaten (Version `0.0.0`). Die Migration läuft automatisch und verlustfrei als drizzle-Migration (Backup `backup-before-*.db` läuft ohnehin), ohne Assistenten und ohne Massenbearbeitung.

**Land pro Wirtschaftsjahr (ändert die Map-Notes und [Interface des TaxService](06-taxservice-interface.md))**
- Es gibt kein Instanz-Land. Das Land steht nur am Wirtschaftsjahr (`fiscal_years.country`, `none | AT`). Ein neues Jahr kopiert Land und Einstellungen des Vorjahres; das Onboarding setzt das Land des ersten Jahres.
- Welcher Service prüft: Einnahme/Ausgabe → Jahr des Zahlungsdatums; Rechnung/Angebot → Jahr des Leistungsdatums; Anlagegut → beim Schreiben das aktuelle Wirtschaftsjahr. Die AfA eines Jahres berechnet dessen Service aus allen Anlagegütern, auch aus nacherfassten mit Inbetriebnahme in einem `none`-Jahr. Wechselt ein Datum in ein Jahr mit anderem Land, wird neu geprüft; fremde Codes siehe unten.
- Jahresübergreifende Zuordnung (15-Tage-Regel) entscheidet der Service des Zahlungsjahres; in ein Jahr mit anderem Land wird nicht verschoben. Der Datensatz bleibt im Zahlungsjahr, `evaluate` warnt mit `resolution`.
- Land ändern: `none → AT` immer erlaubt; weg von AT gesperrt, sobald Datensätze des Jahres AT-Codes tragen. Ein anderes Land als im Vorjahr ist erlaubt, mit Warnung (ohne Sperre).
- Ob ein Jahr vollständig erfasst ist, verfolgt Dreck nicht: der User setzt das Land der Jahre, die er auswerten will.

**Settings und Wirtschaftsjahre**
- Für jedes Jahr vom frühesten Datum im Bestand bis zum aktuellen Jahr entsteht ein Wirtschaftsjahr mit `country = 'none'` und `{ standardRate: defaultTaxBasisPoints }`; danach entfällt `defaultTaxBasisPoints`. Kein Banner „bitte prüfen“ für migrierte Jahre.

**Ausgaben**
- `amountMinor` → `grossMinor`, `taxMinor = 0`; Satz, Steuerart, Kategorie `null` (im Kern nullable, `none` setzt sie nie); Betrieblicher Anteil und Abzugsfähigkeit 100 %; `date` → Zahlungsdatum; Leistungsdatum `null`; Project, Billable, `invoiceItemId` unverändert; kein Beleg, keine Belegnummer.

**Bezahlte Rechnungen → Einnahmen**
- Jede Rechnung mit `paidOn` bekommt rückwirkend ihre Einnahme als Snapshot: brutto = `totalMinor`, Steuer = `taxMinor` (gleiche Rundung wie `invoiceTotals`, per Test SQL gegen TS geprüft), Satz = `taxBasisPoints`, Steuerart `standard`, Kategorie `null`, Zahlungsdatum = `paidOn`, `customerId`, Beschreibung „Rechnung {number}“.

**Rechnungen, Angebote, Customers**
- Steuerart `standard`, Satz = `taxBasisPoints`, `taxNote = null`; Leistungsdatum = `periodTo ?? issueDate` (Angebote: `issueDate`). Dass alte Rechnungen ohne Leistungszeitraum danach eine Zeile „Leistungsdatum“ drucken, wird in Kauf genommen: das gesendete PDF ist das Original.
- Customer: `country`, `isBusiness`, `vatId` nullable, migriert als `null`. Unter AT warnt `assess` bei unvollständigem Customer, statt zu raten. Neue Customers: Land vorbelegt mit dem Land des aktuellen Wirtschaftsjahres, bei `none` leer.

**Fremde Codes auf gesperrten Datensätzen**
- Die Kategorie einer Rechnungs-Einnahme bleibt immer editierbar; gesperrt sind Betrag, Steuer, Satz, Datum, Verknüpfung.
- Die Steuerart eines gesendeten Dokuments und seiner Einnahme ist neu zuordenbar, nur wenn ihr Code dem prüfenden Service unbekannt ist; nur der Code ändert sich. AT liefert dazu ein `evaluate`-Issue mit `fix`: Satz > 0 → steuerpflichtig mit diesem Satz; Satz 0 → Vorschlag aus Customer und Wirtschaftsjahr. Kein Assistent beim Wechsel.

ADR: [Land pro Wirtschaftsjahr, nicht pro Instanz](../../../docs/adr/0001-land-pro-wirtschaftsjahr.md).
