# Rechte je Role

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 03
Parent: [Team-Setup](../map.md)

## Question

Was darf Admin, Manager, Member je Bereich sehen und ändern: Customers, Projects, Tasks, Default Tasks, Time Entries, Ausgaben, Rechnungen, Angebote, Reports, Budgets, Settings, Backup, User-Verwaltung? Insbesondere die Sichtbarkeit von Geld: Hourly Rates, Beträge, Budgets in Betrag. Ergebnis ist eine Matrix Role × Bereich × Aktion.

## Vorgaben aus [Projektzugriff](03-project-access.md)

- Welche Projects ein Member sieht, ist entschieden (Assignment). Hier geht es um das, was er *innerhalb* sichtbarer Projects sieht und darf.
- Ein Member sieht seine eigenen Stunden, aber nicht automatisch ihren Wert, seine Hourly Rate, das Budget des Projects oder den Report des ganzen Projects.
- Sichtbarkeit von Budget, Report und Hourly Rate muss granular einstellbar sein, als **globale Settings für alle Members**, nicht pro User. Admin und Manager sehen alles, ohne Schalter. Wer mehr sehen muss, bekommt die Role Manager.
- Zu entscheiden: welche Schalter, ihre Defaults, ihr Ort in den Settings.

## Answer

| Bereich | Admin | Manager | Member |
|---|---|---|---|
| Customers, Projects, Tasks | alles | alles | nur sichtbare lesen: Name, Customer, Tasks mit Billable; nie Customer-Adressen oder -Rates |
| Default Tasks | alles | alles | – |
| Budgets | alles | alles | Schalter „Budget sehen“: Budgets in Stunden; zusammen mit „Beträge sehen“ auch Budgets in Betrag; sonst unsichtbar, auch keine Prozente |
| Time Entries | siehe [Time Entries im Team](05-time-entries-team.md) | dito | eigene auf sichtbaren Projects; Hourly Rate nie änderbar, sichtbar nur mit „Beträge sehen“ |
| Ausgaben | alle lesen, ändern | alle lesen, ändern (z. B. Billable → eigene Kosten) | eigene erfassen, ändern, löschen, solange nicht abgerechnet; sieht nur eigene, Betrag immer |
| Rechnungen, Angebote | alles | alles | unsichtbar (kein Menü, keine API) |
| Reports | alles | alles | immer eigene Time Entries und Ausgaben; „Project-Report sehen“: Stunden aller User auf sichtbaren Projects; Beträge nur mit „Beträge sehen“ |
| Settings „Allgemein“ | ändern | nur `GET`, Tab ausgeblendet | nur `GET` |
| Settings „Tasks“ | alles | alles | – |
| Settings „Team“ | alles, Schalter ändern | sieht alle User; nur Members anlegen, Assignments, Reset, deaktivieren, löschen; Schalter nur lesen | – |
| Role ändern, Admin/Manager anlegen | ja | nein | nein |
| Backup | ja | nein | nein |

- **Ausgabe hat einen Besitzer** (`user_id`, GLOSSARY nachgezogen). Die Migration ordnet bestehende Ausgaben dem Platzhalter-Admin zu, wie Time Entries.
- **Schreibrechte der Members sind fest**, nicht schaltbar. Wer Stammdaten pflegt, wird Manager.
- **Drei globale Schalter für alle Members**, Default aus: „Beträge sehen“ (Hourly Rate und Wert von Time Entries überall, wo der Member Stunden sieht), „Budget sehen“ (Budgets in Stunden; in Betrag nur zusammen mit „Beträge sehen“), „Project-Report sehen“. Ort: Settings-Tab „Team“, Abschnitt „Was Members sehen“, mit Vorschau, was ein Member dann sieht. Nur Admins ändern sie.
- **Fehler:** unsichtbare Ressourcen `404` (bleibt wie in [Projektzugriff](03-project-access.md)); verbotene Aktion auf sichtbarer Ressource `403 { code: 'forbidden' }` (Fehlerform `{ code, message, details }` aus `packages/backend/src/http/api-error.ts`). Felder ohne Recht fehlen in der Response statt `null`. Die UI blendet Aktionen ohne Recht aus.
- **Weitergereicht:** Vorschau an [Settings-Tab „Team“](08-team-settings-tab.md); Ausgaben für andere erfassen an [Time Entries im Team](05-time-entries-team.md); Rates pro User und Task an [Hourly Rate pro User](06-hourly-rate-per-user.md).
