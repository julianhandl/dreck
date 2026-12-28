# Interface des TaxService

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 01, 02, 05
Map: ../map.md

## Question

Wie sieht das länderunabhängige `TaxService`-Interface aus, das die AT-Implementierung erfüllt?

- Was liefert es für die Eingabe (Kategorien, Steuersätze, Steuerarten, Defaults, Validierungsregeln) und was für die Auswertung (EAR/E1a, U30 pro Zeitraum, U1)?
- Eingabeform: bekommt es rohe Einnahmen/Ausgaben/Anlagegüter + Jahres-Einstellungen und rechnet alles selbst, oder vorab aggregierte Summen?
- Ausgabeform: generische Liste von Kennzahlen (Nummer, Label, Betrag) für Bildschirm und CSV, damit UI und Export länderunabhängig bleiben?
- Wo läuft es (Backend), wie wird das Land gewählt, wie wird es getestet (Fixtures mit erwarteten Kennzahlen)?
- Aus [Steuereinstellungen](04-steuereinstellungen.md): Der Service definiert zur Laufzeit die Einstellungen je Wirtschaftsjahr (Schema, Defaults, Speicherform im Kern, z. B. JSON), den Steuerart-Vorschlag (Customer, Leistungsdatum, Wirtschaftsjahr → Steuerart, Satz, Steuerhinweis, Warnungen), Warnungen zu Umsatzgrenzen und die Default-Steuerhinweise.
- Aus [Datenmodell](05-datenmodell-einnahme-ausgabe.md): Jahreszuordnung inkl. 15-Tage-Regel (Kategorie + Leistungsdatum), „braucht Leistungsdatum“ je Steuerart/Kategorie, Abzugsfähigkeits-Default je Kategorie, Kategorie gilt für Einnahme oder Ausgabe, fachliche Validierung (Fehler vs. Warnung), Steuer-Vorschlag aus brutto/netto + Satz, AfA-Berechnung je Jahr aus `assets`, Behandlung unbekannter Codes.
- Skill `codebase-design` laden (tiefes Modul, wenig Interface).

## Answer

Entschieden im Grilling am 2026-12-21.

**Ort und Reinheit**
- Alles in `packages/shared/src/tax/`, zwei Einstiege:
  - `@dreck/shared/tax-amounts` (`amounts.ts`): länderunabhängige Arithmetik netto ↔ brutto ↔ Steuerbetrag aus Satz. Frontend und Backend.
  - `@dreck/shared/tax` (`index.ts`, `generic/`, `at/`, API-Typen): der `TaxService`. **Nur Backend.** Ein Test schlägt fehl, wenn `packages/frontend/src` `@dreck/shared/tax` importiert; so landet keine Steuerlogik im Bundle.
- Rein: keine I/O, keine Uhr, kein `process.env`, kein Modulzustand; `today` und `lang` kommen über `Context`. Regel per Test/biome (keine `bun:*`/`node:*`-Imports in `tax/`).
- Steuerrecht ist im Service hart codiert (Kategorien, Sätze, Kennzahlen); das Backend lädt Daten und arbeitet über das Interface.

**Interface**

```ts
type Country = 'none' | 'AT';
const taxServices: Record<Country, TaxService>;

interface TaxService {
  catalog(year: number, lang: Language): Catalog;          // Kategorien, Steuerarten, Wirtschaftsjahr-Felder, Reports, Texte
  assess(draft: Draft, ctx: Context): Assessment;          // Feldzustände, Optionen, Vorschläge, Issues
  evaluate(report: ReportRequest, data: TaxData, ctx: Context): ReportResult;
}

type Draft = { kind: 'expense' | 'income' | 'asset' | 'document' | 'fiscalYear'; values: … }; // diskriminierte Union
type Context = { fiscalYear: FiscalYear; today: string; lang: Language };
type Assessment = {
  fields: Record<string, { state: 'hidden' | 'optional' | 'required'; suggestion?: unknown; options?: Option[] }>;
  issues: Issue[];
};
type Option = { value: string; label: string; hint?: string };   // hint: wann wählen
type Issue = {
  code: string;                 // stabil, maschinenlesbar
  severity: 'error' | 'warning';
  field?: string;
  message: string;              // was falsch ist, in der Sprache des Users
  resolution: string;           // wie beheben, Pflicht, nie leer
  fix?: { field: string; value: unknown }[];  // optionale Korrektur für UI-Button und Agent
};
type ReportResult = {
  sections: { title: string; lines: { code: string; label: string; amountMinor?: number; value?: string; sourceIds: SourceId[] }[] }[];
  issues: Issue[];
};
```

- `assess` ist ein Einstieg und routet intern auf getrennte Methoden je `kind`.
- Intern, nicht exportiert: Jahreszuordnung inkl. 15-Tage-Regel, AfA, Gültigkeit von Sätzen, Kennzahl-Zuordnung, Brutto-/Nettosystem, Validierung je Kategorie (mit `if`/`switch` für jahresabhängige Änderungen). Codes werden nie entfernt, nur „nicht mehr wählbar“.

**Felder: Kern fix, Service steuert**
- Der Kern hat eine feste Menge länderunabhängiger Felder (Beträge, Steuerbetrag, Zahlungs-/Leistungsdatum, Betrieblicher Anteil, Abzugsfähigkeit, Kategorie, Steuerart, Project …). Der Service liefert je Feld Zustand, Vorschlag und Optionen; keine `suggestX`-Methoden. Ein Land ohne Privat-/Betriebsaufteilung setzt das Feld `hidden`, der Kern behält den Default. Ein wirklich neues Feld eines Landes ist eine bewusste Kernänderung.
- Vorschläge überschreiben nie: Das Formular übernimmt sie nur in unberührte bzw. zurückgesetzte Felder; das Backend schreibt keine Vorschläge, es validiert nur.
- Select-Optionen (Kategorien nach Richtung und Jahr, Steuerarten mit Sätzen) kommen aus `assess`; das Frontend filtert nicht. `catalog` bleibt für Labels gespeicherter Codes in Listen, die Report-Liste und die Wirtschaftsjahr-Deskriptoren.
- Wirtschaftsjahr-Einstellungen: Tabelle `fiscal_years(year, settings JSON)`, Service liefert zod-Schema + Deskriptoren (`select | boolean | date`); generischer Renderer, Sichtbarkeit über `assess` (`fiscalYear`).
- Texte (Kategorien, Steuerarten, Kennzahlen, Steuerhinweise, Issues) gehören dem Service je `Language`, nicht `i18n/`.

**Formular und Schreiben**
- Das Formular ist backend-getrieben: `POST` auf einen Assess-Endpoint bei strukturellen Änderungen (Kategorie, Steuerart, Datum, Customer, Anlagegut-Schalter; Datum debounced) und vor dem Speichern. Betragstippen rechnet nur lokal mit `tax-amounts` und dem von `assess` gelieferten Satz.
- Jeder Schreibvorgang (Einnahme, Ausgabe, Anlagegut, Rechnung, Angebot, Wirtschaftsjahr) läuft im Backend durch `assess` und prüft die Arithmetik erneut. `error` → 422 mit Issues (gleiche Form wie live), Warnungen gehen durch und kommen in der Antwort mit.
- Jedes Issue sagt, wie es zu beheben ist (`resolution` Pflicht). Die Form ist bewusst agententauglich (spätere MCP).

**Reports**
- `evaluate` bekommt Rohzeilen: Einnahmen, Ausgaben, Anlagegüter, Wirtschaftsjahre, Rechnungen (Gesendet/Bezahlt, für die Kleinunternehmergrenze nach Leistungsdatum); das Backend lädt Zeitraum ±1 Jahr, Anlagegüter vollständig.
- Der Service deklariert seine Reports im `catalog` mit Periodentyp `year | quarter | month` (AT: `e1a`, `u30`, `u1`); Bildschirm und CSV rendern die generischen Sections/Lines ohne Länderwissen; `sourceIds` für Drill-down und Quellenspalte.
- Jahresweite Warnungen (55.000/60.500 €, unbekannte Codes, fehlende Kategorien) kommen aus `evaluate`; das Backend führt den betroffenen Jahresreport nach Schreibvorgängen aus und gibt die Issues mit.

**Länder**
- `country` ist Pflicht und nur aus `taxServices` wählbar. Neben `AT` gibt es den **generischen Service** `none` („Ohne Steuerauswertung“): heutiges Verhalten, Ausgabe nur Betrag (Steuerfelder `hidden`), Rechnung/Angebot mit Steuerart `standard` und freiem Satz, Wirtschaftsjahr-Einstellung „Standard-Steuersatz“ als Vorschlag, keine Reports. Default in Onboarding und Migration.
- Wechsel `none → AT` erlaubt; Ausgaben ohne Kategorie erscheinen danach als `evaluate`-Issues. Wechsel weg von `AT` gesperrt, sobald AT-Codes gespeichert sind.

**Tests**
- In `shared` mit `bun test`, nur über das Interface, ohne Seiteneffekte. `tax/at/` enthält Fixture-Tests ganzer Szenarien (Rohzeilen → `evaluate` → erwartete E1a/U30/U1-Kennzahlen), z. B. Kleinunternehmerjahr, Reverse Charge Dezember/Zahlung Jänner, Bewirtung 50 %, Laptop mit Halbjahres-AfA, SVS am 10. Jänner. Ein Test prüft, dass jedes Issue eine `resolution` hat. Vor Release mindestens ein Szenario gegen eine echte UVA/E1a vom Steuerberater prüfen.

**Weitergereicht:** Land `none` und „Standard-Steuersatz“ aus `defaultTaxBasisPoints` → [Migration bestehender Ausgaben und bezahlter Rechnungen](08-migration-bestand.md). Formular-Verhalten mit `assess`-Roundtrip und lokaler Arithmetik → [Prototyp: Formular für Ausgaben und Einnahmen](07-ausgaben-formular-prototyp.md). MCP → Out of scope.

**Korrektur 2026-12-26** durch [Migration bestehender Ausgaben und bezahlter Rechnungen](08-migration-bestand.md): Das Land gehört zum Wirtschaftsjahr, nicht zur Instanz. `taxServices[fiscalYear.country]` wählt den Service; die Sperre „weg von AT“ gilt je Jahr. Default `none` bleibt für Onboarding und Migration.

**Korrektur 2026-12-27** durch [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md): `catalog` liefert je Wirtschaftsjahr zusätzlich die **Meldungen** (Code, Label, Zeitraum; abhängig von den Jahres-Einstellungen). `assess` und `evaluate` bekommen die abgegebenen Meldungen (`filings` mit `filedAt`) und liefern eine Warnung mit `resolution`, wenn der alte oder neue Zustand eines Datensatzes eine abgegebene Meldung berührt (gleiche Zuordnung wie die Reports). Gelöschte Datensätze (`deletedAt`) gibt das Backend nicht als Rohzeilen mit.
