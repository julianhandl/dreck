# Belegnummer und Ablage der Belege

Label: wayfinder:grilling
Type: grilling
Status: resolved
Blocked by: –
Map: ../map.md

## Question

Wie genau werden Belege nummeriert und abgelegt? Vorgabe des Users: Format `JJ-MM-<laufende Nr. im Monat>-<Index für mehrere Belege>`, z. B. `26-03-5-1`; Dateien unter `/data/belege/JJJJ/MM/`.

Offen:
- Was ist die „Buchung“, die gezählt wird: Einnahmen und Ausgaben in einem gemeinsamen Zähler oder getrennt (dann Präfix nötig)? Zählen Buchungen ohne Beleg mit? Ist „Buchung“ ein neuer Glossar-Begriff?
- Welches Datum bestimmt Monat und Ordner: Belegdatum oder Zahlungsdatum?
- Was passiert bei Löschen oder Datumsänderung: Nummer bleibt (Lücken), wird neu vergeben, oder ist die Nummer nach Vergabe fix?
- Ein Beleg für mehrere Ausgaben (Bon mit 10 %/20 %): welche Nummer trägt er?
- Dateiname auf der Platte, erlaubte Dateitypen, Größenlimit, Umgang mit Duplikaten.

## Answer

Entschieden im Grilling am 2026-12-18. Begriffe Beleg und Belegnummer im `GLOSSARY.md` geschärft; kein neuer Begriff „Buchung“ (kollidiert mit Time Entry).

- **Nummer gehört zum Beleg.** Ein Beleg ist ein Nachweis aus 1..n Dateien und weist 1..n Einnahmen/Ausgaben nach; eine Einnahme/Ausgabe hat höchstens einen Beleg. Bon mit 10 %/20 %: zwei Ausgaben zeigen auf denselben Beleg. Einnahmen/Ausgaben ohne Beleg bekommen keine Nummer.
- **Ein gemeinsamer Zähler** für Einnahmen und Ausgaben, je Kalendermonat, ohne Präfix. Format `JJ-MM-NNN`, Datei-Index `-1`, `-2`: `26-03-005-1`. Laufende Nummer dreistellig mit Nullen (Sortierung im Dateibrowser), in Anzeige und Dateiname gleich.
- **Zahlungsdatum bestimmt Monat und Ordner**; bei mehreren Einnahmen/Ausgaben je Beleg das früheste. Ordner eines Jahres = Belege der EAR dieses Jahres.
- **Monatswechsel des Zahlungsdatums:** neue nächste freie Nummer im neuen Monat, Dateien werden umbenannt und verschoben, alte Nummer bleibt Lücke. Datumsänderung im selben Monat: Nummer bleibt (Reihenfolge = Erfassung, nicht Datum).
- **Löschen** (korrigiert durch [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md): Soft-Delete, Dateien bleiben)**:** Beleg wird mitgelöscht, sobald keine Einnahme/Ausgabe mehr auf ihn zeigt; Dateien werden von der Platte entfernt. Nummern werden nie wiederverwendet. Vorbehaltlich [Österreich: Lücken in Belegnummern von Eingangsbelegen](09-at-belegnummer-luecken.md).
- **Einnahme aus Rechnung:** kein Beleg nötig, die Rechnungsnummer ist der Nachweis. Optional manuell ein Beleg (z. B. Zahlungseingang) mit normaler Belegnummer.
- **Dateien:** `/data/belege/JJJJ/MM/JJ-MM-NNN-I.<ext>` (unter `dataDir`); Originalname nur in der DB zur Anzeige. Typen PDF, JPEG, PNG; max. 20 MB je Datei. SHA-256 je Datei: Duplikat → Warnung mit Link auf den bestehenden Beleg, kein Block. Datei aus Beleg entfernen → Lücke im Index; neue Datei bekommt den nächsthöheren Index.
