# Team-Setup

Label: wayfinder:map

## Destination

Eine umsetzbare Feature-Spec `.specs/team.md` (Detailgrad wie `.specs/estimates.md`, siehe AGENTS.md): mehrere User mit Role auf einer Instanz, Projektzugriff, Rechte, Hourly Rate und Budget pro User. Die Reihenfolge der Umsetzung ist in Etappen gegliedert, jede endet auf grünen Tests.

**Erreicht (2026-11-20):** [`.specs/team.md`](../../.specs/team.md). Alle Tickets gelöst, kein Fog offen. In der Spec neu entschiedene und korrigierte Punkte sind dort in der Entscheidungstabelle mit „neu“ bzw. „korrigiert“ markiert.

## Notes

- Domäne: Dreck, selbst gehostete Zeiterfassung (Bun, Hono, Drizzle/SQLite, React). Begriffe aus `GLOSSARY.md`; neue Begriffe dort sofort nachziehen (Skill `domain-modeling`).
- Jede Grilling-Session lädt die Skills `grilling` und `domain-modeling`.
- Eine Instanz = genau ein Team. Jede Person ist ein User mit Login; Role ist genau eine von Admin, Manager, Member.
- „Rate pro Person" heißt Hourly Rate pro User (was der Customer zahlt), keine Cost Rate, keine Day Rate.
- **Fokus: Das Setup muss für Solo-User so einfach und unkompliziert wie möglich bleiben.** Zielgruppe sind auch Leute ohne Technikkenntnisse, die Dreck nur per Docker (in WSL, Docker Desktop) starten. Jede Entscheidung zu Setup, Login und Recovery wird daran gemessen.
- Solo bleibt Solo: kein Schalter „Team aktivieren". Admins sehen immer einen Settings-Tab „Team"; Team-UI (User-Spalten, -Filter) erscheint, sobald mehr als ein User existiert; deaktivierte zählen mit (siehe [Time Entries im Team](issues/05-time-entries-team.md)).
- Ist-Zustand, im Code geprüft: keine User, Login mit Instance Secret (`packages/backend/src/features/auth/`), zustandsloses Session-Cookie, signiert mit dem Secret (`session-cookie.ts`), Bearer-Token = Secret; höchstens ein laufender Time Entry pro Instanz (`time_entries_single_running` in `time-entries.table.ts`); Budget nur am Project.
- **Test-driven:** Teams und Rechte werden komplex, deshalb wird test-driven umgesetzt (Skill `tdd`). Jede neue Funktion ist durch Unit-Tests und e2e-Tests abgedeckt; die Spec listet jeden Fall, besonders je Role × Aktion und für Assignments.
- So viel wie möglich parallel planen: alle unblockierten Tickets dürfen gleichzeitig in eigenen Sessions laufen.

## Decisions so far

<!-- eine Zeile pro gelöstem Ticket -->

- [Passwort-Hashing und Sessions pro User in Bun/Hono](issues/02-password-sessions-research.md): `Bun.password` mit argon2id-Defaults, ohne Dependency; serverseitige `sessions`-Tabelle mit SHA-256-gehashtem Zufallstoken statt zustandslosem Cookie; API-Tokens `dreck_…` als SHA-256; Login-Throttle pro Account.
- [Login, Setup und Migration](issues/01-login-setup-migration.md): Login mit E-Mail und Passwort, das Instance Secret entfällt ganz; Setup und Admin-Recovery über einmalige Links im Container-Log mit Anleitung; die Migration legt einen Platzhalter-Admin an, dem alle Daten gehören; persönliche API-Tokens statt Bearer-Secret; Einladung und Reset per Link; neuer Begriff Deactivated.
- [Projektzugriff](issues/03-project-access.md): Assignment nur für Members, pro Member „Alle Projects“ oder „Ausgewählte“, gepflegt am User; Admin und Manager sehen alles; fremde Projects sind für Members unsichtbar (`404`); bei Zugriffsverlust bleibt Eigenes lesbar und gesperrt, der Timer stoppt.
- [Rechte je Role](issues/04-permissions-matrix.md): Matrix Role × Bereich × Aktion; Manager wie Admin ohne Settings „Allgemein“, Backup, Roles und Admin/Manager-Verwaltung; Members lesen Stammdaten nur, sehen keine Rechnungen/Angebote, erfassen eigene Ausgaben (Ausgabe hat jetzt einen Besitzer); drei globale Schalter „Beträge sehen“, „Budget sehen“, „Project-Report sehen“, Default aus; `404` unsichtbar, `403` verboten.
- [Time Entries im Team](issues/05-time-entries-team.md): ein Timer pro User; Admin und Manager buchen für andere nur mit Dauer und korrigieren gestoppte, nicht abgerechnete Einträge aller User, fremde laufende sind gesperrt (`409 running`); Besitzer unveränderlich; Zeitseite pro User umschaltbar; Report mit Filter und Zeilen pro User, CSV-Spalte „User“ immer.
- [Hourly Rate pro User](issues/06-hourly-rate-per-user.md): nur pro Project, Tabelle User × (Project + Tasks) in „Edit project“, einklappbar statt Schalter; Vorrang User×Task → Task → User im Project → Project; Änderungen über den bestehenden Übernehmen-Dialog; Team-Tab ohne Rates.
- [Budget pro User](issues/07-budget-per-user.md): User-Budget nur in Stunden pro User × Project, unabhängig vom Budget des Projects, eigener Schalter „Jeden Monat neu“ pro Project; zählt alle eigenen Stunden; Member sieht sein eigenes immer; der Server rechnet künftig jeden Budget-Verbrauch; Hinweis auf der Zeitseite, nicht im Report.
- [Settings-Tab „Team“](issues/08-team-settings-tab.md): eine Seite, User-Liste oben im festen Spaltenraster mit aufklappbaren Zeilen, „Was Members sehen“ mit Mock-Vorschau unten; Role, Assignment und Schalter erst mit „Speichern“; Link bleibt in der Zeile bis zum Verlassen; neuer Status Invited; Manager reaktiviert Members; archivierte Projects ausgeblendet; herabgestufte Members bekommen „Alle Projects“.
- [Setup- und Recovery-Seite](issues/09-setup-recovery-page.md): eine Dialog-Karte mit drei Schritten: Startweg als Radio-Karten mit README-Befehl, Log öffnen mit Beispiel, Link in die Adresszeile (Mock-Browser, kein Einfügefeld); Setup ohne Name, ein Passwortfeld mit „anzeigen“; Log nur Englisch ohne E-Mail; `DRECK_PUBLIC_URL`; Setup-Link ohne Ablauf, nur der neueste gilt; Routen `/setup`, `/invite`, `/reset`.
- [Rechnungen im Team](issues/10-invoices-team.md): kein Filter und kein Name des Users im Import; Positionen trennen weiter nach Rate; neue Option „Rates zusammenfassen“, die gemischte Gruppen als centgenaue Pauschale mit Stunden im Text ausgibt und nur erscheint, wenn sie die Vorschau ändert.
- [Persönliche Einstellungen pro User](issues/11-personal-settings.md): Sprache pro User mit „Wie die Instanz“ als Default, Dokumente und CSV immer in der Sprache der Instanz; Zeitzone nur instanzweit; Seite „Mein Konto“ (`/account`) für alle Roles mit Profil, Passwort, API-Tokens und Abmelden, Link über den Namen in der Navigation; API-Tokens ohne Ablauf mit den Rechten des Users, ein Reset-Link löscht sie mit.
- [Backup und Restore im Team](issues/12-backup-restore-team.md): Backup bleibt unveränderte Vollkopie mit Hashes und Sessions, Schutz per Doku-Hinweis; keine Restore-Erkennung, Stand des Backups gilt; Pre-Team-Backup läuft einfach durch die Migration; CronJob nutzt den persönlichen Admin-Token; `backup-before-*.db` neu mit `0600`.
- [Seed, Docs und e2e im Team](issues/13-seed-docs-e2e.md): Solo-Seed bleibt Default, `--team` ergänzt sechs User; e2e mit Setup über Log-Link und `storageState` je Role; Matrix als API-Test, e2e nur Sichtbares und Assignments; neue `docs/team.md`, Screenshots, `CHANGELOG.md`; sieben Etappen von Schema bis Docs, jede mit grünem Check.

## Not yet specified

<!-- leer: der Fog ist vollständig in Tickets übergegangen; die Spec ist geschrieben -->


## Out of scope

- SSO/OAuth, Selbstregistrierung, Mail-Versand von Einladungen
- Approval von Stundenzetteln
- Urlaub/Abwesenheiten, Payroll
- Mehrere Teams/Mandanten pro Instanz
- Personen ohne Login
- Cost Rate / Profitabilität pro User
- Assignments am Project pflegen (zweite Stelle neben dem User), siehe [Projektzugriff](issues/03-project-access.md)
- Sichtbarkeits-Schalter pro einzelnem User statt global für alle Members, siehe [Projektzugriff](issues/03-project-access.md)
- Globale Hourly Rate pro User, pro User × Customer und Rate-Stufen fürs Team (Junior/Senior): kollidieren mit Customer-Rates; später nachrüstbar als Vorbefüllung der Tabelle, siehe [Hourly Rate pro User](issues/06-hourly-rate-per-user.md)
- Budget pro Task und pro User × Task: eigenes Feature ohne Team-Bezug, vorerst nicht, siehe [Budget pro User](issues/07-budget-per-user.md)
- Zeitzone pro User, Sprache pro Customer, Selbst-Löschen oder -Deaktivieren in „Mein Konto“, siehe [Persönliche Einstellungen pro User](issues/11-personal-settings.md)
