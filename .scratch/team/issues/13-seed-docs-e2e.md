# Seed, Docs und e2e im Team

Label: wayfinder:grilling
Type: grilling
Status: open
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
