# Settings-Tab „Team"

Label: wayfinder:prototype
Type: prototype
Status: open
Assignee: Julian Handl
Blocked by: 01, 03, 04
Parent: [Team-Setup](../map.md)

## Question

Wie sieht der Settings-Tab „Team" aus und wie verhält er sich: User-Liste, User anlegen mit Einladungslink und der Wahl „Alle / Ausgewählte Projects" (siehe [Projektzugriff](03-project-access.md)), Assignments pflegen (Checkbox-Liste nach Customer), Role ändern, User deaktivieren, globale Sichtbarkeits-Schalter für Members? Prototyp zum Reagieren, nicht zum Ausliefern.

## Vorgaben aus [Rechte je Role](04-permissions-matrix.md)

- Abschnitt „Was Members sehen“ mit drei Schaltern („Beträge sehen“, „Budget sehen“, „Project-Report sehen“), Default aus, nur Admin ändert sie; daneben eine Vorschau, was ein Member dann sieht.
- Manager sieht alle User, Aktionen nur bei Members; Schalter nur lesend.

## Vorgaben aus [Hourly Rate pro User](06-hourly-rate-per-user.md)

- Der Team-Tab zeigt keine Rates. Die Hourly Rate pro User wird nur in „Edit project“ gepflegt.

## Vorgaben aus [Budget pro User](07-budget-per-user.md)

- Die Vorschau zu „Budget sehen“ sagt: „Members sehen die gebuchten Stunden des ganzen Projects.“
- User-Budgets werden nur in „Edit project“ gepflegt, nicht im Team-Tab.

## Prototyp

- Branch `prototype/team-settings-tab` (Wegwerf, kein PR), Start `bun run prototype:team`, dann `http://localhost:5173/settings/team-prototype?variant=A|B|C&as=admin|manager`.
- A: Tabelle + Dialoge; B: Liste + Detailpanel, Schalter in eigenem Tab; C: alles auf einer Seite, Mock-Bildschirm eines Members als Vorschau.
- Offene Fragen zum Reagieren:
  1. Einladungs-/Reset-Link: im Dialog (A), im Detailpanel (B) oder in der Zeile (C)? Verschwindet er beim Schließen oder bleibt er bis zum Verlassen der Seite?
  2. Role und Assignment sofort anwenden (B, C) oder mit Speichern (A)? Ein Fehlklick nimmt sofort den Zugriff und stoppt den Timer.
  3. Ist „Eingeladen“ ein eigener Status neben Aktiv und Deactivated? Falls ja, braucht er einen GLOSSARY-Eintrag.
  4. Darf ein Manager Deactivated Members reaktivieren? Laut GLOSSARY reaktiviert nur ein Admin, die Matrix ist dazu still.
  5. Ist „Ausgewählte Projects“ mit 0 Projects erlaubt?
  6. Archivierte Projects in der Checkbox-Liste zeigen oder ausblenden? Braucht die Liste eine Suche?
  7. Herabgestufter Manager → Member: die alte Assignment zurück oder „Alle Projects“?
  8. Vorschau „Was Members sehen“: Textliste, Matrix oder Mock-Bildschirm? Die Schalter auf der User-Seite oder in einem eigenen Tab?
  9. Spalte „Projects“ („4 von 13“) in der Liste: hilfreich oder Lärm?
  10. Deactivated User: in einer eigenen Gruppe, am Ende sortiert oder gemischt?
