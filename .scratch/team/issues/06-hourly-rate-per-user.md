# Hourly Rate pro User

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 03
Parent: [Team-Setup](../map.md)

## Question

Wo sitzt die Hourly Rate eines Users in der Vererbung (heute: Customer → Project → Task → Time Entry, siehe GLOSSARY „Hourly Rate" und `docs/hourly-rates.md`)? Global pro User oder pro User und Project? Gewinnt sie gegen die Rate des Tasks oder umgekehrt? Wie wirkt sich eine Änderung auf bestehende Time Entries aus (bestehender Übernehmen-Dialog)?

## Vorgaben aus [Rechte je Role](04-permissions-matrix.md)

- Ein Member ändert nie eine Hourly Rate. Admin und Manager legen sie fest.
- Vorschlag des Users: In den Project-Settings ein Schalter „Rates pro User“; an zeigt eine Tabelle User × Task, jedes Feld mit der vererbten Rate als Placeholder, die gilt, solange nicht überschrieben. Einzelne Tasks lassen sich pro User überschreiben.
- Offen dazu: zusätzlich eine globale Rate pro User (Map-Note „Hourly Rate pro User“) oder nur pro User × Task im Project? Enthält die Tabelle nur Members oder alle User mit Zugriff (auch Admins und Manager buchen)?

## Vorgaben aus [Time Entries im Team](05-time-entries-team.md)

- Admin und Manager legen Time Entries für andere User an; die Rate ist dann die des Besitzers, nicht die des Buchenden.
- Der Besitzer eines Time Entries ist unveränderlich; beim Wechsel von Project oder Task wird die Rate wie heute neu ermittelt (`entryRate` in `packages/backend/src/features/time-entries/time-entries.service.ts`).

## Answer

- **Nur pro Project.** Die Hourly Rate eines Users gibt es nur innerhalb eines Projects. Es gibt keine globale Rate pro User, keine pro User × Customer und keine Rate-Stufen fürs Team (siehe Out of scope der Map). Wer einen Junior überall günstiger abrechnet, pflegt das pro Project.
- **Tabelle User × (Project + Tasks)** in „Edit project“: Zeilen sind User, die erste Spalte ist „Project“ (gilt auch für Time Entries ohne Task), danach eine Spalte pro aktivem Task. Archivierte Tasks erscheinen nicht, ihre Overrides bleiben gespeichert. Leere Felder zeigen als Placeholder die Rate, die aktuell gelten würde. Ein eingetragener Wert wird gespeichert, auch wenn er dem Placeholder gleicht.
- **Vorrang beim Anlegen eines Time Entries** (Erweiterung von `entryRate`/`taskRateMinor` in `packages/backend/src/features/time-entries/time-entries.service.ts`, mit dem Besitzer des Time Entries):
  1. Zelle User × Task
  2. eigene Rate des Tasks
  3. Project-Rate des Users
  4. Rate des Projects
  Beispiel: Task „Reisezeit“ 50 €, Junior im Project 80 € → Reisezeit 50 €, alles andere 80 €. Leere Felder fallen live auf die nächste Stufe zurück, wie heute ein Task ohne eigene Rate. Kopiert wird wie bisher erst in den Time Entry.
- **Kein gespeicherter Schalter:** Der Abschnitt „Rates pro User“ ist einklappbar. Er erscheint nur, wenn mehr als ein User existiert (Regel der Team-UI), und ist geöffnet, sobald mindestens ein Override existiert. „Ausschalten“ heißt, die Felder leeren. Beim Solo-User ist der Abschnitt unsichtbar.
- **Zeilen:** alle aktiven User mit Zugriff auf das Project, also Admins, Manager und Members mit Assignment („Alle“ oder dieses Project). Deaktivierte User und Members ohne Zugriff erscheinen nicht. Ihre Overrides bleiben gespeichert und erscheinen nach Reaktivierung oder neuer Assignment wieder. Beim Löschen eines Users werden seine Overrides mitgelöscht (cascade). Sie zählen nicht als Daten für `409 has_dependencies`.
- **Ändern:** Zelle setzen, ändern oder leeren stellt dieselbe Frage wie bei einer Task-Rate („Auf bestehende Time Entries übernehmen?“: Zeitraum, Vorschau, von Hand korrigierte geschützt, „Auch diese überschreiben“). Betroffen sind nur die Time Entries dieses Users im Project bzw. in diesem Task. Mehrere geänderte Zellen und Task- oder Project-Rates landen in einem gemeinsamen Dialog. Ändert sich die Rate von Project oder Customer, behalten Time Entries mit User-Override ihre Rate, so wie heute Time Entries eines Tasks mit eigener Rate.
- **Rechte:** Admin und Manager pflegen die Tabelle (Matrix aus [Rechte je Role](04-permissions-matrix.md)), Members nie. Ob ein Member seine Rate sieht, regelt „Beträge sehen“.
- **Team-Tab ohne Rates:** keine zweite Stelle, auch keine Übersicht „Rates dieses Users in allen Projects“.
- **GLOSSARY:** kein neuer Begriff. Die Definition von „Hourly Rate“ ist um die Rate pro User und die Vorrangkette erweitert.
