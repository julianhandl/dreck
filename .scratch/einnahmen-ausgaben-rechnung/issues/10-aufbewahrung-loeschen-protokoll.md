# Aufbewahrung, Löschen und Änderungsprotokoll

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 05
Map: ../map.md

## Question

Wie setzt Dreck die Nachschärfungen aus [Österreich: Lücken in Belegnummern von Eingangsbelegen](09-at-belegnummer-luecken.md) auf dem Modell aus [Datenmodell von Einnahme, Ausgabe und Anlagegut](05-datenmodell-einnahme-ausgabe.md) um?

- Löschen von Einnahmen, Ausgaben, Anlagegütern und Belegen: Soft-Delete mit „Erfasst am“/„Gelöscht am“ oder hartes Löschen? Belegdateien 7 Jahre behalten; explizites „endgültig löschen“ mit Warnung; Ausnahme für Fehl-Uploads (Zeitfenster?).
- Historie alter Belegnummern bei Umnummerierung (Monatswechsel): eigene Tabelle oder Feld?
- Änderungsprotokoll: welche Entitäten, welche Felder, wie weit (Diff, nur Zeitstempel)? Anzeige in der UI?
- Warnung (keine Sperre) beim Ändern von Jahren, für die die Erklärung schon abgegeben wurde: woher weiß Dreck das?
- Verhältnis zum bestehenden Backup-Endpoint.
