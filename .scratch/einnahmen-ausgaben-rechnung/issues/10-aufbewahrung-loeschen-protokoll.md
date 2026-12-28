# Aufbewahrung, Löschen und Änderungsprotokoll

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 05
Map: ../map.md

## Question

Wie setzt Dreck die Nachschärfungen aus [Österreich: Lücken in Belegnummern von Eingangsbelegen](09-at-belegnummer-luecken.md) auf dem Modell aus [Datenmodell von Einnahme, Ausgabe und Anlagegut](05-datenmodell-einnahme-ausgabe.md) um?

- Löschen von Einnahmen, Ausgaben, Anlagegütern und Belegen: Soft-Delete mit „Erfasst am“/„Gelöscht am“ oder hartes Löschen? Belegdateien 7 Jahre behalten; explizites „endgültig löschen“ mit Warnung; Ausnahme für Fehl-Uploads (Zeitfenster?).
- Historie alter Belegnummern bei Umnummerierung (Monatswechsel): eigene Tabelle oder Feld?
- Änderungsprotokoll: welche Entitäten, welche Felder, wie weit (Diff, nur Zeitstempel)? Anzeige in der UI?
- Warnung (keine Sperre) beim Ändern von Jahren, für die die Erklärung schon abgegeben wurde: woher weiß Dreck das?
- Verhältnis zum bestehenden Backup-Endpoint.

## Answer

Entschieden im Grilling am 2026-12-27. Neue Glossar-Begriffe: Gelöscht, Meldung, Verlauf. Kein ADR.

**Löschen (Soft-Delete mit Papierkorb)**
- Einnahme, Ausgabe, Anlagegut und Beleg bekommen `deletedAt` (Zustand „Gelöscht“: fehlt in Listen, Reports, `evaluate`) und `createdAt` („Erfasst am“), nullable. Migrierter Bestand behält `createdAt = null`, die UI zeigt „vor Einführung des Verlaufs erfasst“.
- Papierkorb: eine Seite für alle vier Entitäten, Filter nach Typ, „Wiederherstellen“.
- Belegdateien bleiben beim Löschen unter ihrem Pfad; die Belegnummer bleibt vergeben (Lücke, nie wiederverwendet). Ersetzt die Löschregel aus [Belegnummer und Ablage der Belege](03-belegnummer-und-ablage.md).
- Fehl-Upload = Datei, die vor dem ersten Speichern des Belegs entfernt wird: sofort hart gelöscht. Kein Zeitfenster.
- „Endgültig löschen“ aus dem Papierkorb jederzeit, mit Warnung samt Ende der Aufbewahrungsfrist (31.12. des Zahlungsjahres + 7). Entfernt Zeilen, Dateien und Verlaufseinträge der Entität; übrig bleibt ein Eintrag `purge` mit Entität, Id, Belegnummer, ohne Inhalt. Keine automatische Bereinigung.
- Kaskaden:
  - Ausgabe ↔ Anlagegut werden gemeinsam gelöscht und wiederhergestellt.
  - Beleg wird gelöscht mit seiner letzten Einnahme/Ausgabe, wieder aktiv mit der ersten wiederhergestellten; Nummer bleibt.
  - Abgerechnete Ausgabe: Löschen weiter `409 invoiced`.
  - Rechnungs-Einnahme: „als unbezahlt markieren“ soft-deleted sie (im Verlauf), nicht im Papierkorb, nicht wiederherstellbar; erneut „bezahlt“ erzeugt eine neue. Unique auf `invoiceId` nur für nicht gelöschte Einnahmen.

**Verlauf (Änderungsprotokoll)**
- Tabelle `change_log`: Entität, Id, Aktion (`create | update | delete | restore | purge`), Zeitpunkt, `source` (`ui | api | migration | system`; `system` z. B. Umnummerierung, `fix` eines Issues), JSON der Felder alt → neu. `create` enthält alle Felder. Geschrieben im Service-Layer in derselben Transaktion.
- Entitäten: Einnahme, Ausgabe, Anlagegut, Beleg (inkl. Datei hinzu/entfernt, Belegnummer und Dateiname), Wirtschaftsjahr-Einstellungen, Meldungen. Nicht: Rechnung, Angebot (ab „Gesendet“ eingefroren; Bezahlen wirkt über die Einnahme).
- Belegnummer-Historie: keine eigene Tabelle, Umnummerierung ist ein `update` am Beleg. Suche findet nur aktuelle Nummern.
- Migration schreibt keine Verlaufseinträge.
- UI: aufklappbarer Abschnitt „Verlauf“ im Formular von Einnahme, Ausgabe, Anlagegut (inkl. Änderungen am Beleg) und in den Wirtschaftsjahr-Einstellungen. Keine globale Seite.

**Meldungen und Warnung nach Abgabe**
- Der `TaxService` deklariert je Wirtschaftsjahr seine Meldungen, abhängig von dessen Einstellungen: Code, Label, Zeitraum. AT: `u30` je Monat/Quartal (keine bei „kein Voranmeldungszeitraum“), `u1`, `e1a`. `none` hat keine.
- Kern-Tabelle `filings`: Wirtschaftsjahr, Code, Zeitraum-Schlüssel, `filedAt`. Abgehakt als Checkliste mit Datum in den Wirtschaftsjahr-Einstellungen; protokolliert.
- Betroffenheit bestimmt der `TaxService` mit derselben Zuordnung wie die Reports (Zahlungsdatum, 15-Tage-Regel, Leistungsdatum bei Reverse Charge), für alten und neuen Zustand. Ergebnis: Warnung (keine Sperre) mit `resolution`, AT z. B. „U30 Q1/2026 berichtigen; nach Abgabe der U1 nur noch U1 bzw. E1a“. Gilt für Anlegen, Ändern, Löschen, Wiederherstellen und Änderungen der Einstellungen eines Jahres mit abgegebenen Meldungen.

**Backup**: `GET /backup` bleibt unverändert (nur DB, keine Dateien); Hinweis in der Doku.

**Weitergereicht:** Meldungen in `catalog` und Betroffenheits-Warnung in `assess`/`evaluate` → Korrektur an [Interface des TaxService](06-taxservice-interface.md). Ort der Checkliste → Fog „Onboarding und Settings-UI“.
