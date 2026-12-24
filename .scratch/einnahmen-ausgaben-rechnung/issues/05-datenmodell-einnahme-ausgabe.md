# Datenmodell von Einnahme, Ausgabe und Anlagegut

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 01, 02, 04
Map: ../map.md

## Question

Welche Felder haben Einnahme, Ausgabe und Anlagegut, und welche Werte werden gespeichert vs. berechnet?

- Betrag: gespeichert brutto oder netto (Eingabe ist beides, siehe Map-Notes); Steuersatz, Steuerart, Kategorie, Betrieblicher Anteil.
- Datumsfelder: Belegdatum, Zahlungsdatum (Abfluss/Zufluss), Leistungszeitraum?
- Anlagegut: eigene Tabelle oder Ausgabe mit Zusatzfeldern; Nutzungsdauer, Inbetriebnahme, AfA-Methode.
- Einnahme ↔ Rechnung (1:1 oder 1:n), Einnahme ↔ Project/Customer optional?
- Was ist länderunabhängig im Kern, was wird als Code des Steuerservice (Kategorie-Id, Steuerart-Id) nur referenziert?
- Aus der Recherche: neben dem Betrieblichen Anteil eine Abzugsfähigkeit (z. B. Bewirtung 50 %) – Feld oder Eigenschaft der Kategorie? Leistungsdatum zusätzlich zum Zahlungsdatum (Kleinunternehmergrenze und Reverse Charge zählen nach Leistung). USt-Zahlungen ans Finanzamt (Bruttosystem: Ausgabe/Einnahme) als normale Ausgabe mit eigener Kategorie?
- Aus [Steuereinstellungen](04-steuereinstellungen.md): USt-Zahlungen ans Finanzamt im Bruttosystem — welche Kategorie? Steuerart und Satz als Snapshot analog zur Rechnung; Leistungsdatum wie an der Rechnung?
- Validierung (z. B. billable nur mit Project, Reverse Charge nur mit Satz 0 auf dem Beleg).

## Answer

Entschieden im Grilling am 2026-12-21. Glossar: neuer Begriff Abzugsfähigkeit; Leistungsdatum auf Einnahme/Ausgabe erweitert.

**Ausgabe** (Tabelle `expenses`, erweitert)
- Betrag: gespeichert `grossMinor` und `taxMinor` (Steuerbetrag wie auf dem Beleg, centgenau korrigierbar), dazu Satz (Basispunkte) und Steuerart. Netto wird berechnet. Eingabe brutto oder netto, das Formular rechnet live.
- `businessShareBasisPoints` (Betrieblicher Anteil, Default 10000).
- `deductibleBasisPoints` (Abzugsfähigkeit): beim Anlegen vom Default der Kategorie kopiert, überschreibbar, beim Kategoriewechsel zurückgesetzt. Snapshot, damit alte Jahre stabil bleiben.
- Datum: **Zahlungsdatum** Pflicht (heutiges `date`). **Leistungsdatum** optional, nullable; das Formular zeigt es nur, wenn Steuerart oder Kategorie es laut `TaxService` brauchen (z. B. Reverse Charge, regelmäßig wiederkehrende Zahlungen). Kein Belegdatum, kein Feld „zählt zu Jahr“.
- Jahreszuordnung: automatisch durch den `TaxService`. Die 15-Tage-Regel (§ 19 Abs. 1 Z 1 EStG, siehe Recherche Ticket 01) wendet er selbst an: Kategorie regelmäßig wiederkehrend + Leistungsdatum im Vorjahr + Zahlung bis 15. Jänner → Vorjahr.
- `projectId` wird optional (Map-Notes); billable nur mit Project.
- Keine Lieferantenfelder, keine Lieferanten-Rechnungsnummer.
- Kennzeichen „Anlagegut“ über Verknüpfung (siehe unten): solche Ausgaben zählen nicht direkt, sondern über die AfA.

**Einnahme** (neue Tabelle `incomes`)
- Gleiche Betragslogik: `grossMinor`, `taxMinor`, Satz, Steuerart, Kategorie; Zahlungsdatum Pflicht, Leistungsdatum optional wie oben. Kein Betrieblicher Anteil, keine Abzugsfähigkeit.
- `invoiceId` nullable, vorerst unique (1:1; 1:n später durch Wegfall des Unique möglich). Beim „als bezahlt markieren“ Snapshot von Betrag, Steuerart, Satz, Steuer aus der Rechnung.
- `customerId` optional (aus der Rechnung automatisch), kein Project.

**Anlagegut** (neue Tabelle `assets`)
- Bezeichnung, Inbetriebnahmedatum, Nutzungsdauer (Jahre), AfA-Methode (linear / degressiv mit Satz), `expenseId` nullable 1:1 (nullable für Nacherfassung aus Vorjahren).
- AfA wird je Jahr vom `TaxService` berechnet, nicht gespeichert. GWG ist eine normale Ausgabe mit GWG-Kategorie, kein Anlagegut. Ein Anlagegut aus mehreren Zahlungen wird nicht unterstützt.

**Kategorie und Steuerart**: opake Text-Codes im Kern, Prüfung beim Schreiben gegen den `TaxService`; keine Tabelle, kein FK. Unbekannte Codes (alte Version) → Warnung.

**USt-Zahlungen/-Gutschriften und SVS**: normale Ausgabe/Einnahme mit eigener Kategorie des Service, Steuerart „nicht steuerbar“; im Nettosystem blendet der Service die USt-Kategorien aus der E1a aus.

**Validierung**
- Kern (strukturell): Beträge > 0, `taxMinor` ≤ brutto, billable nur mit Project, Codes existieren, Anteile 0–100 %.
- `TaxService` (fachlich): Satz passt zur Steuerart, Reverse Charge ⇒ `taxMinor` = 0, Kleinunternehmer ohne Vorsteuer, Kategorie passt zu Einnahme/Ausgabe, Leistungsdatum Pflicht wenn nötig, 10-%-Mindestanteil für Vorsteuer. Fehler blockieren, Warnungen nicht.

**Weitergereicht:** Soft-Delete, Belegnummer-Historie, Änderungsprotokoll → [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md). Vertrag für Jahreszuordnung, „braucht Leistungsdatum“, Abzugsfähigkeits-Default, Validierung, AfA → [Interface des TaxService](06-taxservice-interface.md). Verteilung von Vorauszahlungen → Out of scope.
