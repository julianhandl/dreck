# Österreich: Lücken in Belegnummern von Eingangsbelegen

Label: wayfinder:research
Type: research
Status: resolved
Blocked by: –
Map: ../map.md

## Question

Darf ein österreichischer Einnahmen-Ausgaben-Rechner (Solo-Selbstständiger, EAR nach § 4 Abs. 3 EStG) Belegnummern seiner Eingangs- und Ausgangsbelege (nicht Rechnungsnummern der eigenen Rechnungen) mit Lücken führen, wenn Belege gelöscht oder in einen anderen Monat umnummeriert werden? Gibt es Anforderungen an Fortlaufen, Unveränderbarkeit der Nummer oder Nachvollziehbarkeit von Änderungen (BAO §§ 131, 132; BMF-Richtlinien; USP)? Primärquellen, Stand 2026.

Kontext: [Belegnummer und Ablage der Belege](03-belegnummer-und-ablage.md) hat Lücken erlaubt und Wiederverwendung ausgeschlossen. Falls Lücken unzulässig sind oder Änderungen protokolliert werden müssen, muss diese Entscheidung nachgeschärft werden.

## Answer

Recherche auf Branch `research/at-belegnummer-luecken` (nie gemergt), Datei `research/at-belegnummer-luecken.md`; Abschnitt „Konsequenzen für Dreck“ listet die Nachschärfungen zu Ticket 03.

Kern:
- Keine Quelle (BAO §§ 126, 131, 132, RIS Stand 18.12.2026; USP; BMF-Erlass) verlangt für Belege eines EAR eine fortlaufende, lückenlose Nummerierung oder überhaupt eine Nummerierung. Die Quellen schweigen zu Lücken und Umnummerierung. „Lückenlos“ in § 131 Abs. 1 Z 6 lit. b meint die Erfassung aller Geschäftsvorfälle.
- § 131 BAO (nur „sollen“): Nachvollziehbarkeit für einen sachverständigen Dritten, Belege geordnet aufbewahren, ursprünglicher Inhalt einer Eintragung muss ersichtlich bleiben, Verknüpfung Eintragung ↔ Beleg klar nachweisbar (Abs. 2). Protokollierung nachträglicher Änderungen ist im Wortlaut für die Registrierkasse genannt.
- Strengere laufende Nummern gelten nur für das Wareneingangsbuch gewerblicher Wiederverkäufer (§ 128), für selbst ausgestellte Barbelege (§ 132a) und für Rechnungen (§ 11 UStG); alle nicht Gegenstand von Dreck.
- Aufbewahrung: 7 Jahre ab Ende des Kalenderjahres, ohne Ausnahme für vom Nutzer gelöschte Zeilen (§ 132 BAO).
- Folge für Ticket 03: Lücken und Nicht-Wiederverwendung bleiben zulässig. Nachschärfen: alte Belegnummern bei Umnummerierung in einer Historie behalten; Belege nicht automatisch von der Platte löschen, sondern 7 Jahre aufbewahren (explizites „endgültig löschen“ mit Warnung, Fehl-Uploads ausgenommen); einfaches Änderungsprotokoll bzw. Soft-Delete mit „Erfasst am“; keine gesetzliche Sperre nach Abgabe der Erklärung, nur Warnung und Protokoll.

Unsicher: EStR Rz 1100 und BAO-Erlass zu § 131 waren nicht abrufbar; keine Rechtsprechung geprüft.
