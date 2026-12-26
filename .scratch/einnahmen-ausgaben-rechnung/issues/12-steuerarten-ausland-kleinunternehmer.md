# Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer

Label: wayfinder:grilling
Type: grilling
Status: open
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
