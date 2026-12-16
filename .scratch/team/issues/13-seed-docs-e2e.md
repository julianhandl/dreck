# Seed, Docs und e2e im Team

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Parent: [Team-Setup](../map.md)

## Question

Was braucht die Umsetzung an Seed, Tests und Dokumentation, damit `.specs/team.md` die Abschnitte „Tests“ und „Order of implementation“ ohne offene Frage füllt?

- **Seed** (`bun run --filter @dreck/backend seed`, `dev:seed`): welche User mit welcher Role, Assignment, Hourly Rate pro User und User-Budget? Solo-Seed weiter als Default, Team-Seed als Option? Welche festen Passwörter?
- **e2e** (Playwright, `bun run test:e2e`): Login je Role als Fixture (`storageState` pro Role?), wie Setup- und Reset-Link im Test aus dem Log kommen, welche Fälle Role × Aktion e2e und welche nur als API-Test laufen (Matrix aus [Rechte je Role](04-permissions-matrix.md)).
- **Docs:** README-Quickstart und `docs/self-hosting.md` ohne Secret neu, mit Startweg für Docker Desktop und `DRECK_PUBLIC_URL` (siehe [Setup- und Recovery-Seite](09-setup-recovery-page.md)); neue Seite zu Team, Roles und Rechten; welche Screenshots (`bun run docs:screenshots`) neu oder ersetzt?
- **Release Notes** zu den Breaking Changes: Login statt Instance Secret, Bearer-Secret entfällt, einmaliges Setup nach dem Update.
- **Etappen:** In welcher Reihenfolge wird umgesetzt (z. B. Login/Migration → Roles/Rechte → Assignments → Time Entries → Rates/Budgets → Team-Tab → Rechnungen), und welcher grüne Check schließt jede Etappe ab?

## Vorgaben aus [Persönliche Einstellungen pro User](11-personal-settings.md)

- Neue Seite „Mein Konto“ (`/account`) mit Profil, Passwort, API-Tokens, Abmelden; Logout zieht aus Settings „Allgemein“ dorthin: Screenshot und Docs nachziehen.
- e2e mindestens: Sprache pro User umstellen, während Rechnung und CSV in der Sprache der Instanz bleiben; E-Mail ändern verlangt das Passwort; Passwortwechsel beendet andere Sessions; Token anlegen, nutzen, widerrufen; Reset-Link löscht Tokens; Member sieht Settings nicht.

## Vorgaben aus [Backup und Restore im Team](12-backup-restore-team.md)

- Doku: Hinweis „Backup enthält Hashes“ (README, `docs/self-hosting.md`), Satz zum Restore-Stand, CronJob mit `Bearer dreck_…` und Service-Admin-Empfehlung.
- Tests: Restore eines Pre-Team-Backups ergibt Platzhalter-Admin und Setup-Link; `backup-before-*.db` hat Rechte `0600`; Backup-Download mit Admin-Token ok, mit deaktiviertem Admin `403`.

## Answer

- **Seed:** `bun run seed` bleibt Solo-Default (ein Admin, ein Jahr Daten). Option `--team` ergänzt obendrauf; neues Script `dev:seed:team`. Team-Seed-User, alle mit Passwort `dreck-dev-password` (nur Seed): `admin@dreck.test` (Admin), `manager@dreck.test` (Manager), `anna@dreck.test` (Member, „Alle Projects“, User-Stundenbudget), `ben@dreck.test` (Member, „Ausgewählte“ mit zwei Projects, User-Rate auf einem Project und einer Task), `invited@dreck.test` (Invited), `former@dreck.test` (Deactivated); dazu Time Entries von Anna und Ben über mehrere Monate.
- **Seed ohne Secret:** erster Admin per Setup-Funktion in-process (kein Link, kein Log), persönlicher API-Token im Speicher, danach nur die öffentliche API (Invarianten bleiben). Team-User über die Einladungs-API, Passwort über den Accept-Invite-Endpunkt.
- **e2e-Login:** `auth.setup.ts` macht das Setup einmal über die UI mit dem Link aus dem Server-Log. Der Server schreibt sein Log in `$DATA_DIR/server.log`, Helper `readLink('setup' | 'invite' | 'reset')` parst die jüngste Zeile. Weitere User per API angelegt, je Role ein `storageState` (`admin.json`, `manager.json`, `member.json`), gewählt per `test.use`. Login-, Einladungs- und Reset-Flow in eigenen Specs über die UI. `DRECK_SECRET` und `E2E_SECRET` entfallen, feste Test-Zugangsdaten statt dessen.
- **Role × Aktion:** die volle Matrix aus [Rechte je Role](04-permissions-matrix.md) als API-Test (`bun test`, tabellengetrieben, ein Test je Zelle, `403`/`404`). e2e je Role nur Sichtbares (Navigation, Settings-Tabs, ausgeblendete Spalten und Buttons) plus eine verbotene Aktion pro Bereich. Assignment-Fälle (Zugriff verloren, Timer stoppt, `404` auf fremde Projects) komplett e2e. Zusätzlich die e2e-Fälle aus [Persönliche Einstellungen pro User](11-personal-settings.md) und [Backup und Restore im Team](12-backup-restore-team.md).
- **Docs:** neue Seite `docs/team.md` (Roles, Rechte-Tabelle, Assignments, Mein Konto, Einladung). `README.md` und `docs/self-hosting.md`: Quickstart ohne Secret, Startweg für Docker Desktop, `DRECK_PUBLIC_URL`, Abschnitt „Secret“ entfällt, „single-user“ umgeschrieben (eine Instanz pro Team; Solo bleibt ein Container), Hinweise aus dem Backup-Ticket. Neue Screenshots: Setup-Seite, Team-Tab (Liste, aufgeklappte Zeile), „Was Members sehen“, Mein Konto, Rate-Tabelle in „Edit project“, User-Budget, Zeitseite mit User-Umschalter. Ersetzt: `login.png`, `settings.png` (Logout weg). `docs.shots.ts` läuft gegen das Team-Seed und startet mit dem Admin-Login.
- **Release Notes:** neue Datei `CHANGELOG.md` im Repo-Root (Keep a Changelog, Englisch wie die Docs) mit Abschnitt „Unreleased“ und den Breaking Changes: Login statt Instance Secret, Bearer-Secret entfällt (persönliche `dreck_…`-Tokens), einmaliges Setup nach dem Update. Zusätzlich Abschnitt „Upgrading“ in `docs/self-hosting.md`.
- **Etappen**, jede endet auf grünen Tests:
  1. Schema, Migration (Platzhalter-Admin, Besitzer), Passwort-Hashing, `sessions`, API-Tokens. Check: Backend-Tests grün, Pre-Team-Backup migriert.
  2. Setup, Login, Einladung, Reset, Mein Konto, Seed (Solo + `--team`), e2e-Fixtures. Check: e2e Login-, Setup- und Reset-Specs grün, alle bestehenden e2e laufen mit neuem Login.
  3. Roles und Rechte-Matrix (Middleware, `403`/`404`, Schalter), Assignments. Check: Matrix-API-Tests grün, e2e je Role.
  4. Time Entries im Team (Timer pro User, Buchen für andere, Report, CSV). Check: Time-Entry-Tests und -e2e grün.
  5. Hourly Rate und Budget pro User, Rechnungen („Rates zusammenfassen“). Check: Rate-Vorrang- und Budget-Tests grün.
  6. Team-Tab mit Mock-Vorschau, Backup-Anpassungen. Check: Team-Tab-e2e und Backup-Tests grün.
  7. Docs, Screenshots, `CHANGELOG.md`, Upgrading, GLOSSARY. Check: `bun run docs:screenshots` und `bun run check` grün.
