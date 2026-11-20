# Settings-Tab „Team"

Label: wayfinder:prototype
Type: prototype
Status: resolved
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

## Answer

Variante C, angepasst. Prototyp auf Branch `prototype/team-settings-tab` (Commit `8052bf4`, Wegwerf, kein PR), Datei `packages/frontend/src/features/settings/team-prototype/VariantC.tsx`.

- **Aufbau einer Seite, von oben nach unten:** Abschnitt „User“ mit Knopf „User anlegen“ (öffnet ein Formular direkt über der Liste: E-Mail, Name, Role als Segment-Radios, bei Member die Assignment), Statusmeldung, Liste der aktiven und eingeladenen User, darunter eine eigene Gruppe „Deactivated (n)“. Ganz unten der Abschnitt „Was Members sehen“: die drei Schalter links, rechts ein Mock-Bildschirm, wie ein Member ein Project und den Report sieht.
- **Liste als Spaltenraster:** Kopfzeile und alle Zeilen (auch Deactivated) teilen ein festes Grid: Name + E-Mail | Role | Projects | Status | Aktion. Spalte „Projects“: „Alle Projects“ oder „4 von 13 Projects“ bei Members, „Alle (Role)“ bei Admin und Manager. Auf schmalen Bildschirmen nur Name und Aktion.
- **Aufgeklappte Zeile deutlich erkennbar:** eigener Hintergrund, kräftiger Rahmen, Schatten, Name fett, Knopf „Zuklappen“ statt „Bearbeiten“; der Inhalt in einer eigenen Karte, bündig mit der Namensspalte. Nur eine Zeile ist gleichzeitig offen.
- **Speichern statt sofort (Q2):** Role und Assignment sind ein Entwurf bis „Speichern“ (ein `PATCH` für beides); „Abbrechen“ oder Zuklappen verwirft ihn. „Speichern“ ist ohne Änderung deaktiviert, sonst steht „Ungespeicherte Änderungen“ daneben. Auch „Was Members sehen“ hat „Speichern“ und „Verwerfen“; die Vorschau zeigt den ungespeicherten Entwurf. Einladungs-/Reset-Link, Deaktivieren, Reaktivieren und Löschen sind eigene Aktionen mit Bestätigungsdialog, nicht Teil des Entwurfs.
- **Einladungs-/Reset-Link (Q1):** erscheint in der Zeile des Users mit „Link kopieren“ und bleibt, bis man die Seite verlässt oder „Ausblenden“ klickt. Grund: Der Server kennt nur den Hash und kann ihn nicht erneut zeigen.
- **Invited (Q3):** eigener Status neben Aktiv und Deactivated, abgeleitet (kein Passwort gesetzt), keine eigene Spalte. Neuer GLOSSARY-Eintrag.
- **Reaktivieren (Q4):** Ein Manager reaktiviert Deactivated Members, ein Admin alle. GLOSSARY „Deactivated“ angepasst. Reaktivieren erzeugt gleich einen Reset-Link.
- **0 Projects (Q5):** „Ausgewählte Projects“ mit 0 Projects ist erlaubt; die Liste sagt dann „Kein Project ausgewählt: sieht keine Projects.“
- **Archivierte Projects (Q6):** in der Checkbox-Liste ausgeblendet, Customers ohne aktives Project ebenfalls. Bestehende Assignments auf archivierte Projects bleiben gespeichert. „4 von 13“ zählt nur nicht archivierte. Keine Suche.
- **Herabgestufter Manager oder Admin → Member (Q7):** bekommt „Alle Projects“; der Entwurf zeigt das mit dem Hinweis, vor dem Speichern einzuschränken. Eine alte Assignment wird nicht aufbewahrt.
- **Manager-Sicht:** sieht alle User; „Bearbeiten“ nur bei Members, sonst „nur lesen“; Role-Auswahl beim Anlegen nur Member; Schalter nur lesend mit „Nur Admins ändern diese Schalter.“ ohne Speichern-Knopf.
- **Übernommen aus dem Prototyp:** Der letzte aktive Admin lässt sich weder deaktivieren noch herabstufen (Text: „Der letzte aktive Admin lässt sich weder deaktivieren noch herabstufen. Mach zuerst einen anderen User zum Admin.“). Löschen nur ohne eigene Time Entries oder Ausgaben, sonst `409 has_dependencies` mit Verweis auf Deaktivieren. Deaktivieren löscht Sessions, API-Tokens und offene Links und stoppt einen laufenden Timer. Ein neuer Reset-Link macht Passwort und Sessions sofort ungültig, ein neuer Einladungslink den alten Link.
- **Team-Tab zeigt keine Rates und keine User-Budgets** (aus 06 und 07).
