Label: wayfinder:map

# Map: Einnahmen-Ausgaben-Rechnung (Österreich)

## Destination

Eine umsetzbare Spec, mit der Dreck für Österreich eine vollständige Einnahmen-Ausgaben-Rechnung (Einkommensteuer, E1a) sowie Umsatzsteuer-Voranmeldung (U30) und -Jahreserklärung (U1) vorbereitet: erweitertes Datenmodell für Einnahmen und Ausgaben, ein länderunabhängiges `TaxService`-Interface mit AT-Implementierung, Belegablage und UI.

## Notes

- Domäne: Steuerrecht AT, Solo-Selbstständige. Vokabular in `GLOSSARY.md` (Einnahme, Ausgabe, Kategorie, Betrieblicher Anteil, Anlagegut, Beleg).
- Grilling-Tickets: Skills `grilling` und `domain-modeling`; Interface-Fragen zusätzlich `codebase-design`.
- Steuerrecht nie aus Trainingsdaten: Fakten stehen in den Research-Tickets, sonst nachrecherchieren (BMF, USP, RIS).
- Gesetzte Rahmen (Charting-Session 2026-12-17):
  - Eingabe ist länderunabhängig; Kategorien, Sätze und Berechnung liefert der `TaxService` des Landes.
  - `TaxService` läuft nur im Backend; Formulare sind backend-getrieben. Interface und Fehler müssen von Agenten nutzbar sein (spätere MCP): Optionen mit Hinweis, jedes Issue mit Lösung.
  - Land pro Wirtschaftsjahr (geändert in [Migration bestehender Ausgaben und bezahlter Rechnungen](issues/08-migration-bestand.md), vorher pro Instanz); Methode, Kleinunternehmer-Status und Voranmeldungszeitraum pro Wirtschaftsjahr.
  - Ausgaben haben optional ein Project; Project-Auswertungen bleiben.
  - Einnahme ist ein neues Konzept für alle Zuflüsse; „als bezahlt markieren“ erzeugt die Einnahme einer Rechnung (gesperrt, verknüpft). Es zählt das Zahlungsdatum.
  - Betrag brutto oder netto eingebbar, die übrigen Felder (Steuer, Betrieblicher Anteil) rechnen live mit; ein Steuersatz pro Ausgabe.
  - Anlagegüter mit AfA und Anlagenverzeichnis sind in Scope (UI als Unterpunkt von „Ausgaben“).
  - Reverse Charge und steuerfreie Auslandsleistungen sind in Scope (Steuerart neben Satz).
  - Belege im Filesystem unter dem bestehenden Volume `/data`, Ordner nach Jahr/Monat, durchnummeriert.
  - Ergebnisse: Bildschirm zum Abtippen in FinanzOnline + CSV für den Steuerberater.
  - Rechnung bekommt Steuerart und automatischen, überschreibbaren Hinweis (z. B. Kleinunternehmer); Customer bekommt UID.
- Umsetzung später per Sonnet-Sub-Agents (siehe Memory), nicht in dieser Map.

## Decisions so far

<!-- eine Zeile pro geschlossenem Ticket -->

- [Österreich: Mindestanforderungen der Einnahmen-Ausgaben-Rechnung (Einkommensteuer)](issues/01-at-einkommensteuer-ear.md): E1a-Kennzahlen 9040–9233 als Kategoriengrundlage; Zahlungsdatum maßgeblich; AfA/GWG 1.000 €; zusätzlich zur Betrieblichen Anteil eine Abzugsfähigkeit (Bewirtung 50 %); Belegschema frei.
- [Österreich: Umsatzsteuer für Solo-Selbstständige (Kleinunternehmer, UVA, Jahreserklärung)](issues/02-at-umsatzsteuer.md): Istbesteuerung (Zahlungsdatum), aber Kleinunternehmergrenze 55.000 € und Reverse Charge nach Leistungsdatum; UVA keine/vierteljährlich/monatlich nach Vorjahresumsatz; Steuerarten → U30-Kennzahlen.
- [Belegnummer und Ablage der Belege](issues/03-belegnummer-und-ablage.md): Nummer gehört zum Beleg (1..n Dateien, 1..n Einnahmen/Ausgaben), ein Zähler je Monat des Zahlungsdatums, `26-03-005-1`; Monatswechsel nummeriert um, Lücken statt Wiederverwendung; Rechnungs-Einnahmen ohne Beleg; PDF/JPEG/PNG ≤ 20 MB, Duplikat-Warnung per Hash.
- [Österreich: Lücken in Belegnummern von Eingangsbelegen](issues/09-at-belegnummer-luecken.md): Keine Pflicht zu lückenloser Belegnummerierung beim EAR (Quellen schweigen), Ticket 03 hält; aber alte Nummern historisieren, Belege 7 Jahre aufbewahren statt bei Löschen entfernen, Änderungsprotokoll empfohlen.
- [Steuereinstellungen: global vs. pro Wirtschaftsjahr, Steuerart auf der Rechnung](issues/04-steuereinstellungen.md): Regeln und Jahres-Einstellungen kommen zur Laufzeit vom `TaxService`; Wirtschaftsjahr = Kalenderjahr, vom User gepflegt, Kopie des Vorjahres; Rechnung/Angebot mit Pflicht-Leistungsdatum und Snapshot von Steuerart, Satz, Steuerhinweis; Customer mit Land, Unternehmer, UID; `defaultTaxBasisPoints` entfällt.
- [Datenmodell von Einnahme, Ausgabe und Anlagegut](issues/05-datenmodell-einnahme-ausgabe.md): brutto + Steuerbetrag gespeichert, netto berechnet; Betrieblicher Anteil und Abzugsfähigkeit (Snapshot aus Kategorie) je Ausgabe; Zahlungsdatum Pflicht, Leistungsdatum nur bei Bedarf, 15-Tage-Regel automatisch im Service; Einnahme 1:1 zur Rechnung; Anlagegut eigene Tabelle; Codes opak, Validierung Kern vs. Service.

- [Interface des TaxService](issues/06-taxservice-interface.md): reines Modul in `shared/src/tax/`, nur Backend; `catalog`/`assess`/`evaluate`; Service steuert Feldzustände, Optionen, Vorschläge; Issues mit Pflicht-`resolution` und optionalem `fix`; Reports als generische Kennzahl-Zeilen aus Rohzeilen; generischer Service `none` als Default, Wechsel weg von AT gesperrt.
- [Prototyp: Formular für Ausgaben und Einnahmen](issues/07-ausgaben-formular-prototyp.md): Variante B (Beleg links, Positionen rechts); Felder springen nie, Hinweise im Popover, Issues am Ende der Position; Brutto/Netto-Schalter, Steuer berechnet bis überschrieben; `assess` bietet nur zur Kategorie passende Steuerarten; Pflichtfelder erst beim Speichern, Regeln live; Nutzungsdauer nicht raten.
- [Österreich: Steuerarten je Kategorie, GWG-Grenze, Vorsteuer bei Bewirtung](issues/11-at-steuerarten-je-kategorie.md): Reverse Charge nur für Leistungen, Waren aus der EU = innergemeinschaftlicher Erwerb; Kleinunternehmer schulden Reverse Charge; GWG netto bei Vorsteuerabzug, sonst brutto, vor Betrieblichem Anteil; Bewirtung 50 % mit voller Vorsteuer; Restaurant Speisen 10 %, Getränke 20 %.
- [Migration bestehender Ausgaben und bezahlter Rechnungen](issues/08-migration-bestand.md): Land gehört zum Wirtschaftsjahr, Bestand wird `none`; Ausgaben brutto ohne Steuer und Kategorie; bezahlte Rechnungen bekommen ihre Einnahme als Snapshot; Rechnungen `standard` mit Leistungsdatum `periodTo ?? issueDate`; fremde Steuerart-Codes auf gesperrten Datensätzen per Issue mit `fix` neu zuordenbar.

## Not yet specified

- **Anlagenverzeichnis im Detail**: Ausscheiden (Verkauf, Entnahme, Verlust), Restbuchwert, Anlagegüter aus Vorjahren vor Dreck-Nutzung nacherfassen.
- **Zahlungsdetails von Einnahmen**: Teilzahlungen, Skonto, Bankspesen, Rücküberweisungen; ob eine Rechnung mehrere Einnahmen haben kann.
- **Report-Seiten**: Aufbau der Seiten für E1a, U1 und U30, Navigation, Zeitraumwahl, CSV-Spalten je Report. Das Interface liefert generische Sections/Lines mit `sourceIds` und Periodentyp; offen sind Darstellung, Drill-down und CSV-Format.
- **Bestehende Reports und Budgets**: wie Ausgaben ohne Project und der neue Netto-/Bruttobezug in Report und Budget einfließen (Report rechnet heute mit `amountMinor` ohne Steuerbezug).
- **Onboarding und Settings-UI**: wo Land, Wirtschaftsjahr-Einstellungen (vom `TaxService` geliefert) und Steuerhinweise gesetzt werden; wo Banner „neues Wirtschaftsjahr prüfen“ und Warnungen zur Kleinunternehmergrenze erscheinen; Steuerart-Auswahl im Rechnungsformular. Gesetzt: Land `none | AT` des ersten Wirtschaftsjahres im Onboarding (Default `none`), danach je Jahr änderbar (Sperre weg von AT, Warnung bei Abweichung vom Vorjahr); Wirtschaftsjahr-Felder über generischen Renderer; offen ist, wo `evaluate`-Issues nach dem Schreiben erscheinen.
- **Doku und Backup-Hinweis**: `docs/` für Nutzer, Hinweis, dass `/data/belege` vom Host gesichert werden muss; bestehender Backup-Endpoint vs. Belegdateien.

## Out of scope

- Pauschalierung (Basis- und Kleinunternehmerpauschalierung): bewusst später.
- Einkommensteuer-Schätzung (Tarif, SVS, Gewinnfreibetrag als Berechnung der Steuerschuld).
- Elektronische Übermittlung an FinanzOnline (XML/Upload).
- `.xlsx`-Export; nur CSV.
- OCR-/KI-Auslesen von Belegen; Beleg-Inbox ohne zugehörige Buchung.
- Backup der Belegdateien; Sache des Hosts.
- Mehrere Steuersätze pro Rechnung.
- Steuerservices für andere Länder als Österreich.
- Verteilung von Vorauszahlungen über mehrere Jahre (§ 4 Abs. 6 EStG): selten, Workaround über geteilte Ausgaben; entschieden in [Datenmodell](issues/05-datenmodell-einnahme-ausgabe.md).
- Lieferantenfelder und Lieferanten-Rechnungsnummer an der Ausgabe: Beschreibung und Beleg genügen.
- Anlagegut aus mehreren Zahlungen (Anzahlung + Rest).
- MCP-Server für Agenten: später; das Interface ist schon darauf ausgelegt, entschieden in [Interface des TaxService](issues/06-taxservice-interface.md).
