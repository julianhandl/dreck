# Österreich: Steuerarten je Kategorie, GWG-Grenze, Vorsteuer bei Bewirtung

Label: wayfinder:research
Type: research
Status: resolved
Assignee: Julian Handl
Blocked by:
Map: ../map.md

## Question

Welche Steuerarten sind je Ausgaben- und Einnahmenkategorie in Österreich möglich und sinnvoll, sodass `assess` nur diese anbietet? Stand 2026, Primärquellen (RIS, BMF, USP, UStR/EStR).

- Zuordnung prüfen und auf alle AT-Kategorien aus [Einkommensteuer](01-at-einkommensteuer-ear.md) erweitern. Vorschlag aus [Prototyp: Formular für Ausgaben und Einnahmen](07-ausgaben-formular-prototyp.md) (erste = Vorschlag):
  - Büromaterial: 20 %, 10 %, Reverse Charge, ohne Vorsteuer
  - Software/Abos, Telefon/Internet, GWG, Anlagegut: 20 %, Reverse Charge, ohne Vorsteuer
  - Bewirtung, Reisekosten: 10 %, 20 %, ohne Vorsteuer
  - SVS, USt-Zahlung, USt-Gutschrift: nicht steuerbar
  - Erlöse, sonstige Einnahmen: alle
- Kommen 13 % (z. B. bei Reisekosten) oder 4,9 % (seit 1.7.2026) bei einer Ausgabenkategorie realistisch vor? Speisen und Getränke im Restaurant: welche Sätze?
- GWG-Grenze 1.000 €: netto oder brutto, abhängig vom Vorsteuerabzug? Vor oder nach Betrieblichem Anteil?
- Vorsteuer bei Bewirtung mit 50 % Abzugsfähigkeit: voll, halb oder gar nicht? Und bei 0 %?

## Answer

Recherche auf Branch `research/at-steuerarten-je-kategorie` (nie gemergt), Datei `research/at-steuerarten-je-kategorie.md`, Commit `11b9ca5`. Quellen: UStG, EStG (RIS, Fassung 26.12.2026), UStR 2000, EStR 2000, abgerufen 26.12.2026. Die Datei enthält die Tabelle Kategorie → Steuerarten für alle AT-Kategorien und den Abschnitt „Konsequenzen für Dreck“.

Kern:
- **Reverse Charge nur für sonstige Leistungen und Werklieferungen.** Waren aus der EU sind innergemeinschaftlicher Erwerb (U30 KZ 070/065), Waren aus dem Drittland Einfuhrumsatzsteuer. Büromaterial, GWG und Anlagegut brauchen eine Steuerart `igE` statt Reverse Charge. Korrigiert den Vorschlag aus [Prototyp: Formular für Ausgaben und Einnahmen](07-ausgaben-formular-prototyp.md).
- **Kleinunternehmer schulden Reverse Charge** bei ausländischen Dienstleistungen (20 %, ohne Vorsteuerabzug, UStR Rz 638o). „Keine Steuerart“ für Kleinunternehmer aus Ticket 07 reicht nicht.
- **13 %** selten, aber real (Inlandsflug, Schnittblumen, Künstlerleistungen, Brennholz, Wein ab Hof). **4,9 %** nur bei Lieferungen (Supermarkt, Handelsware), nie im Restaurant.
- **Restaurant:** Speisen 10 %, Getränke meist 20 % (10 % nur Leitungswasser und bestimmte Milchgetränke).
- **GWG 1.000 €:** netto bei Vorsteuerabzug, sonst brutto, auch im Bruttosystem (EStR Rz 737, 740, 746); geprüft vor dem Betrieblichen Anteil (Rz 3894).
- **Bewirtung:** Vorsteuer bei 50 % Abzugsfähigkeit voll, bei 0 % gar nicht, nie halb (UStR Rz 1925/1926).
- **Reisekosten:** keine Vorsteuer aus Verpflegungsrechnungen, nur aus dem Tagesgeld-Pauschbetrag (§ 13 UStG); Nächtigung 10 %; Kilometergeld ohne Vorsteuer.
- **Sonstige Einnahmen:** Vorschlag „nicht steuerbar“, nicht 20 %.

Unklar: Reihenfolge der Steuerarten je Kategorie ist Einschätzung (keine Quelle ordnet zu); GWG bei anteiligem Vorsteuerabzug nicht ausdrücklich geregelt; Getränkeliste nur Umkehrschluss aus Anlage 1; ausländische Zahlungsdienstleister nicht anbieterbezogen geprüft.

**Weitergereicht:** Produktentscheidungen (Steuerart `igE`, Einfuhrumsatzsteuer, Reverse Charge für Kleinunternehmer im Formular, Reisekosten-Unterarten) → [Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer](12-steuerarten-ausland-kleinunternehmer.md).
