# Anlagenverzeichnis: Ausscheiden, Restbuchwert, Nacherfassung

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 05, 06, 12
Map: ../map.md

## Question

Wie bildet Dreck den Lebenslauf eines Anlageguts nach dem Kauf ab: Ausscheiden, Restbuchwert und Anlagegüter aus Jahren vor Dreck?

Vorschläge, die sich aus dem Bisherigen ergeben (im Grilling nur bestätigen oder korrigieren):
- Ausscheiden ist ein Feld am Anlagegut (Datum, Art `verkauf | entnahme | verlust`), keine eigene Entität. Der `TaxService` rechnet den Restbuchwert und bucht ihn in `evaluate` auf KZ 9210 ([Einkommensteuer](01-at-einkommensteuer-ear.md)); ein Verkaufserlös ist eine normale Einnahme der Kategorie „Verkauf Anlagevermögen“ (KZ 9060) mit Verweis auf das Anlagegut; Steuerart nach [Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer](12-steuerarten-ausland-kleinunternehmer.md).
- Nacherfassung: Anlagegut ohne Ausgabe, mit Anschaffungsdatum, Anschaffungskosten, Nutzungsdauer, Methode und optional bisher abgesetzter AfA; ohne Beleg, nicht in U30/U1.
- Anlagenverzeichnis als Liste unter „Ausgaben“ (gesetzt), je Wirtschaftsjahr: Anschaffung, AK, AfA des Jahres, Restbuchwert, Ausscheiden; CSV-Export nach [CSV-Export für den Steuerberater](18-csv-export-steuerberater.md).

Offen:
- AfA im Jahr des Ausscheidens (Halbjahresregel?) und Entnahme (Wert der Entnahme als Einnahme? Umsatzsteuer auf Entnahme?): Fakten, bei Bedarf Research-Ticket.
- Nacherfassung bei degressiver AfA und Methodenwechsel: unterstützen oder nur linear?
- Was passiert mit dem Restbuchwert, wenn ein Anlagegut gelöscht wird (Papierkorb aus [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md))?
