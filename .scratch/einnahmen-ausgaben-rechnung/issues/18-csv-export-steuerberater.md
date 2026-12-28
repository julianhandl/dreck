# CSV-Export für den Steuerberater

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 06
Map: ../map.md

## Question

Welche CSV-Dateien exportiert die Einnahmen-Ausgaben-Rechnung für den Steuerberater, und wie sind sie aufgebaut?

- Aus [Interface des TaxService](06-taxservice-interface.md): `evaluate` liefert generische Sections/Lines mit `sourceIds`; CSV rendert ohne Länderwissen.
- Eine Datei je Report (Kennzahl-Zeilen: KZ, Label, Betrag) oder Rohzeilen (eine Zeile je Einnahme/Ausgabe mit Kennzahl-Spalte) oder beides? Mehrere Dateien als ZIP?
- Spalten der Rohzeilen: Belegnummer, Zahlungsdatum, Leistungsdatum, Beschreibung, Kategorie, Steuerart, Satz, brutto, netto, Steuer, Betrieblicher Anteil, Abzugsfähigkeit, absetzbarer Betrag, Project?
- Format: Trennzeichen und Zahlenformat nach Sprache wie die bestehende Report-CSV (`docs/reports.md`: `;` und `,` bei Deutsch, UTF-8 mit BOM) oder fix de-AT?
- Belegdateien mitliefern (ZIP mit Belegen nach Belegnummer)? Backup der Belegdateien ist Out of scope, der Export für den Steuerberater ist eine andere Frage.
- Anlagenverzeichnis aus [Anlagenverzeichnis: Ausscheiden, Restbuchwert, Nacherfassung](14-anlagenverzeichnis.md) im selben Export?
- API-Endpoint analog `GET /api/v1/reports?format=csv`?
