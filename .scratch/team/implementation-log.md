# Umsetzungs-Log Feature „Team“

Spec: `.specs/team.md`. Orchestrierung: Claude Opus (plant, prüft Diff/Checks/Browser, committet). Ausführung: Sonnet-Sub-Agents, ein Agent pro Schritt; parallel nur bei getrennten Dateien.

## Etappe 1 – Schema, Migration, Auth-Kern (Commit `890a999`)

| Schritt | Ausführung | Inhalt | Ergebnis |
|---|---|---|---|
| S1 | Sonnet (parallel zu S2) | Fehlercodes, Zod-Schemas `auth.ts`/`me.ts`, `access.ts` (Role), `suggestName` | T-NAME-01 grün |
| S2 | Sonnet (parallel zu S1) | Tabellen, Migration `0006_team`, `chmod 0600` | T-MIG-01–04 grün; `ifnull`-Index in SQL von Hand korrigiert (drizzle-kit-Bug) |
| S3 | Sonnet | Auth-Services (Passwörter, Tokens, Sessions, API-Tokens, Links, Throttle) | Unit-Tests grün |
| S4 | Sonnet | Config, Middleware, Router-Typ, Login/Logout, Test-App, Actor statt Platzhalter, Seed | T-AUTH-06–11, 17, 18 grün |
| S5 | Sonnet (parallel zu S6) | Setup-, Link-, Forgot-Routen, Bremse E14 | T-AUTH-01–05, 12–17 grün |
| S6 | Sonnet (parallel zu S5) | `/me*` | T-ME-01–10 grün, T-ME-09 `todo` bis Etappe 3 |
| Simplify | Sonnet | Duplikate zusammengeführt (`nowSeconds`, `emailEquals`, Test-Helfer) | Checks grün |

Entscheidungen des Users nach Etappe 1: T-ME-09 später; Setup-Lücke (kein Admin mit Passwort nach Setup) wird akzeptiert; `email` bei invite/reset verboten passt; E-Mail-Änderung verlangt immer das Passwort; `ifnull`-Korrektur bleibt (keine Auswirkung auf spätere Migrationen).

## Etappe 2 – Login-UI, Setup, Konto, e2e

| Schritt | Ausführung | Inhalt | Ergebnis |
|---|---|---|---|
| F1 | Sonnet | UI-Texte `login.*`/`account.*`, `PasswordField`, `CopyButton`/`useCopy` | T-H-14 grün |
| F2 | Sonnet | Routing öffentlich/geschützt, `SessionProvider`, LoginDialog mit E-Mail, Sprache pro User, Dokumente in Instanzsprache | T-I18N-01 grün |
| F3 | Sonnet (parallel zu F4) | Setup-, Forgot-, Link-Seiten, Log-Hilfe, Mock-Browser | T-H-02–04 grün |
| F4 | Sonnet (parallel zu F3) | Mein Konto, Logout-Umzug, Name-Link | T-H-05, T-H-06 grün |
| – | Opus (Ausnahme, künftig nicht mehr) | `team.roles.*` vorgezogen, `settings.logout` entfernt | Checks grün |
| F5 | Sonnet | e2e-Infrastruktur (`tee`-Log, `readLink`), Specs Login/Konto, Docs-Config | 41 e2e grün; Fehler in `AppLayout` und `PasswordField` behoben |
| Browser | Opus (nur Prüfung) | Setup-Seite 1425/375 px, Reduced Motion, Setup-Link einlösen, Konsole | 3 Befunde → F6 |
| F6 | Sonnet | Overflow (`minmax(0,1fr)`, `overflow-x-auto`), `DRECK_PUBLIC_URL` als `<code>`, kein Refetch nach Link-Einlösen (`useSubmit` Option `keepQueries`), Pause-Knopf als Button | Browser ohne Überlauf/Konsolenfehler; 41 e2e grün |
| Simplify | Sonnet | ungenutzte Texte entfernt, kleine Extraktionen | Checks + e2e grün |

Abnahme Etappe 2 (Opus geprüft): `bun run check`, `bun run test`, `bun run test:e2e` grün; Seed-Login `admin@dreck.test` klappt; Setup-Seite ohne Konsolenfehler, auch mit `prefers-reduced-motion`. Abweichung: `PasswordField` hat keine `error`-Prop mehr (8.2), Fehler kommen über das Formular wie bei `TextField` (sonst blieb das Feld dauerhaft invalid). T-E2E-07 läuft als Admin, bis es Members gibt (Etappe 3).
| Secrets | Sonnet | Commit-Hook (Vault Radar) blockierte Passwort-Literale in e2e; User-Entscheidung: generieren. `E2E_ADMIN_PASSWORD ??= randomUUID()` in `playwright.config.ts` (Worker erben die Umgebung), Wechsel-Passwörter per `randomUUID()` | e2e 2× grün; Abweichung von Spec 10.1 (`ADMIN.password` kein Literal mehr) |
