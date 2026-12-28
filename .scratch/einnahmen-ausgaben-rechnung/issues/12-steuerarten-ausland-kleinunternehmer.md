# Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 11
Map: ../map.md

## Question

Welche Steuerarten und Formularzustände übernimmt Dreck aus [Österreich: Steuerarten je Kategorie, GWG-Grenze, Vorsteuer bei Bewirtung](11-at-steuerarten-je-kategorie.md), wo die Recherche Entscheidungen aus [Prototyp: Formular für Ausgaben und Einnahmen](07-ausgaben-formular-prototyp.md) korrigiert?

- Neue Steuerart `igE` (innergemeinschaftlicher Erwerb, KZ 070/065) für Waren aus der EU: ja, und bei welchen Kategorien? Glossar „Steuerart“ prüfen.
- Einfuhrumsatzsteuer (Waren aus dem Drittland): eigene Steuerart oder nicht unterstützt (Workaround „ohne Vorsteuer“)?
- Kleinunternehmer: Ticket 07 blendet Steuerart und Steuer aus. Bei ausländischen Dienstleistungen (und `igE`?) schuldet er aber Steuer ohne Vorsteuerabzug. Welche Steuerarten sieht er, wie erscheint die geschuldete Steuer, fließt sie in U30/U1 ein (Kleinunternehmer ohne UVA-Pflicht)?
- Reisekosten: eine Kategorie mit Steuerart-Auswahl oder Unterarten (Verpflegung, Nächtigung, Fahrt, Kilometergeld)?
- Tabelle Kategorie → Steuerarten aus der Recherche als Vorgabe für `assess` bestätigen oder anpassen (13 %, 4,9 %, „sonstige Einnahmen“ → nicht steuerbar).
- GWG-Prüfung netto/brutto je Vorsteuerabzug vor Betrieblichem Anteil: bestätigt die Regel im Prototyp (Warnung „≤ 1.000 € netto“) oder ändert sie?

## Answer

Entschieden im Grilling am 2026-12-28. Fakten aus [Österreich: Steuerarten je Kategorie, GWG-Grenze, Vorsteuer bei Bewirtung](11-at-steuerarten-je-kategorie.md) und einer Nachrecherche zu Art. 19 BMR, UStR Rz 2751/2757/4057/4059 und § 21 Abs. 6 UStG (Kurzfassung unten, keine eigene Datei im Repo). Neue Glossar-Begriffe: Reverse Charge, Innergemeinschaftlicher Erwerb, Steuerschuld. Kein ADR.

**Steuerarten**
- Neue Steuerart `igE` (innergemeinschaftlicher Erwerb), getrennt von Reverse Charge. Getrennt nur in U30/U1 (RC: KZ 057/066; igE: KZ 070, 072/073/008/125 je Satz, Vorsteuer 065); in der E1a zählt die Ausgabe in der Kennzahl ihrer Kategorie.
- Erfasst wird die Lieferantenrechnung (0 € Steuer, Hinweis auf ig. Lieferung bzw. Reverse Charge). Reverse Charge und `igE` brauchen einen Satz: Satz des Empfängerlandes, wählbar 20/10/13 % (`igE` auch 4,9 %), Vorschlag 20 %, bei Fachliteratur 10 %. `taxMinor` bleibt 0.
- Datum bei `igE`: Das Leistungsdatum wird als Lieferdatum erfasst; der Service setzt die Entstehung auf das frühere von eingetragenem Datum und 15. des Folgemonats (Art. 19 Abs. 2 Z 1 BMR, auch bei Istbesteuerung). Hinweis am Feld: „Kam die Rechnung früher, trag das Rechnungsdatum ein.“ Kein Feld Rechnungsdatum.
- Reverse Charge bei GWG/Anlagegut nur für Unkörperliches (Software-Download), als `hint` an der Option.
- Einfuhr aus dem Drittland: nicht unterstützt (siehe Map, Out of scope). Hinweis an „ohne Vorsteuer“: Einfuhrumsatzsteuer bildet Dreck nicht ab, der Steuerberater trägt sie nach.

**Kategorie → Steuerarten (Vorgabe für `assess`, Vorschlag zuerst)**
- Gilt die Tabelle 2.2/2.3 der Recherche mit diesen Abweichungen: Büromaterial ohne 10 %; Reisekosten eine Kategorie (keine Unterarten) mit 10 %, 20 %, 13 %, ohne Vorsteuer, Fälle als `hint` (Verpflegung, Kilometergeld, Mietwagen ohne Vorsteuer; Bahn, Taxi, Hotel 10 %; Inlandsflug 13 %); Öffi-Jahreskarte 10 % vor ohne Vorsteuer; sonstige Einnahmen Vorschlag nicht steuerbar; keine Einfuhr-USt.
- Ausgaben:

| Kategorie | Steuerarten |
| --- | --- |
| Waren/Rohstoffe | 20 %, 10 %, 13 %, 4,9 %, igE, ohne Vorsteuer |
| Fremdpersonal/Subunternehmer | 20 %, Reverse Charge, 13 %, ohne Vorsteuer |
| GWG, Anlagegut | 20 %, igE, Reverse Charge, ohne Vorsteuer |
| Büromaterial, Betriebsstoffe, ergonomisches Mobiliar | 20 %, igE, ohne Vorsteuer |
| Software/Abos, Telefon/Internet, Beratung | 20 %, Reverse Charge, ohne Vorsteuer |
| Werbung | 20 %, Reverse Charge, 10 %, 13 %, ohne Vorsteuer |
| Bewirtung | 10 %, 20 %, 4,9 %, ohne Vorsteuer |
| Reisekosten | 10 %, 20 %, 13 %, ohne Vorsteuer |
| Miete/Pacht/Leasing | 20 %, 10 %, ohne Vorsteuer, Reverse Charge |
| Arbeitszimmer | 20 %, 10 %, ohne Vorsteuer |
| Provisionen/Lizenzen | 20 %, Reverse Charge, 13 %, ohne Vorsteuer |
| Fachliteratur | 10 %, Reverse Charge, 20 %, ohne Vorsteuer |
| Aus-/Fortbildung | 20 %, ohne Vorsteuer, Reverse Charge |
| Energie | 20 %, 13 %, ohne Vorsteuer |
| Instandhaltung Gebäude, Reinigung | 20 %, ohne Vorsteuer |
| Kfz | ohne Vorsteuer, 20 % (nur 0 g CO2) |
| Öffi-Jahreskarte | 10 %, ohne Vorsteuer |
| Porto, Gebühren | ohne Vorsteuer, 20 % |
| Bankspesen | ohne Vorsteuer, Reverse Charge, 20 % |
| Versicherungen, Zinsen | ohne Vorsteuer |
| Löhne, SVS, Spenden, USt-Zahlung, Arbeitsplatzpauschale, AfA-Lauf, Buchwert | nicht steuerbar |

- Einnahmen: Erlöse alle (wie Rechnung); Verkauf Anlagegut 20 %, steuerfrei, nicht steuerbar; sonstige Einnahmen nicht steuerbar, steuerfrei, 20 %, 10 %, 13 %; USt-Gutschrift nicht steuerbar.
- Abzugsfähigkeit 0 % bei Bewirtung/Werbung lässt nur „ohne Vorsteuer“ zu; die Steuerart wird umgestellt wie beim Kategoriewechsel aus [Prototyp: Formular für Ausgaben und Einnahmen](07-ausgaben-formular-prototyp.md), mit Meldung.
- 4,9 % erst ab Datum 1.7.2026 wählbar.
- Reihenfolge ist Einschätzung; vor Release mit dem Steuerberater-Szenario aus [Interface des TaxService](06-taxservice-interface.md) prüfen.
- `assess` schlägt nur nach Kategorie und Abzugsfähigkeit vor, nicht nach Lieferantenland.

**Kleinunternehmer** (ersetzt „keine Steuerart“ aus Ticket 07)
- Feld Steuerart immer sichtbar (nichts springt); „keine“ ist Vorschlag. Bei Kategorien mit Reverse Charge zusätzlich Reverse Charge, bei Kategorien mit `igE` zusätzlich `igE` mit `hint` „Nur, wenn du mit UID einkaufst oder die Erwerbsschwelle von 11.000 € überschritten hast“ (unter der Schwelle liegt kein ig. Erwerb vor, Art. 1 Abs. 4 BMR). Sonst gesperrt auf „keine“. Keine Einstellung im Wirtschaftsjahr.
- Einnahmen: weiter keine Steuerart.

**Steuerschuld im Formular und in den Abgaben**
- Feld Steuer gesperrt auf 0; auf reserviertem Platz eine Lesezeile: regelbesteuert „Steuerschuld 20 % = 4,00 € · Vorsteuer 4,00 €“, Kleinunternehmer „Steuerschuld 4,00 € · keine Vorsteuer“.
- Keine automatische Buchung: Die Steuerschuld rechnet nur der `TaxService` in U30, U1 und E1a. Die tatsächliche Zahlung ans Finanzamt erfasst der User als normale Ausgabe „USt-Zahlung“ (Betriebsausgabe im Bruttosystem bei Zahlung), wie in [Datenmodell](05-datenmodell-einnahme-ausgabe.md).
- Kleinunternehmer mit Steuerschuld: Fällig je Quartal am 15. des zweitfolgenden Monats; keine UVA-Abgabe, wenn Vorjahresumsatz ≤ 55.000 € und fristgerecht gezahlt (interne UVA aufbewahren, UStR Rz 2751, 2757); U1 Pflicht (§ 21 Abs. 6). `evaluate` rechnet U30 je Quartal intern und die U1 (KZ 057 bzw. 070 ff., Vorsteuer 0). Der AT-Service deklariert dann die Meldung `u1` (Ergänzung zu [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md): abhängig von den Daten, nicht nur von den Einstellungen), keine `u30`.
- Anzeige ohne Zwang: Das künftige Dashboard der E/A-Rechnung zeigt die aktuelle Steuerschuld, beim Kleinunternehmer je Quartal mit Fälligkeit, sonst bis zur nächsten UVA. Kein eigener Arbeitsschritt für den User. Dashboard siehe Map, Not yet specified.

**GWG-Grenze** (bestätigt die Annahme aus Ticket 07)
- Anschaffungskosten = netto + nicht abziehbare Vorsteuer: mit vollem Vorsteuerabzug netto, ohne brutto (Kleinunternehmer mit Reverse Charge/`igE`: netto + Steuerschuld). Geprüft vor Betrieblichem Anteil und Abzugsfähigkeit; bei anteiliger Vorsteuer zählt der nicht abgezogene Anteil mit (Einschätzung).
- Geprüft je Position bzw. Anlagegut; die Warnung weist darauf hin, dass zusammengehörige Positionen zusammenzählen.

**Vorbelegung aus früheren Buchungen** (Kern, länderunabhängig)
- Beschreibung wird eine Combobox mit bis zu 5 früheren Beschreibungen, normalisierter Fuzzy-Match (Kleinschreibung, Umlaute, ohne Zahlen/Monatsnamen/Datum; Wortanfänge oder einfache Tippfehler-Ähnlichkeit), in JS auf SQLite-Daten, keine neue Abhängigkeit, kein Embedding.
- Erst bei Auswahl übernimmt das Formular Kategorie, Steuerart, Satz, Betrieblichen Anteil, Abzugsfähigkeit und Project der letzten Buchung mit dieser Beschreibung (Einnahmen ohne die Ausgaben-Felder). Freies Tippen ändert nichts. `assess` prüft die Vorbelegung wie jede Eingabe.

**Nachrecherche (Kurzfassung)**: Erwerbsteuer entsteht mit Rechnungsausstellung, spätestens am 15. des Folgemonats (Art. 19 Abs. 2 Z 1 BMR); Vorsteuer im selben Zeitraum ohne Rechnungserfordernis (UStR Rz 4057, 4059), nicht für Kleinunternehmer; Kleinunternehmer unter der Erwerbsschwelle haben keinen ig. Erwerb (Art. 1 Abs. 4 BMR); Zahlungs- und Erklärungspflichten wie oben. „Zahlung zählt nicht bei Istbesteuerung“ ist Einschätzung aus dem Wortlaut.
