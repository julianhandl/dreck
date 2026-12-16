# Feature-Spec: Team

Mehrere User mit Role auf einer Instanz, Projektzugriff über Assignments, Rechte je Role, Hourly Rate und User-Budget pro User. Das Instance Secret entfällt; jeder User meldet sich mit E-Mail und Passwort an.

Quelle der Entscheidungen: Map [Team-Setup](../.scratch/team/map.md) mit den Tickets 01–13 in `.scratch/team/issues/`. Diese Spec ist vollständig; die Tickets sind nur Hintergrund. Widerspricht ein Ticket dieser Spec, gilt die Spec (Abweichungen stehen in der Entscheidungstabelle mit „neu“ oder „korrigiert“).

---

## 0. Arbeitsregeln für die Umsetzung

Diese Regeln gelten für jede Etappe. Wer sie bricht, liefert nicht ab.

1. **Reihenfolge einhalten.** Etappen aus [Abschnitt 11](#11-reihenfolge-der-umsetzung) strikt nacheinander. Eine Etappe ist fertig, wenn ihr Check grün ist **und** alle früheren Checks grün bleiben. Kein Vorgriff auf spätere Etappen.
2. **Test-driven** (Skill `tdd`): für jede Regel zuerst der rote Test aus [Abschnitt 10](#10-tests), dann der Code. Test-IDs (`T-…`) stehen als Präfix im Testnamen, z. B. `test('T-AUTH-03 falsches Passwort → 401', …)`.
3. **Nichts erfinden.** Jeder Endpunkt, jedes Feld, jeder Fehlercode, jeder UI-Text steht in dieser Spec. Fehlt etwas, das du brauchst: anhalten und fragen, nicht raten. Kein neues npm-Paket.
4. **Bestehende Muster wiederverwenden**, die in den Regeln genannt sind (Pfad steht dabei). Kein zweiter Mechanismus neben einem bestehenden.
5. **Begriffe aus `GLOSSARY.md`** (User, Role, Member, Assignment, Invited, Deactivated, Setup-Link, Einladungslink, Reset-Link, API-Token, User-Budget). Code und API englisch: `user`, `role`, `assignment`, `apiToken`, `userBudget`.
6. **TypeScript-Regeln aus `AGENTS.md`**: kein `any`, `type` statt `interface`, explizite Return Types, JSDoc mit `@example` an Komponenten wie im Bestand.
7. **Logik in Hooks** (`use*.ts`), Komponenten nur Markup (Muster: `features/settings/useSettingsPage.ts` + `SettingsPage.tsx`). Jeder neue Hook hat einen Unit-Test.
8. **Felder ohne Recht fehlen in der Response** (Key nicht vorhanden), nie `null` statt Wert. In den Zod-Schemas sind solche Felder `.optional()` mit Beschreibung „Fehlt ohne Recht“.
9. **Nach jeder Frontend-Etappe** die Seite im Browser über Chrome DevTools MCP prüfen (Konsole ohne Fehler), wie in `AGENTS.md` verlangt.
10. **Checks** am Ende jeder Etappe: `bun run check`, `bun run test`, und wo die Etappe es nennt `bun run test:e2e`.

---

## 1. Entscheidungen

Herkunft: Ticketnummer oder **neu** (in dieser Spec entschieden, Veto möglich) bzw. **korrigiert** (Widerspruch zwischen Tickets aufgelöst).

### 1.1 Login, Setup, Sessions

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E01 | Login mit E-Mail (eindeutig ohne Groß-/Kleinschreibung, nicht verifiziert) und Passwort; Pflichtfeld Name. | Eindeutig, ohne Mail-Versand. | 01 |
| E02 | Instance Secret entfällt ganz: `load-secret.ts`, `<data>/secret`, `DRECK_SECRET`, `DRECK_SECRET_FILE` werden gestrichen. Sind die Variablen gesetzt, loggt der Start `DRECK_SECRET and DRECK_SECRET_FILE are no longer used and are ignored.` und läuft weiter. | Hat keine Aufgabe mehr; alte Compose-Dateien brechen nicht. | 01 |
| E03 | Die Migration legt einen Platzhalter-Admin (`id` 1, Name `Admin`, ohne E-Mail und Passwort) an und ordnet ihm alle Time Entries und Ausgaben zu. Neue und migrierte Instanzen verhalten sich gleich. | `user_id` sofort `NOT NULL`. | 01 |
| E04 | **Setup nötig** ⇔ kein aktiver Admin hat ein Passwort. Solange das gilt, zeigt jede Route (außer `/setup/<token>`) die Setup-Seite, und jede API außer den öffentlichen Pfaden antwortet `401`. | Eine Bedingung statt Flag. | 01, neu (Formel) |
| E05 | Setup-Link: bei jedem Start (wenn Setup nötig) und per Knopf ein neuer im Log; läuft nicht ab; nur der neueste gilt; gültig nur solange Setup nötig. Er gehört dem Platzhalter-Admin (der User mit `email IS NULL`). | Solo-User ohne Technik kommt ohne Mail durch. | 01, 09 |
| E06 | Setup fragt nur E-Mail und Passwort. Name = Vorschlag aus dem lokalen Teil der E-Mail: an `.`, `_`, `-`, `+` trennen, Teile mit großem Anfangsbuchstaben, mit Leerzeichen verbunden (`julia.beispiel@x.at` → `Julia Beispiel`); leer → `Admin`. | Wenigste Felder. | 09 |
| E07 | Passwort: 15 bis 256 Zeichen (Länge des JS-Strings), keine Zusammensetzungsregeln, kein Truncate; ein Feld mit Checkbox „Passwort anzeigen“, keine Wiederholung; Prüfung beim Absenden. | NIST/OWASP; Maximum ≥ 64. | 02, 09, neu (256) |
| E08 | Hashing mit `Bun.password.hash(pw)` (argon2id-Defaults) und `Bun.password.verify`, immer async; `verify` in `try/catch`, Fehler = falsch. | Keine Dependency. | 02 |
| E09 | Serverseitige Tabelle `sessions`; Cookie `dreck_session` = 32 Zufallsbytes base64url; DB speichert SHA-256 (hex). 90 Tage fix, kein Sliding. Cookie-Optionen wie heute in `session-cookie.ts` (`httpOnly`, `SameSite=Strict`, `secure` außer auf `localhost`/`127.0.0.1`), aber unsigniert. | Widerruf einzelner Sessions. | 01, 02 |
| E10 | Logout löscht die Session-Zeile und den Cookie. | Heute bleibt ein kopierter Cookie gültig. | 02 |
| E11 | Setup, Einladung und Reset melden den User nach dem Absenden direkt an (Session-Cookie) und leiten auf `/`. | Ein Schritt weniger; Text „Passwort speichern und anmelden“ aus Prototyp. | **neu** |
| E12 | Login-Throttle pro E-Mail (kleingeschrieben, auch unbekannte): 10 Fehlversuche in 15 Minuten sperren diese E-Mail (`429` mit `Retry-After`). Zusätzlich global 100 Fehlversuche pro Minute. Bei unbekannter E-Mail ein Dummy-`verify` gegen einen festen Hash. Unbekannte E-Mail, falsches Passwort, Invited und Deactivated liefern dieselbe `401 unauthorized`. | Kein Aussperren des Teams; keine User Enumeration. | 01, 02, **neu** (Zahlen) |
| E13 | Bearer-Token werden nicht gedrosselt. | 256 Bit Entropie. | 02 |
| E14 | Setup-Link- und Recovery-Anfragen: globale Bremse 10 Anfragen pro Minute (jede Anfrage zählt), `429` mit `Retry-After`. | Log-Spam verhindern. | 01 |
| E15 | „Passwort vergessen?“: Bei aktivem Admin mit Passwort schreibt Dreck einen Reset-Link (1 h, einmalig) in den Log. Antwort immer `204`. Das alte Passwort bleibt gültig, bis der Link eingelöst wird. | Niemand kann einen Admin per Anfrage aussperren. | 01, **neu** (altes Passwort bleibt) |
| E16 | Log-Zeilen nur Englisch, Marker `SETUP LINK` / `RESET LINK`, keine E-Mail im Log. Format siehe [6.4](#64-log-zeilen). | Sprachneutral, keine personenbezogenen Daten im Log. | 09 |
| E17 | `DRECK_PUBLIC_URL` (optional, `http(s)://host[:port]`, ohne Pfad; ein abschließender `/` wird entfernt). Ohne sie bauen Log-Links auf `http://localhost:<port>` auf. Ungültiger Wert → Startfehler `DRECK_PUBLIC_URL must be an http(s) URL without a path, got "<wert>"`. | Proxy, anderer Port, LAN-IP. | 09 |
| E18 | Routen `/setup/<token>`, `/invite/<token>`, `/reset/<token>`; der Server speichert den Zweck am Token, ein Token unter falscher Route ist ungültig. | Ein Token, ein Zweck. | 09 |
| E19 | Ein neuer Link (jeder Zweck) löscht alle anderen offenen Links desselben Users. | „Nur der neueste gilt.“ | 01, 09 |
| E20 | „Passwort vergessen?“ ist die öffentliche Route `/forgot`; der Login-Dialog verlinkt dorthin. | Die Antwortseite mit drei Schritten passt nicht in einen Dialog. | **neu** |

### 1.2 User, Status, Team-Tab

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E21 | Role: genau eine von `admin`, `manager`, `member`. | | Map |
| E22 | Status wird abgeleitet: `deactivated` wenn `deactivated_at` gesetzt; sonst `invited` wenn `password_hash IS NULL`; sonst `active`. | Kein zweites Feld. | 08 |
| E23 | Ein Reset-Link aus dem Team-Tab setzt `password_hash` sofort auf `NULL` und löscht alle Sessions; der User zeigt danach bis zum Einlösen den Status Invited. | Ticket 08: „macht Passwort und Sessions sofort ungültig“; Status folgt aus E22. | 08, **neu** (Status) |
| E24 | Einladungs- und Reset-Link aus dem Team-Tab gelten 7 Tage. Zweck: `invite`, wenn der User kein Passwort hat, sonst `reset`. Ein Endpunkt für beide. | Ein Mechanismus. | 01, **neu** (ein Endpunkt) |
| E25 | Den eigenen Reset-Link im Team-Tab gibt es nicht (`403 forbidden`); das eigene Passwort ändert man in „Mein Konto“. | Sonst sperrt man sich selbst aus. | **neu** |
| E26 | Deaktivieren löscht Sessions, API-Tokens und offene Links und stoppt den laufenden Timer jetzt. Die Auth prüft zusätzlich „User aktiv“. Ein Token eines deaktivierten Users ergibt daher `401`, der eines herabgestuften Admins `403` auf `/backup`. | Ticket 01/08 sagen „löschen“, 11 „sperren“; beides. Ticket 12 nannte für den deaktivierten Admin `403`; richtig ist `401`. | **korrigiert** |
| E27 | Reaktivieren: Admin alle, Manager nur Members. Reaktivieren erzeugt sofort einen Link und zeigt ihn in der Zeile: Zweck `reset`, wenn der User ein Passwort hatte, sonst `invite`; danach wird `password_hash` auf `NULL` gesetzt (Status Invited bis zum Einlösen). Das alte Passwort gilt nach dem Reaktivieren nicht mehr. | Ticket 01: „danach Reset-Link“; wer zurückkommt, setzt ein neues Passwort. | 01, 08, **neu** (Hash) |
| E28 | Löschen nur, solange dem User keine Time Entries oder Ausgaben gehören, sonst `409 has_dependencies` (FK `restrict`, Muster `deleteCustomer` in `packages/backend/src/features/customers/customers.service.ts`). Sessions, Tokens, Links, Assignments, Rates pro User und User-Budgets werden per `cascade` mitgelöscht. | | 01, 06, 07 |
| E29 | Der letzte aktive Admin lässt sich weder deaktivieren, herabstufen noch löschen, auch nicht von sich selbst: `409 last_admin`. | Keine Instanz ohne Admin. | 01, 08 |
| E30 | Manager: sieht alle User; legt nur Members an; ändert, setzt Links, deaktiviert, reaktiviert und löscht nur Members; ändert keine Role. Sonst `403 forbidden`. | | 04, 08 |
| E31 | Team-Tab: eine Seite `/settings/team`, Variante C des Prototyps (Branch `prototype/team-settings-tab`, Commit `8052bf4`, `packages/frontend/src/features/settings/team-prototype/VariantC.tsx`) als Vorbild für Layout. Texte und Verhalten aus dieser Spec gelten. | | 08 |
| E32 | Role und Assignment sind ein Entwurf bis „Speichern“ (ein `PATCH`). „Was Members sehen“ hat eigenes „Speichern“/„Verwerfen“; die Vorschau zeigt den Entwurf. Links, Deaktivieren, Reaktivieren, Löschen sind eigene Aktionen mit Bestätigung. | Fehlklick nimmt sonst Zugriff. | 08 |
| E33 | Der Link (Einladung/Reset) erscheint in der Zeile mit „Link kopieren“ und bleibt bis zum Verlassen der Seite oder „Ausblenden“. Die UI baut die URL aus `window.location.origin` + `/invite/<token>` bzw. `/reset/<token>`. | Server kennt nur den Hash; der Browser des Admins kennt die richtige Adresse. | 08, **neu** (URL im Browser) |
| E34 | Herabgestufter Admin/Manager → Member bekommt „Alle Projects“. Hochgestufter Member verliert seine Assignment-Zeilen. | | 08 |
| E35 | „Ausgewählte Projects“ mit 0 Projects ist erlaubt. Checkbox-Liste ohne archivierte Projects und ohne Customers ohne aktives Project, keine Suche; Assignments auf archivierte Projects bleiben gespeichert. „4 von 13“ zählt nur nicht archivierte Projects. | | 08 |
| E36 | Team-UI (Spalten, Filter, Felder „User“) erscheint, sobald mehr als ein User existiert; deaktivierte und eingeladene zählen mit, gelöschte nicht. `GET /me` liefert dafür `teamUi`. | Solo bleibt Solo. | 05, 08, **neu** (`teamUi`) |
| E37 | Admins sehen immer den Settings-Tab „Team“, auch Solo. | | Map |

### 1.3 Projektzugriff und Rechte

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E38 | Assignment nur für Members: `users.all_projects` (Boolean) plus Tabelle `assignments`. Admin und Manager sehen alles. | | 03 |
| E39 | Ein Member sieht: Projects mit Zugriff (alle, oder ausgewählte), deren Customers und alle Tasks. Fremde Projects existieren für ihn nicht: `404 not_found` bzw. `400` am Feld `projectId` bei Request-Bodies (Muster `requireProject`). | | 03 |
| E40 | **Gesperrte Projects**: Hat ein Member eigene Time Entries oder Ausgaben auf einem Project ohne Zugriff, liefert die API dieses Project mit `locked: true`. Er liest die eigenen Daten dort, ändert sie nicht (`403 forbidden`) und bucht nicht neu (`400` an `projectId`). | Ticket 03: „bleibt lesbar und gesperrt“; ohne Project-Name wäre es nicht lesbar. | **neu** (Mechanik) |
| E41 | Zugriffsverlust (Assignment entfernt, Wechsel auf „Ausgewählte“) stoppt einen laufenden Timer des Members auf einem nun unsichtbaren Project im selben Request, Zeitpunkt jetzt. | | 03 |
| E42 | Matrix Role × Bereich siehe [Abschnitt 5](#5-rechte-matrix). Eine Quelle: `packages/shared/src/access/access.ts`, von Server und UI genutzt. | Server und UI können nicht auseinanderlaufen. | 04, **neu** (eine Quelle) |
| E43 | Drei globale Schalter in `settings`, Default aus: `membersSeeAmounts` („Beträge sehen“), `membersSeeBudget` („Budget sehen“), `membersSeeProjectReport` („Project-Report sehen“). Nur Admin ändert sie. | | 04 |
| E44 | `404` für Unsichtbares (fremde Projects, Rechnungen und Angebote für Members); `403 { code: 'forbidden' }` für verbotene Aktionen auf Sichtbarem. | | 04 |
| E45 | Ein Member liest nie Hourly Rates von Customer, Project oder Task und nie Customer-Adressen. Die Rate an eigenen Time Entries sieht er nur mit „Beträge sehen“. | | 04 |
| E46 | Ausgabe hat einen Besitzer (`expenses.user_id`). Member sieht nur eigene Ausgaben, Betrag immer. | | 04 |
| E47 | Settings „Allgemein“: `GET /settings` für alle Roles; `PATCH` mit Feldern außer `defaultTasks` nur Admin; `PATCH` nur mit `defaultTasks` Admin und Manager. | Manager pflegt Default Tasks. | 04 |
| E48 | Backup (`GET /backup`) nur Admin, sonst `403 forbidden`. | | 01, 04 |
| E49 | Members sehen den Menüpunkt Settings nicht. Manager sieht in Settings die Tabs „Tasks“ und „Team“, Admin „Allgemein“, „Tasks“, „Team“. | | 04, 11 |

### 1.4 Time Entries, Ausgaben, Report

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E50 | Ein Timer pro User: Unique-Index auf `user_id` where `running_since IS NOT NULL`. Ein neuer Timer stoppt nur den eigenen. „Heute“ in der Zeitzone der Instanz. | | 05 |
| E51 | Admin und Manager legen Time Entries und Ausgaben für jeden aktiven User an (`userId` im `POST`), nur gestoppt mit Dauer, kein Timer für andere. Das Project muss für den Ziel-User sichtbar sein (`400` an `projectId`); deaktivierter oder unbekannter Ziel-User → `400` an `userId`. Member mit fremder `userId` → `403`. | | 05 |
| E52 | Admin und Manager ändern und löschen Time Entries und Ausgaben aller User, solange nicht abgerechnet. Fremder laufender Time Entry → `409 running`. Systemstopps (Deaktivieren, Zugriffsverlust) greifen trotzdem. | | 05 |
| E53 | Besitzer unveränderlich: `userId` nur im `POST`, nie im `PATCH` (Schema `strict`, `userId` im `PATCH` → `400`). | | 05 |
| E54 | Rate eines Time Entries für einen anderen User ist die des Besitzers. | | 05, 06 |
| E55 | Zeitseite zeigt genau einen User. Admin/Manager wählen „Zeit von“ (URL-Parameter `user`), Default der eigene. Beim fremden User: kein Timer-Feld oben, kein ▶, Dialog nur „Eintrag speichern“ mit Pflichtdauer; Feld „User“ vorbelegt; Project-Vorbelegung und Vorschläge aus dessen Time Entries. | | 05 |
| E56 | Ausgabenliste: Admin/Manager sehen alle Ausgaben mit Spalte und Filter „User“ (sobald Team-UI). Member nur eigene, ohne Spalte. | | 05 |
| E57 | Report: Filter „User“ (Einzelauswahl, URL `user`, API `userId`). Gliederung Customer → Project, darunter eine Zeile pro User, sobald im Zeitraum mehr als ein User auf dem Project gebucht hat. CSV hat immer die letzte Spalte „User“ (Name), auch Solo. | | 05 |
| E58 | Member im Report: ohne „Project-Report sehen“ nur eigene Time Entries und Ausgaben, kein Filter „User“, `userId` eines anderen → `403`. Mit Schalter: Time Entries aller User auf Projects mit Zugriff (nicht auf gesperrten), Zeilen pro User mit Namen, Filter „User“; Ausgaben immer nur eigene. Beträge (Time) nur mit „Beträge sehen“; Beträge eigener Ausgaben immer. | Ticket 04: „Stunden aller User“, Ausgaben „nur eigene“. | 04, 05, **neu** (fremde Ausgaben bleiben draußen) |
| E59 | CSV für Member ohne „Beträge sehen“: Spalte `hourlyRate` fehlt ganz; Spalte `amount` bleibt, ist bei Time-Zeilen leer und trägt bei Ausgaben den Betrag. | Der Member sieht Beträge eigener Ausgaben immer (E46); ein CSV hat keine fehlenden Keys pro Zeile. | **neu** |
| E60 | Listen-Endpunkte ohne `userId` liefern alles, was der Aufrufer sehen darf; `userId` filtert. Die UI übergibt `userId` immer, wo sie einen User zeigt. | | 05 |
| E61 | Deaktivierte User: Daten bleiben in Reports und abrechenbar; in Filtern auswählbar mit Zusatz „(deaktiviert)“; nicht im Feld „User“ beim Anlegen. | | 05 |

### 1.5 Hourly Rate und User-Budget pro User

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E62 | Rate pro User nur innerhalb eines Projects: Zelle User × Project (gilt auch ohne Task) und User × Task. Keine globale Rate pro User. | | 06 |
| E63 | Vorrang beim Anlegen/Verschieben eines Time Entries: 1. User × Task, 2. eigene Rate des Tasks, 3. User × Project, 4. Rate des Projects. Kopiert wird wie bisher in den Time Entry. | | 06 |
| E64 | Spalten der Tabelle „Rates pro User“: „Project“ und je aktiver **billable** Task. Nicht-billable Tasks haben keine Rate (`tasks_rate_only_billable` in `tasks.table.ts`), eine Rate pro User dafür → `400` an `userRates`. | Konsistent mit Task-Regel. | 06, **neu** (nur billable) |
| E65 | Zeilen von „Rates pro User“ und „User-Budgets“: aktive User mit Zugriff auf das Project (Admins, Manager, Members mit Assignment). Overrides anderer bleiben gespeichert und werden beim Speichern des Projects nicht angefasst. | | 06, 07 |
| E66 | Abschnitte „Rates pro User“ und „User-Budgets“ in „Edit project“: einklappbar, sichtbar ab Team-UI, geöffnet, sobald mindestens ein Eintrag existiert. Kein gespeicherter Schalter. | | 06, 07 |
| E67 | Änderungen an Rates pro User laufen über den bestehenden Übernehmen-Dialog (`features/projects/rate-change/RateChangeDialog.tsx`), betroffen nur die Time Entries des Users im Project bzw. Task; ein gemeinsamer Dialog für alle Änderungen. | | 06 |
| E68 | User-Budget nur in Stunden pro User × Project; Schalter „Jeden Monat neu“ pro Project (`projects.user_budget_monthly`), getrennt von `budget_monthly`. Summe nicht gegen das Budget des Projects geprüft. | | 07 |
| E69 | Verbrauch des User-Budgets: gerundete Stunden (Rounding pro Time Entry wie im Report) aller Time Entries des Users im Project, billable oder nicht, laufender Timer bis jetzt, abgerechnete und archivierte Tasks inklusive. Stufen aus `budgetUsage()` (`packages/shared/src/budget/budget.ts`). | | 07 |
| E70 | Der Server rechnet jeden Budget-Verbrauch (Budget des Projects und User-Budgets) und liefert ihn am Project (`budgetUsage`, `userBudgets[].usage`). `useMonthlySums.ts` entfällt. | Ein Member ohne Report-Recht sähe sonst falsche Zahlen. | 07 |
| E71 | Ein Member sieht sein eigenes User-Budget immer, fremde nie. | | 07 |
| E72 | Anzeige User-Budget: Karte „User-Budgets“ auf der Project-Seite; Hinweis unter dem Project-Feld in Timer und Dialog der Zeitseite (für den Besitzer); nicht in der Project-Liste, nicht im Report, nicht im CSV. | | 07 |

### 1.6 Rechnungen, persönliche Einstellungen, Backup

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E73 | Rechnungsimport ohne Filter und ohne Name des Users; Positionen trennen weiter nach Rate (Schlüssel in `draftItems`, `packages/shared/src/invoice/invoice-items.ts`). | | 10 |
| E74 | Option „Rates zusammenfassen“ (`import.mergeRates`, Default `false`): Rate fällt aus dem Gruppenschlüssel. Gruppe mit mehr als einer Rate → Menge `100` (1,00), Einzelpreis = exakte Summe der Beträge (`amountMinor(rate, seconds)` je Time Entry, summiert), Beschreibung mit Stunden vor dem Zeitraum: `Web, 15:00 h (2.–30. März 2026)`. Gruppen mit einer Rate unverändert. Bei Gruppierung „pro Time Entry“ ohne Wirkung. | Centgenau ohne Schemaänderung. | 10 |
| E75 | Die Checkbox erscheint nur, wenn sie die Vorschau ändert (mindestens zwei Positionen, die sich nur in der Rate unterscheiden). | | 10 |
| E76 | Sprache pro User `users.language` (`de`/`en`/`null` = „Wie die Instanz“). UI-Sprache = `me.language ?? settings.language`; vor dem Login die Sprache des Browsers. Rechnung, Angebot, Import-Texte und CSV immer in der Sprache der Instanz. | | 11 |
| E77 | Zeitzone nur instanzweit. | | 11 |
| E78 | Seite „Mein Konto“ `/account` für alle Roles: Profil, Passwort, API-Tokens, Abmelden. Link über den Namen in der Navigation. | | 11 |
| E79 | E-Mail ändern verlangt das aktuelle Passwort; Sessions bleiben. Passwort ändern: aktuelles + neues; danach alle anderen Sessions gelöscht, die aktuelle bleibt; Tokens bleiben. Falsches aktuelles Passwort → `400 validation_failed` am Feld `currentPassword` (kein `401`, weil `401` im Client den Login-Dialog öffnet, `packages/frontend/src/api/api-client.ts`). | | 11, **neu** (Statuscode) |
| E80 | API-Token: `dreck_` + 32 Zufallsbytes base64url, gespeichert als SHA-256 (hex) unique; Name Pflicht, 1–100 Zeichen, nicht eindeutig; kein Ablauf; Klartext nur einmal. `last_used_at` höchstens einmal pro Stunde geschrieben. Ein Token hat die aktuellen Rechte seines Users. Niemand sieht fremde Tokens. | | 02, 11 |
| E81 | Einlösen eines Reset- oder Einladungslinks löscht alle Sessions **und** alle Tokens des Users. | | 11 |
| E82 | Backup bleibt unveränderte Vollkopie inkl. Hashes, Sessions, Tokens. Keine Restore-Erkennung. Pre-Team-Backup läuft durch die Migration. | | 12 |
| E83 | `backup-before-<migration>.db` bekommt Rechte `0600` (`chmod` direkt nach `VACUUM INTO` in `run-migrations.ts`). | | 12 |

### 1.7 Seed, Tests, Docs

| ID | Entscheidung | Grund | Herkunft |
|---|---|---|---|
| E84 | `bun run seed` bleibt Solo (ein Admin `admin@dreck.test`, Passwort `dreck-dev-password`). `--team` ergänzt fünf User (siehe [9.1](#91-seed)). Neues Root-Script `dev:seed:team`. | | 13 |
| E85 | Seed legt den Admin in-process über `completeSetup()` an, erzeugt einen Token mit `createApiToken()` und nutzt danach nur die API. | Invarianten bleiben. | 13 |
| E86 | e2e: Server-Ausgabe per Shell `tee` nach `$DATA_DIR/server.log` (nur in `playwright.config.ts`, kein Produktionscode). Helper `readLink('setup' \| 'reset')` liest den jüngsten Link. Einladungslinks kommen aus der API-Response, nicht aus dem Log. | Ticket 13 sah einen Log-File im Server vor; `tee` braucht keinen Code. Einladungslinks stehen nie im Log. | **korrigiert** |
| E87 | Rechte-Matrix vollständig als API-Test (`bun test`, tabellengetrieben). e2e je Role nur Sichtbares plus eine verbotene Aktion pro Bereich; Assignment-Fälle komplett e2e. | | 13 |
| E88 | Neue Doku `docs/team.md`, `CHANGELOG.md` im Root, Abschnitt „Upgrading“ in `docs/self-hosting.md`, neue Screenshots. | | 13 |
| E89 | Nach der Umsetzung wandern die Entscheidungen dieser Spec in einen Abschnitt „Team“ in `docs/spec.md` (Datei neu anlegen, Deutsch); danach wird `.specs/team.md` gelöscht. | `AGENTS.md`. `docs/spec.md` existiert noch nicht. | AGENTS.md |

---

## 2. Out of scope

- SSO/OAuth, Selbstregistrierung, Mail-Versand (Einladung, Reset, Bestätigung)
- Approval von Stundenzetteln, Urlaub/Abwesenheiten, Payroll
- Mehrere Teams oder Mandanten pro Instanz; Personen ohne Login
- Cost Rate, Profitabilität pro User
- Assignments am Project pflegen; Sichtbarkeits-Schalter pro User
- Globale Rate pro User, pro User × Customer, Rate-Stufen
- Budget pro Task und pro User × Task
- Zeitzone pro User, Sprache pro Customer
- Konto löschen oder deaktivieren in „Mein Konto“
- Audit-Log, Feld „erstellt von“, Besitzer eines Time Entries ändern
- Ablaufdatum für API-Tokens; Token-Scopes
- Restore-Erkennung, Stripping von Hashes im Backup
- Timer für andere User starten
- Gliederung des Reports „User zuerst“; User-Budget im Report

---

## 3. Ist-Zustand (im Code geprüft)

| Thema | Heute | Datei |
|---|---|---|
| Login | `POST /auth/login { password }` vergleicht mit dem Instance Secret | `packages/backend/src/features/auth/auth.routes.ts` |
| Session | zustandsloses, mit dem Secret signiertes Cookie `dreck_session`, 90 Tage | `features/auth/session-cookie.ts` |
| Bearer | `Authorization: Bearer <secret>`, gedrosselt | `features/auth/auth.middleware.ts` |
| Throttle | global, 10 Fehler/Minute, im Speicher | `features/auth/login-throttle.ts` |
| Öffentliche Pfade | `PUBLIC_PATHS` (`/api/v1/auth/login`, `/auth/logout`, `/openapi.json`) | `packages/backend/src/app.ts` |
| CSRF | `csrf()` nur ohne `Authorization`-Header | `app.ts` |
| Fehlerform | `{ code, message, details }`, Codes in `API_ERROR_CODES`, Status in `STATUS` | `packages/shared/src/api-errors/api-errors.ts`, `packages/backend/src/http/api-error.ts` |
| Feldfehler | `fieldError(field, msg)` → `400 validation_failed` mit `details.issues[].path` | `http/api-error.ts` |
| FK-Verletzung | `SQLITE_CONSTRAINT_FOREIGNKEY/TRIGGER` → `409 has_dependencies`; UNIQUE → `409 name_taken` | `http/error-handler.ts` |
| Timer | höchstens einer pro Instanz (`time_entries_single_running`) | `features/time-entries/time-entries.table.ts` |
| Rate | `entryRate()` → `taskRateMinor(task, project)` | `features/time-entries/time-entries.service.ts`, `packages/shared/src/api/tasks.ts` |
| Rate übernehmen | `projectRates()` + `applyChangedRates()`; auch vom Customer-Endpunkt genutzt | `features/projects/projects.service.ts`, `features/customers/customers.service.ts` |
| Budget-Verbrauch | im Browser aus `/reports` (`useMonthlySums.ts`, `budget-display.ts`) | `packages/frontend/src/features/projects/` |
| Filter | `EntryFilter { from, to, projectId, customerId }` | `features/entry-filter.ts` |
| Report | `loadReportLines()` (Rounding pro Time Entry, laufender Timer bis jetzt), `buildReport()` | `features/reports/reports.service.ts` |
| CSV | Spalten aus `messages[settings.language].csv.columns`, Sprache der Instanz | `features/reports/csv/report-csv.ts` |
| Rechnungsimport | `importItems()` → `draftItems()` Schlüssel `[projectId, taskId?, hourlyRateMinor, text]` | `features/invoices/invoice-import.ts`, `packages/shared/src/invoice/invoice-items.ts` |
| Migrationen | drizzle-kit, Ordner `packages/backend/drizzle`, letzte `0005_budgets`; eigene SQL-Datei-Muster `0001_seed-settings.sql`; Backup `backup-before-*.db` vor Migration | `packages/backend/src/db/migrations/run-migrations.ts` |
| Test-App | `createTestApp()` mit `TEST_SECRET` als Bearer | `packages/backend/src/test/test-app.ts` |
| Client 401 | jede `401` außer auf `/auth/login` öffnet den Login-Dialog und wiederholt den Request | `packages/frontend/src/api/api-client.ts`, `api/login-gate.ts` |
| Sprache | `settings.language`, vor dem Login Browser-Sprache | `packages/frontend/src/i18n/I18nProvider.tsx` |
| Navigation | `useNavItems()` feste Liste inkl. Settings | `packages/frontend/src/app/layout/useNavItems.ts`, `MainNav.tsx` |
| Settings-Tabs | „Allgemein“, „Tasks“ | `features/settings/SettingsNav.tsx` |
| Logout | Knopf in Settings „Allgemein“ | `features/settings/SettingsPage.tsx`, `useSettingsPage.ts` |
| e2e-Login | `auth.setup.ts` mit `E2E_SECRET`, `storageState` `e2e/.auth/session.json` | `e2e/auth.setup.ts`, `playwright.config.ts` |
| Docs-Screenshots | `e2e/docs.shots.ts` gegen Seed, `playwright.docs.config.ts` mit `DRECK_SECRET` | |
| GLOSSARY | Einträge User, Role, Invited, Deactivated, Setup-Link, Einladungslink, Reset-Link, API-Token, Assignment, User-Budget, erweitertes Hourly Rate/Time Entry/Timer/Ausgabe bereits vorhanden | `GLOSSARY.md` |

---

## 4. Datenmodell

Alle Tabellen in `packages/backend/src/features/<feature>/<feature>.table.ts`, Stil wie `projects.table.ts` (`check`, `uniqueIndex`, `lower()` für Case-insensitive). Zeitstempel als Unix-Sekunden (`integer`), wie `running_since`.

### 4.1 Neue Tabellen

**`users`** (`features/users/users.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `id` | integer PK | nein | |
| `email` | text | ja | nur beim Platzhalter-Admin `NULL`; `uniqueIndex('users_email_unique').on(sql\`lower(email)\`)` |
| `name` | text | nein | `check length(trim(name)) > 0` |
| `role` | text `$type<Role>()` | nein | `check role IN ('admin','manager','member')` |
| `password_hash` | text | ja | `NULL` = Invited (E22) |
| `language` | text `$type<Language>()` | ja | `check language IS NULL OR language IN ('de','en')` |
| `all_projects` | integer boolean | nein | Default `true`; nur für Members relevant |
| `deactivated_at` | integer | ja | gesetzt = Deactivated |
| `created_at` | integer | nein | |

**`sessions`** (`features/auth/sessions.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `id_hash` | text PK | nein | SHA-256 hex des Cookie-Werts |
| `user_id` | integer | nein | FK `users.id` `on delete cascade`, Index |
| `expires_at` | integer | nein | `created_at + 90 Tage` |
| `created_at` | integer | nein | |

**`api_tokens`** (`features/auth/api-tokens.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `id` | integer PK | nein | |
| `user_id` | integer | nein | FK cascade, Index |
| `name` | text | nein | 1–100 Zeichen (Zod) |
| `token_hash` | text | nein | unique |
| `created_at` | integer | nein | |
| `last_used_at` | integer | ja | |

**`user_links`** (`features/auth/user-links.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `token_hash` | text PK | nein | SHA-256 hex |
| `user_id` | integer | nein | FK cascade, Index |
| `purpose` | text | nein | `check purpose IN ('setup','invite','reset')` |
| `expires_at` | integer | ja | `NULL` nur bei `setup` |
| `created_at` | integer | nein | |

**`assignments`** (`features/users/assignments.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `user_id` | integer | nein | FK cascade |
| `project_id` | integer | nein | FK `projects.id` cascade, Index |
| | | | PK `(user_id, project_id)` |

**`user_rates`** (`features/projects/user-rates.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `id` | integer PK | nein | |
| `project_id` | integer | nein | FK cascade |
| `user_id` | integer | nein | FK cascade |
| `task_id` | integer | ja | FK `tasks.id` cascade; `NULL` = Zelle „Project“ |
| `hourly_rate_minor` | integer | nein | `check >= 0` |
| | | | `uniqueIndex('user_rates_unique').on(project_id, user_id, sql\`ifnull(task_id, 0)\`)` |

**`user_budgets`** (`features/projects/user-budgets.table.ts`)

| Spalte | Typ | Null | Regel |
|---|---|---|---|
| `project_id` | integer | nein | FK cascade |
| `user_id` | integer | nein | FK cascade |
| `seconds` | integer | nein | `check seconds > 0` |
| | | | PK `(project_id, user_id)` |

### 4.2 Geänderte Tabellen

| Tabelle | Änderung |
|---|---|
| `time_entries` | `user_id integer NOT NULL` FK `users.id` `on delete restrict`, Index `time_entries_user_id`. Index `time_entries_single_running` wird `uniqueIndex(...).on(t.userId).where(sql\`running_since IS NOT NULL\`)`. |
| `expenses` | `user_id integer NOT NULL` FK `restrict`, Index `expenses_user_id`. |
| `projects` | `user_budget_monthly integer boolean NOT NULL DEFAULT false`. |
| `settings` | `members_see_amounts`, `members_see_budget`, `members_see_project_report`: je `integer boolean NOT NULL DEFAULT false`. |

### 4.3 Migration

1. Tabellen-Dateien schreiben, dann `cd packages/backend && bun run db:generate --name team` → `drizzle/0006_team.sql`.
2. Die generierte SQL von Hand ergänzen, in dieser Reihenfolge:
   - nach `CREATE TABLE users`: `INSERT INTO users (id, email, name, role, password_hash, language, all_projects, deactivated_at, created_at) VALUES (1, NULL, 'Admin', 'admin', NULL, NULL, 1, NULL, unixepoch());`
   - `time_entries` und `expenses` bekommen `user_id` über Table-Recreate (`__new_time_entries` … `INSERT INTO __new_time_entries (…, user_id) SELECT …, 1 FROM time_entries` …). SQLite verbietet `ALTER TABLE ADD COLUMN … NOT NULL REFERENCES` ohne Default bei aktiven Foreign Keys. Erzeugt drizzle-kit ein `ALTER TABLE ADD`, auf Recreate umschreiben (drizzle-kit erzeugt für SQLite sonst selbst dieses Muster mit `PRAGMA foreign_keys=OFF`).
3. Keine zweite Migration; `meta/0006_snapshot.json` bleibt so, wie drizzle-kit ihn erzeugt.
4. Check: `T-MIG-01` bis `T-MIG-04` grün.

---

## 5. Rechte-Matrix

Eine Quelle: `packages/shared/src/access/access.ts`.

```ts
export const ROLES = ['admin', 'manager', 'member'] as const;
export type Role = (typeof ROLES)[number];

/** Switches in Settings „Team“ that widen what Members see. */
export type MemberFlags = { seeAmounts: boolean; seeBudget: boolean; seeProjectReport: boolean };

export type Actor = { id: number; role: Role };

export type Permission =
  | 'catalog.write'        // Customers, Projects, Tasks, Rates pro User, User-Budgets anlegen/ändern/löschen
  | 'defaultTasks.write'
  | 'documents.access'     // Rechnungen und Angebote, alle Aktionen
  | 'settings.write'       // Settings „Allgemein“ und „Was Members sehen“
  | 'team.read'            // GET /users
  | 'team.manageMembers'   // Members anlegen, ändern, Links, deaktivieren, reaktivieren, löschen
  | 'team.manageAll'       // dasselbe für alle Roles, Role ändern
  | 'backup'
  | 'entries.allUsers'     // fremde Time Entries/Ausgaben lesen, anlegen, ändern, löschen
  | 'money.see'            // Hourly Rates an Time Entries, Beträge von Zeit im Report
  | 'budget.see'           // Budget des Projects (Stunden; Betrag zusätzlich mit money.see)
  | 'report.allUsers';     // Time Entries anderer User im Report

/** Whether the actor may do it; Members get money/budget/report only via the flags. */
export function can(actor: Pick<Actor, 'role'>, flags: MemberFlags, permission: Permission): boolean;
```

| Permission | admin | manager | member |
|---|---|---|---|
| `catalog.write` | ✔ | ✔ | – |
| `defaultTasks.write` | ✔ | ✔ | – |
| `documents.access` | ✔ | ✔ | – (404) |
| `settings.write` | ✔ | – | – |
| `team.read` | ✔ | ✔ | – |
| `team.manageMembers` | ✔ | ✔ | – |
| `team.manageAll` | ✔ | – | – |
| `backup` | ✔ | – | – |
| `entries.allUsers` | ✔ | ✔ | – |
| `money.see` | ✔ | ✔ | `flags.seeAmounts` |
| `budget.see` | ✔ | ✔ | `flags.seeBudget` |
| `report.allUsers` | ✔ | ✔ | `flags.seeProjectReport` |

Projektzugriff (unabhängig von der Tabelle): `packages/backend/src/features/access/project-access.ts`

```ts
/** 'all' for Admin, Manager and Members with all_projects; else the assigned Project ids. */
export function accessibleProjectIds(db: Db, actor: Actor): 'all' | Set<number>;
/** Projects without access where the Member owns Time Entries or Expenses (E40). */
export function lockedProjectIds(db: Db, actor: Actor): Set<number>;
/** 400 at `projectId` unless the user may book on it (accessible, not locked). */
export function requireBookableProject(db: Db, userId: number, projectId: number): Project;
```

---

## 6. API

Alle Pfade unter `/api/v1`. Fehlerform `{ code, message, details? }`. Schemas in `packages/shared/src/api/*.ts` (Zod mit `.openapi()`), Routen mit `createRoute` wie `time-entries.routes.ts`.

### 6.1 Neue Fehlercodes

In `API_ERROR_CODES` (`packages/shared/src/api-errors/api-errors.ts`) und `STATUS` (`http/api-error.ts`) ergänzen, Übersetzung in `packages/shared/src/i18n/{de,en}.ts` unter `errors`:

| Code | Status | Wann | de | en |
|---|---|---|---|---|
| `forbidden` | 403 | Aktion ohne Recht auf sichtbarer Ressource | Dafür fehlen dir die Rechte. | You don't have permission to do that. |
| `running` | 409 | fremder laufender Time Entry ändern/löschen | Dieser Eintrag läuft gerade. Ändern geht erst nach dem Stopp. | This entry is running. You can change it once it is stopped. |
| `last_admin` | 409 | letzten aktiven Admin deaktivieren/herabstufen/löschen | Der letzte aktive Admin lässt sich weder deaktivieren noch herabstufen. Mach zuerst einen anderen User zum Admin. | The last active admin can't be deactivated or demoted. Make another user an admin first. |
| `email_taken` | 409 | E-Mail vergeben; `details.issues[0].path = ['email']` | Diese E-Mail hat schon ein anderer User. | Another user already has this email. |
| `link_invalid` | 404 | Token unbekannt, abgelaufen, eingelöst, falscher Zweck | Dieser Link funktioniert nicht mehr. | This link no longer works. |
| `setup_done` | 409 | Setup-Link anfordern/einlösen, obwohl Setup nicht nötig | Dreck ist schon eingerichtet. Melde dich an. | Dreck is already set up. Please log in. |
| `user_deactivated` | 409 | Link für deaktivierten User | Der User ist deaktiviert. Reaktiviere ihn zuerst. | The user is deactivated. Reactivate them first. |

### 6.2 Auth-Middleware

`features/auth/auth.middleware.ts` neu:

- Öffentliche Pfade: `/auth/login`, `/auth/logout`, `/auth/setup` (GET, POST `/auth/setup/link`), `/auth/forgot`, `/auth/links/{token}` (GET, POST), `/openapi.json`.
- `Authorization: Bearer dreck_…`: SHA-256 → `api_tokens.token_hash`; User aktiv; sonst `401 unauthorized`. `last_used_at` per `UPDATE … WHERE id = ? AND (last_used_at IS NULL OR last_used_at < now - 3600)`.
- Sonst Cookie `dreck_session`: SHA-256 → `sessions.id_hash`, `expires_at > now`, User aktiv; sonst `401`.
- Setzt `c.set('actor', { id, role })` und `c.set('sessionId', idHash | undefined)`. Typ `AppEnv = { Variables: { actor: Actor; sessionId?: string } }` in `http/router.ts`; `createRouter()` wird `new OpenAPIHono<AppEnv>(…)`.
- Ist Setup nötig (E04), antwortet jeder nicht öffentliche Pfad `401`.

### 6.3 Endpunkte Auth und Konto

| Methode, Pfad | Request | Response | Fehler |
|---|---|---|---|
| `GET /auth/setup` | – | `200 { required: boolean }` | – |
| `POST /auth/setup/link` | – | `204`, schreibt Setup-Link in den Log | `409 setup_done`, `429 rate_limited` |
| `GET /auth/links/{token}?purpose=…` | Query `purpose` = Zweck der Route | `200 { email: string \| null }` (`null` beim Setup) | `404 link_invalid` (auch falscher Zweck), `409 setup_done` (Zweck setup, Setup nicht nötig) |
| `POST /auth/links/{token}` | `{ purpose, email?, password }` — `email` Pflicht genau bei `setup` | `204` + Session-Cookie | `400 validation_failed` (`password` zu kurz/lang, `email`), `404 link_invalid` (auch bei falschem `purpose`), `409 email_taken`, `409 setup_done` |
| `POST /auth/login` | `{ email, password }` | `204` + Cookie | `401 unauthorized`, `429 rate_limited` |
| `POST /auth/logout` | – | `204`, Session-Zeile gelöscht | – |
| `POST /auth/forgot` | `{ email }` | `204` immer | `400` (keine E-Mail-Form), `429 rate_limited` |
| `GET /me` | – | `200 Me` | `401` |
| `PATCH /me` | `{ name?, email?, language?: 'de'\|'en'\|null, currentPassword? }` — `currentPassword` Pflicht, wenn `email` sich ändert | `200 Me` | `400` an `currentPassword` (fehlt/falsch), `409 email_taken` |
| `POST /me/password` | `{ currentPassword, newPassword }` | `204`, andere Sessions gelöscht | `400` an `currentPassword` bzw. `newPassword` |
| `GET /me/tokens` | – | `200 ApiToken[]` (neueste zuerst) | – |
| `POST /me/tokens` | `{ name }` | `201 { token: ApiToken, secret: 'dreck_…' }` | `400` an `name` |
| `DELETE /me/tokens/{id}` | – | `204` | `404` (auch fremder Token) |

Schemas (`packages/shared/src/api/auth.ts`, `api/me.ts`):

```ts
PasswordSchema = z.string().min(15).max(256)
EmailSchema = z.email().max(254)   // gespeichert getrimmt; Vergleich über lower()
Me = { id: number; name: string; email: string; role: Role; language: Language | null; teamUi: boolean }
ApiToken = { id: number; name: string; createdAt: string /* ISO */; lastUsedAt: string | null }
```

Ablauf `POST /auth/links/{token}` je Zweck (eine Transaktion):

| Zweck | Wirkung |
|---|---|
| `setup` | Setup nötig prüfen; Platzhalter-Admin bekommt `email`, `password_hash`, `name` = Vorschlag (E06). |
| `invite` / `reset` | `password_hash` setzen; alle Sessions und Tokens des Users löschen (E81). |
| alle | Link löschen; neue Session; Cookie setzen. |

Ein Link ist gültig, wenn: Hash existiert, `purpose` passt zur Route, `expires_at IS NULL OR expires_at > now`, User nicht deaktiviert.

### 6.4 Log-Zeilen

Genau diese Ausgaben über `console.log`, Link in eigener Zeile:

```
SETUP LINK - open this link in your browser to create your login. Only the newest link works:
http://localhost:3000/setup/<token>
```

```
RESET LINK - open this link in your browser to set a new password. Valid for 1 hour, once:
http://localhost:3000/reset/<token>
```

Basis-URL nach E17. Funktion `linkUrl(config, purpose, token): string` in `features/auth/links.ts`.

### 6.5 Endpunkte User (Team-Tab)

`packages/shared/src/api/users.ts`:

```ts
UserStatus = 'active' | 'invited' | 'deactivated'
User = { id; name; email: string | null; role: Role; status: UserStatus;
         allProjects: boolean; projectIds: number[] }   // Admin/Manager: allProjects true, projectIds []
CreateUser = { email; name: NameSchema; role: Role; allProjects?: boolean /* Default true */; projectIds?: number[] }
UpdateUser = strict partial { name; email; role; allProjects; projectIds }  // nonEmpty
UserLink = { purpose: 'invite' | 'reset'; token: string; expiresAt: string }
```

| Methode, Pfad | Recht | Response | Fehler |
|---|---|---|---|
| `GET /users` | `team.read` | `200 User[]`, sortiert: aktive und eingeladene nach Name, dann deaktivierte nach Name | `403` |
| `POST /users` | Member: `team.manageMembers`; sonst `team.manageAll` | `201 { user: User, link: UserLink }` (Zweck `invite`) | `400` (`projectIds` unbekannt an `projectIds`), `403`, `409 email_taken` |
| `PATCH /users/{id}` | Ziel Member und Role bleibt `member`: `team.manageMembers`; sonst `team.manageAll` | `200 User` | `400`, `403`, `404`, `409 email_taken`, `409 last_admin` |
| `POST /users/{id}/link` | wie `PATCH` | `201 UserLink`; Zweck nach E24; bei `reset` `password_hash = NULL` und Sessions gelöscht | `403` (auch eigener User, E25), `404`, `409 user_deactivated` |
| `POST /users/{id}/deactivate` | wie `PATCH` | `200 User` | `403`, `404`, `409 last_admin` |
| `POST /users/{id}/reactivate` | wie `PATCH` | `201 { user: User, link: UserLink }` nach E27 | `403`, `404` |
| `DELETE /users/{id}` | wie `PATCH` | `204` | `403`, `404`, `409 has_dependencies`, `409 last_admin` |

Regeln beim `PATCH`:
- Role wechselt zu `member` → `all_projects = true`, Assignments gelöscht (E34), außer der Body setzt `allProjects`/`projectIds` mit.
- Role wechselt von `member` weg → Assignments gelöscht, `all_projects = true`.
- `allProjects`/`projectIds` bei Admin/Manager → `400` an `allProjects`.
- Nach jeder Änderung der Sicht: laufenden Timer des Users stoppen, wenn sein Project nicht mehr zugänglich ist (E41), über `stop()` aus `timer.service.ts` (exportieren).

### 6.6 Geänderte Endpunkte

**Settings** (`api/settings.ts`): `SettingsSchema` + `membersSeeAmounts`, `membersSeeBudget`, `membersSeeProjectReport` (Boolean). `PATCH` nach E47, sonst `403`.

**Customers** (`GET /customers`): Member bekommt nur Customers mit mindestens einem zugänglichen oder gesperrten Project, Felder `id`, `name`, `archived`. `POST/PATCH/DELETE` brauchen `catalog.write` (`403`).

**Projects** (`api/projects.ts`):

```ts
ProjectSchema = {
  id, customerId, name, archived,
  hourlyRateMinor?,            // nur catalog.write
  budget?,                     // budget.see; Betrag-Budget zusätzlich money.see
  budgetUsage?: BudgetUsage,   // wie budget; Periode: ganze Laufzeit oder aktueller Monat (Zeitzone der Instanz)
  userBudgetMonthly: boolean,
  userBudgets: { userId: number; seconds: number; usage: BudgetUsage }[],  // Member: nur eigenes
  userRates?: { userId: number; taskId: number | null; hourlyRateMinor: number }[],  // nur catalog.write
  locked?: true,               // nur Member, E40
  tasks: { id, name, billable, archived, hourlyRateMinor? /* nur catalog.write */ }[],
}
```

`UpdateProjectSchema` + `userRates` (ersetzt die Liste der übergebenen User; Zeilen anderer User bleiben), `userBudgets: { userId, seconds }[]` (ersetzt wie `userRates`), `userBudgetMonthly`. Validierung: `userId` muss Zugriff auf das Project haben (`400` an `userRates`/`userBudgets`); `taskId` muss billable Task des Projects sein. `applyToTimeEntries` ist auch mit `userRates` erlaubt (Refine erweitern). `CreateProjectSchema` bekommt dieselben drei Felder optional.

`GET /projects` für Member: zugängliche plus gesperrte Projects.

**Rate** (`packages/shared/src/api/tasks.ts`): neue Funktion, die `taskRateMinor` ersetzt und von Server (Rate kopieren) und UI (Placeholder) genutzt wird:

```ts
/** Rate of a new Time Entry (E63): User×Task, Task, User×Project, Project. */
export function resolveRate(input: {
  projectRateMinor: number;
  taskRateMinor: number | null;      // eigene Rate des Tasks
  userProjectRateMinor: number | null;
  userTaskRateMinor: number | null;
}): number;
```

`entryRate(db, projectId, taskId, userId)` und `projectRates()` arbeiten mit dem Besitzer. `projectRates` liefert `Map<string, number>` mit Schlüssel `` `${userId}:${taskId ?? ''}` `` für alle User mit Time Entries im Project; `applyChangedRates` vergleicht pro Schlüssel und aktualisiert nur Time Entries dieses Users und Tasks.

**Time Entries** (`api/time-entries.ts`):

- `TimeEntrySchema` + `userId: number`; `hourlyRateMinor` und `hourlyRateOverridden` optional (fehlen ohne `money.see`).
- `CreateTimeEntrySchema` + `userId?: number` (Default: Actor).
- `UpdateTimeEntrySchema` wird `strict` (unbekannte Keys wie `userId` → `400`). `hourlyRateMinor` im `PATCH` braucht `catalog.write`, sonst `403`.
- `GET /time-entries` + Query `userId`. Member: nur eigene; fremde `userId` → `403`.
- Reihenfolge der Prüfungen bei `PATCH`/`DELETE`: existiert & sichtbar (`404`) → Besitzer ≠ Actor ohne `entries.allUsers` (`404`, Member sieht fremde nicht) → gesperrtes Project (`403`) → abgerechnet (`409 invoiced`) → fremd und läuft (`409 running`).

**Timer** (`/timer`): immer der eigene. `GET /timer` liefert den eigenen laufenden. `POST /timer/start` mit `projectId` → `requireBookableProject`; mit `timeEntryId` → fremder Time Entry `403`. Kein `userId` (Schema `strictObject`, bleibt).

**Expenses** (`api/expenses.ts`): wie Time Entries: `userId` in Response, `userId?` im Create, `strict` Update ohne `userId`, Query `userId`, gleiche Prüfreihenfolge (ohne `running`).

**Reports** (`api/reports.ts`):

- `ReportQuerySchema` + `userId`. Member ohne `report.allUsers`: `userId` wird auf sich selbst gesetzt; andere `userId` → `403`.
- `ReportLine` + `user: { id, name, deactivated: boolean }`.
- Projekt-Eintrag im Report + `users?: (Named & Sums)[]`, nur wenn im Zeitraum mehr als ein User auf dem Project gebucht hat; `Named` für User = `{ id, name, archived: deactivated }` wiederverwenden.
- `amountMinor` in Sums und `hourlyRateMinor` fehlen ohne `money.see` (Sums-Schema: `amountMinor` optional).
- CSV (`report-csv.ts`, Spalten aus `messages[…].csv.columns`): neue letzte Spalte `user` immer; ohne `money.see` nach E59.

**Invoices** (`api/invoices.ts`): `InvoiceImportSchema` + `mergeRates: z.boolean().optional()`. `draftItems(time, expenses, grouping, language, mergeRates = false)`. Alle `/invoices*` und `/estimates*` ohne `documents.access` → `404`.

**Backup**: ohne `backup` → `403`.

**OpenAPI** (`app.ts`): Security-Scheme `Bearer` Beschreibung `Personal API token (dreck_…), created on the page “My account”`.

### 6.7 Konfiguration

`packages/backend/src/config.ts`: `Config = { port; dataDir; publicUrl?: string }`. `secret`/`secretFile` entfallen. Warnung aus E02 schreibt `main.ts`. `createApp({ db, dataDir, staticDir, publicUrl, port })`.

`main.ts` nach den Migrationen: ist Setup nötig, `createSetupLink()` und Log-Ausgabe aus 6.4.

---

## 7. Services (Backend)

| Datei | Funktionen | Reuse |
|---|---|---|
| `features/auth/passwords.ts` | `hashPassword(pw)`, `verifyPassword(pw, hash): Promise<boolean>` (fängt Fehler), `DUMMY_HASH` (einmal beim Start erzeugt) | `Bun.password` |
| `features/auth/tokens.ts` | `randomToken(): string` (32 Bytes base64url), `sha256(value): string` | `node:crypto` |
| `features/auth/sessions.service.ts` | `createSession(db, userId)`, `findSession(db, cookie)`, `deleteSession`, `deleteOtherSessions(db, userId, keepIdHash)`, `deleteAllSessions(db, userId)` | |
| `features/auth/session-cookie.ts` | `setSessionCookie(c, value)`, `readSessionCookie(c)`, `clearSessionCookie(c)`; `cookieOptions` bleibt | bestehende Datei umbauen |
| `features/auth/api-tokens.service.ts` | `createApiToken(db, userId, name): { token, secret }`, `listApiTokens`, `deleteApiToken(db, userId, id)`, `findTokenUser(db, secret)` | |
| `features/auth/links.ts` | `createLink(db, userId, purpose, ttlSeconds \| null)`, `findLink(db, token, purpose)`, `redeemLink(…)`, `linkUrl(…)`, `isSetupRequired(db)`, `createSetupLink(db)`, `completeSetup(db, { email, password })` | |
| `features/auth/login-throttle.ts` | `createLoginThrottle({ max, windowMs })` generalisiert; `createKeyedThrottle({ max, windowMs })` mit `retryAfterSeconds(key)`, `recordFailure(key)` | bestehende Datei |
| `features/users/users.service.ts` | `listUsers`, `createUser`, `updateUser`, `createUserLink`, `deactivateUser`, `reactivateUser`, `deleteUser`, `suggestName(email)`, `userStatus(row)` | Muster `customers.service.ts` |
| `features/access/project-access.ts` | siehe Abschnitt 5 | |
| `features/access/redact.ts` | `toProjectResponse(project, actor, flags)`, `toTimeEntryResponse(entry, actor, flags)`, `toCustomerResponse(…)`, `redactReport(…)` | bestehendes `toTimeEntryResponse` in `time-entries.routes.ts` hierher ziehen |
| `features/projects/budget-usage.ts` | `projectUsage(db, projectIds, actor, flags)` → Verbrauch für Budget und User-Budgets in einem Durchlauf über `loadReportLines` | `budgetUsage()`, `loadReportLines()` |

Services, deren Regeln vom Aufrufer abhängen, bekommen `actor: Actor` als zweiten Parameter (nach `db`). Routen holen ihn mit `c.get('actor')`.

---

## 8. UI

### 8.1 Routen

| Route | Komponente | Wer | Neu/geändert |
|---|---|---|---|
| `/setup/:token`, `/invite/:token`, `/reset/:token` | `LinkPage` | öffentlich | neu |
| `/forgot` | `ForgotPage` | öffentlich | neu |
| (jede Route, wenn Setup nötig) | `SetupPage` | öffentlich | neu |
| `/account` | `AccountPage` | alle Roles | neu |
| `/settings` | `SettingsPage` | Admin; Manager → Redirect `/settings/tasks`; Member → `NotFoundPage` | geändert |
| `/settings/tasks` | `DefaultTasksPage` | Admin, Manager | |
| `/settings/team` | `TeamPage` | Admin, Manager | neu |
| `/invoices*`, `/estimates*` | | Member → `NotFoundPage` | geändert |
| `/` | `TimePage` + `?user=<id>` | alle | geändert |
| `/reports` | `ReportsPage` + `?user=<id>` | alle | geändert |

Öffentliche Routen liegen in `App.tsx` **außerhalb** von `SessionProvider` und `SettingsProvider` (sie laden nichts mit Auth, damit kein Login-Dialog aufgeht). `LoginDialog` sitzt nur im geschützten Baum.

### 8.2 Komponenten und Hooks

| Datei | Props / Rückgabe | Zweck |
|---|---|---|
| `features/session/SessionProvider.tsx` | `{ children }` | lädt `GET /auth/setup`; nötig → `SetupPage`; sonst `GET /me` und stellt `useSession()` bereit |
| `features/session/useSession.ts` | `{ me: Me; can: (p: Permission) => boolean; reload(): void }` | `can` nutzt `access.ts` + Flags aus Settings |
| `features/login/LoginDialog.tsx` | (bestehend) | Felder E-Mail + Passwort, Link „Passwort vergessen?“ auf `/forgot` |
| `features/login/SetupPage.tsx`, `useSetupPage.ts` | – | drei Schritte, „Neuen Link in den Log schreiben“ |
| `features/login/ForgotPage.tsx`, `useForgotPage.ts` | – | Formular, danach Antwortkarte mit drei Schritten (Marker RESET LINK) |
| `features/login/LinkPage.tsx`, `useLinkPage.ts` | `{ purpose: 'setup' \| 'invite' \| 'reset' }` | prüft Token (`GET /auth/links/:token`), Formular, „Link ungültig“ |
| `features/login/log-help/StartMethodPicker.tsx` | `{ value: StartMethod; onChange(v): void; legend: string }` | Radio-Karten |
| `features/login/log-help/LogHelp.tsx` | `{ method: StartMethod; marker: 'SETUP LINK' \| 'RESET LINK' }` | Anleitung + Kopier-Knöpfe + Log-Beispiel |
| `features/login/log-help/BrowserMock.tsx`, `useBrowserMock.ts` | `{ kind: 'setup' \| 'reset' }` | Animation mit Pause, `prefers-reduced-motion` startet angehalten |
| `forms/PasswordField.tsx` | `{ label: string; name: string; error?: string; autoComplete: 'new-password' \| 'current-password' }` | Feld + Checkbox „Passwort anzeigen“ |
| `ui/CopyButton.tsx`, `ui/useCopy.ts` | `{ text: string; label: string }` | Clipboard mit Fallback-Text (E: Kopieren scheitert) |
| `features/account/AccountPage.tsx` + `useProfileForm.ts`, `usePasswordForm.ts`, `useApiTokens.ts` | – | vier Abschnitte, Layout wie `SettingsPage.tsx` |
| `features/settings/team/TeamPage.tsx`, `useTeamPage.ts` | – | Liste, Formular, Gruppe Deactivated |
| `features/settings/team/UserRow.tsx` | `{ user: User; open: boolean; onToggle(): void; editable: boolean; link?: UserLink; … }` | Zeile im Grid, aufgeklappt mit Karte |
| `features/settings/team/AssignmentPicker.tsx` | `{ allProjects; projectIds; onChange }` | Segment „Alle / Ausgewählte“, Checkboxen nach Customer |
| `features/settings/team/MembersSeeSection.tsx`, `useMembersSee.ts` | – | drei Schalter, Speichern/Verwerfen |
| `features/settings/team/MemberPreview.tsx` | `{ flags: MemberFlags }` | Mock-Bildschirm Project + Report |
| `features/projects/UserRatesSection.tsx`, `useUserRates.ts` | `{ project; users }` | Tabelle User × (Project + billable Tasks) |
| `features/projects/UserBudgetsSection.tsx` | `{ project; users }` | Schalter + Stundenfelder |
| `features/projects/UserBudgetsCard.tsx` | `{ project }` | Balken je User (`BudgetBar`) |
| `features/time/UserPicker.tsx` | `{ value: number; onChange(id): void; users: User[] }` | „Zeit von“, nur `entries.allUsers` + Team-UI |
| `features/time/UserBudgetHint.tsx` | `{ project; userId }` | „8:00 h von 10:00 h im November“ |
| `app/layout/useNavItems.ts` | (bestehend) | ohne Rechnungen/Angebote für Member; Settings nur Admin/Manager; Name → `/account` |
| `features/settings/SettingsNav.tsx` | (bestehend) | Tabs nach E49 |
| `i18n/I18nProvider.tsx` | (bestehend) | Sprache `me.language ?? settings.language` |
| `features/invoices/InvoiceDocument.tsx`, `features/estimates/EstimateDocument.tsx` | (bestehend) | `messages[settings.language]` statt `useI18n()` |

Entfällt: `features/projects/useMonthlySums.ts` (Budget kommt aus `project.budgetUsage`), Logout in `SettingsPage.tsx`/`useSettingsPage.ts`.

### 8.3 Aktionstabelle Team-Tab (Zeile, Sicht Admin)

| Status | Aktionen in der aufgeklappten Zeile |
|---|---|
| active | Name, E-Mail, Role, Assignment (Member) → Speichern/Abbrechen; „Reset-Link erzeugen“ (nicht beim eigenen User); „Deaktivieren“; „Löschen“ |
| invited | wie active, aber „Neuer Einladungslink“ statt „Reset-Link erzeugen“ |
| deactivated | nur „Reaktivieren“ und „Löschen“; Felder nur lesend |

Manager: dieselben Aktionen nur bei Members; bei Admin/Manager steht statt „Bearbeiten“ „nur lesen“, Zeile klappt nicht auf; Role-Auswahl beim Anlegen nur „Member“.

Letzter aktiver Admin: „Deaktivieren“ und Role-Auswahl deaktiviert, darunter der Text von `last_admin`.

### 8.4 Aktionstabelle Time Entry (Zeitseite, Dialog)

| Zustand | Eigener (alle Roles) | Fremder (Admin/Manager) | Member, gesperrtes Project |
|---|---|---|---|
| läuft | bearbeiten, stoppen | nur „läuft“-Pill, kein Bearbeiten/Löschen/▶ | – (Timer gestoppt, E41) |
| gestoppt, nicht abgerechnet | bearbeiten, löschen, ▶ (heute) | bearbeiten, löschen, kein ▶ | nur lesen, Hinweis „Kein Zugriff mehr auf dieses Project“ |
| abgerechnet | nur lesen (wie heute) | nur lesen | nur lesen |

### 8.5 UI-Texte

Texte gehen nach `packages/shared/src/i18n/de.ts` und `en.ts` (Typ `Messages` aus `de.ts`). Schlüssel-Gruppe in Klammern.

**Setup, Recovery, Link-Formulare** (`login.*`): Quelle der Texte ist `setup-recovery.messages.ts` auf Branch `prototype/setup-recovery-page` (Commit `c7a8ec4`, `git show prototype/setup-recovery-page:packages/frontend/src/features/login/prototype/setup-recovery.messages.ts`), `de` und `en`. Übernehmen mit diesen Abweichungen:

- Streichen: `pasteLabel`, `pasteHint`, `pasteInvalid`, `open`, `stepPaste`, `stepPasteHint` (kein Einfügefeld), `nameOptional`, `nameHint`, `nameSuggested`, `name`, `errorName` (kein Namensfeld), `passwordRepeat`, `errorRepeat` (keine Wiederholung), `passwordLeft`, `passwordOk` (kein Live-Zähler), `done.again`.
- `form.passwordRule` bleibt als fester Hinweis. `errorShort` wird zur Meldung beim Absenden: de „Zu kurz: mindestens 15 Zeichen.“, en „Too short: at least 15 characters.“
- Ergänzen unter `setup.noLink`: de „Läuft Dreck hinter einem Proxy, auf einem anderen Port oder per LAN-IP? Setz `DRECK_PUBLIC_URL` auf die Adresse, unter der du Dreck öffnest.“, en „Is Dreck behind a proxy, on another port or reached by LAN IP? Set `DRECK_PUBLIC_URL` to the address you open Dreck with.“
- Das Log-Beispiel zeigt genau das Format aus 6.4 mit dem Platzhalter-Token `Xy7…` und **ohne** E-Mail.
- `invite`-Formular: Titel de „Einladung annehmen“, en „Accept invitation“; Intro de „Leg dein Passwort fest. Danach bist du angemeldet.“, en „Choose your password. You'll be logged in afterwards.“; Knopf de „Passwort speichern und anmelden“, en „Save password and log in“; darüber `Für <email>` (`reset.forEmail`).
- `expired.inviteBody`: de „Eine Einladung gilt 7 Tage und nur einmal. Bitte einen Admin um einen neuen Link.“, en „An invitation is valid for 7 days and only once. Ask an admin for a new link.“
- Login-Dialog: Felder `login.email`, `login.password`, Fehler `login.wrong` bei `401`.

**Navigation und Konto** (`nav.*`, `account.*`):

| Schlüssel | de | en |
|---|---|---|
| `account.title` | Mein Konto | My account |
| `account.profile` | Profil | Profile |
| `account.name` | Name | Name |
| `account.email` | E-Mail | Email |
| `account.language` | Sprache | Language |
| `account.languageInstance` | Wie die Instanz ({language}) | Same as the instance ({language}) |
| `account.role` | Deine Role: {role} | Your role: {role} |
| `account.currentPassword` | Aktuelles Passwort | Current password |
| `account.saveProfile` | Profil speichern | Save profile |
| `account.password` | Passwort | Password |
| `account.newPassword` | Neues Passwort | New password |
| `account.savePassword` | Passwort ändern | Change password |
| `account.passwordSaved` | Gespeichert. Auf allen anderen Geräten bist du jetzt abgemeldet. | Saved. You are now logged out on all other devices. |
| `account.tokens` | API-Tokens | API tokens |
| `account.tokensIntro` | Mit einem API-Token greift ein Skript mit deinen Rechten auf Dreck zu. | With an API token, a script accesses Dreck with your permissions. |
| `account.tokenName` | Name des Tokens | Token name |
| `account.newToken` | Neuer Token | New token |
| `account.tokenShownOnce` | Wird nur jetzt angezeigt. Kopier ihn jetzt. | Shown only now. Copy it now. |
| `account.tokenCreated` | Erstellt | Created |
| `account.tokenLastUsed` | Zuletzt genutzt | Last used |
| `account.never` | nie | never |
| `account.today` | heute | today |
| `account.daysAgo` | vor {n} Tagen (n=1: vor 1 Tag) | {n} days ago (n=1: 1 day ago) |
| `account.revoke` | Widerrufen | Revoke |
| `account.revokeConfirm` | Token „{name}“ widerrufen? Skripte damit funktionieren danach nicht mehr. | Revoke token “{name}”? Scripts using it will stop working. |
| `account.noTokens` | Noch keine Tokens. | No tokens yet. |
| `account.logout` | Abmelden | Log out |

**Team-Tab** (`team.*`):

| Schlüssel | de | en |
|---|---|---|
| `settings.team` | Team | Team |
| `team.users` | User | Users |
| `team.create` | User anlegen | Add user |
| `team.email` / `team.name` / `team.role` | E-Mail / Name / Role | Email / Name / Role |
| `team.roles.admin/manager/member` | Admin / Manager / Member | Admin / Manager / Member |
| `team.columns.projects` / `team.columns.status` | Projects / Status | Projects / Status |
| `team.allProjects` | Alle Projects | All projects |
| `team.selectedProjects` | Ausgewählte Projects | Selected projects |
| `team.projectCount` | {n} von {total} Projects | {n} of {total} projects |
| `team.allByRole` | Alle ({role}) | All ({role}) |
| `team.noProjects` | Kein Project ausgewählt: sieht keine Projects. | No project selected: sees no projects. |
| `team.status.active/invited/deactivated` | Aktiv / Invited / Deactivated | Active / Invited / Deactivated |
| `team.deactivatedGroup` | Deactivated ({n}) | Deactivated ({n}) |
| `team.edit` / `team.collapse` / `team.readOnly` | Bearbeiten / Zuklappen / nur lesen | Edit / Collapse / read only |
| `team.save` / `team.cancel` / `team.unsaved` | Speichern / Abbrechen / Ungespeicherte Änderungen | Save / Cancel / Unsaved changes |
| `team.demotedHint` | Als Member sieht er zunächst alle Projects. Schränk die Auswahl vor dem Speichern ein. | As a member they see all projects at first. Narrow the selection before saving. |
| `team.newInvite` | Neuer Einladungslink | New invitation link |
| `team.newInviteConfirm` | Neuen Einladungslink erzeugen? Der alte funktioniert dann nicht mehr. | Create a new invitation link? The old one stops working. |
| `team.resetLink` | Reset-Link erzeugen | Create reset link |
| `team.resetConfirm` | Reset-Link erzeugen? Das Passwort von {name} gilt dann sofort nicht mehr, und {name} wird überall abgemeldet. | Create a reset link? {name}'s password stops working right away and {name} is logged out everywhere. |
| `team.linkFor` | Link für {name}, gültig bis {date}. Gib ihn selbst weiter. | Link for {name}, valid until {date}. Pass it on yourself. |
| `team.copyLink` / `team.linkCopied` / `team.hideLink` | Link kopieren / Link kopiert / Ausblenden | Copy link / Link copied / Hide |
| `team.deactivate` | Deaktivieren | Deactivate |
| `team.deactivateConfirm` | {name} deaktivieren? {name} wird abgemeldet, API-Tokens und offene Links werden gelöscht, ein laufender Timer stoppt. Die Daten bleiben. | Deactivate {name}? {name} is logged out, API tokens and open links are deleted, a running timer stops. The data stays. |
| `team.reactivate` | Reaktivieren | Reactivate |
| `team.delete` | Löschen | Delete |
| `team.deleteConfirm` | {name} endgültig löschen? | Delete {name} permanently? |
| `team.deleteBlocked` | Löschen nicht möglich: {name} hat Time Entries oder Ausgaben. Deaktiviere {name} stattdessen. | Can't delete: {name} has time entries or expenses. Deactivate {name} instead. |
| `team.created` | {name} ist angelegt. Gib den Einladungslink weiter. | {name} has been added. Pass on the invitation link. |
| `team.membersSee` | Was Members sehen | What members see |
| `team.seeAmounts` | Beträge sehen | See amounts |
| `team.seeAmountsHint` | Hourly Rate und Wert ihrer Time Entries. | Hourly rate and value of their time entries. |
| `team.seeBudget` | Budget sehen | See budget |
| `team.seeBudgetHint` | Members sehen die gebuchten Stunden des ganzen Projects. Ein Budget als Betrag nur zusammen mit „Beträge sehen“. | Members see the hours booked on the whole project. A budget as an amount only together with “See amounts”. |
| `team.seeProjectReport` | Project-Report sehen | See project report |
| `team.seeProjectReportHint` | Stunden aller User auf ihren Projects, mit Namen. | Hours of all users on their projects, with names. |
| `team.onlyAdmins` | Nur Admins ändern diese Schalter. | Only admins change these switches. |
| `team.discard` | Verwerfen | Discard |
| `team.preview` | So sieht ein Member das | How a member sees it |
| `team.ownBudgetAlways` | Dein User-Budget (immer sichtbar) | Your user budget (always visible) |

**Projects, Zeit, Report, Rechnung**:

| Schlüssel | de | en |
|---|---|---|
| `projects.form.userRates` | Rates pro User | Rates per user |
| `projects.form.userRatesHint` | Leere Felder nehmen die Rate darunter. Eingetragene Werte gelten für neue Time Entries dieses Users. | Empty fields use the rate below. Entered values apply to new time entries of this user. |
| `projects.form.userRatesProject` | Project | Project |
| `projects.form.userBudgets` | User-Budgets | User budgets |
| `projects.form.userBudgetsMonthly` | Jeden Monat neu | New every month |
| `projects.form.userBudgetHours` | Stunden | Hours |
| `projects.detail.userBudgets` | User-Budgets | User budgets |
| `projects.budgetTotal` | gesamt | total |
| `projects.locked` | Kein Zugriff mehr auf dieses Project | No longer has access to this project |
| `time.userOf` | Zeit von | Time of |
| `time.user` | User | User |
| `time.deactivatedSuffix` | (deaktiviert) | (deactivated) |
| `time.running` | läuft | running |
| `time.userBudgetMonth` | {used} h von {limit} h im {month} | {used} h of {limit} h in {month} |
| `time.userBudgetTotal` | {used} h von {limit} h | {used} h of {limit} h |
| `reports.user` / `reports.allUsers` | User / Alle User | User / All users |
| `csv.columns.user` | User | User |
| `invoices.import.mergeRates` | Rates zusammenfassen | Combine rates |
| `invoices.import.mergeRatesHint` | Positionen mit gleichem Text, aber verschiedener Rate werden eine Pauschale mit den Stunden im Text. | Items with the same text but different rates become one flat item with the hours in the text. |
| `settings.languageHint` | Gilt für Rechnungen, Angebote und CSV und für alle User, die keine eigene Sprache gewählt haben. | Applies to invoices, estimates and CSV, and to all users who haven't chosen their own language. |

Status-Zusatz des User-Budgets wie bei `BudgetBar` (`ui/BudgetBar.tsx`, bestehende Texte).

---

## 9. Seed und Doku

### 9.1 Seed

`packages/backend/src/seed/seed.ts`:

- Ohne Flag: `completeSetup(db, { email: 'admin@dreck.test', password: 'dreck-dev-password' })`, Name `Admin`; `createApiToken(db, 1, 'seed')`; danach wie heute über `app.request` mit `Authorization: Bearer <token>`. `loadSecret` entfällt.
- `--team` zusätzlich, über die API (`POST /users`, dann `POST /auth/links/{token}` mit `purpose: 'invite'`):

| E-Mail | Name | Role | Status | Besonderheit |
|---|---|---|---|---|
| `manager@dreck.test` | Martina Gruber | manager | active | |
| `anna@dreck.test` | Anna Berger | member | active | Alle Projects; User-Budget 40 h monatlich auf dem meistgebuchten Project |
| `ben@dreck.test` | Ben Huber | member | active | Ausgewählte: zwei Projects; Rate pro User auf einem Project (Zelle Project) und einer Task |
| `invited@dreck.test` | Ida Neu | member | invited | Einladung nicht eingelöst |
| `former@dreck.test` | Felix Alt | member | deactivated | eigene Time Entries vor der Deaktivierung |

Passwort aller aktiven Seed-User `dreck-dev-password`. Anna und Ben bekommen Time Entries über die letzten 4 Monate (gleicher Zufallsgenerator `RANDOM_SEED`).
- Root-`package.json`: `"dev:seed:team": "bun run --filter @dreck/backend seed -- --team && DRECK_DATA_DIR=.data-seed bun run dev"`; Backend-Script `seed` reicht Argumente durch.

### 9.2 Doku

| Datei | Inhalt |
|---|---|
| `docs/team.md` (neu, Englisch) | Roles, Rechte-Tabelle (aus Abschnitt 5 in Worten), Assignments, Was Members sehen, Einladen und Reset, Deaktivieren/Löschen, Mein Konto und API-Tokens, Rates pro User, User-Budgets. Screenshots aus 9.3. |
| `README.md` | Quickstart ohne Secret; Startweg Docker Desktop (Image `ghcr.io/julianhandl/dreck`, Port 3000, Volume `/data`); erstes Login über SETUP LINK; `DRECK_PUBLIC_URL`; Abschnitt „Secret“ entfällt; „single-user“ ersetzt durch „one instance per team; solo stays one container“; Backup-Hinweis „The backup contains password and token hashes. Treat it like the database itself.“; Satz „After a restore, the state of the backup applies, including passwords and access.“ |
| `docs/self-hosting.md` | dieselben Punkte; CronJob mit `Authorization: Bearer dreck_…`, Hinweis auf `401` bei deaktiviertem und `403` bei herabgestuftem Admin, Empfehlung eigener Admin-User für Automatisierung; `backup-before-*.db` mit `0600`; neuer Abschnitt „Upgrading“ (einmaliges Setup nach dem Update, Secret entfernen, Skripte auf Token umstellen). |
| `docs/time-tracking.md`, `docs/reports.md`, `docs/hourly-rates.md`, `docs/budgets.md`, `docs/invoicing.md` | je ein Abschnitt: Zeit für andere, Filter User/CSV-Spalte, Rates pro User mit Vorrang, User-Budgets, „Rates zusammenfassen“ und Satz zu getrennten Positionen bei Rates pro User. |
| `CHANGELOG.md` (neu, Keep a Changelog, Englisch) | `## [Unreleased]` mit `### Added` (Team, Roles, Assignments, Rates pro User, User-Budgets, My account, API tokens, Combine rates) und `### Breaking` (login with email and password instead of the instance secret; `Bearer <secret>` replaced by personal `dreck_…` tokens; one-time setup via SETUP LINK after the update; `DRECK_SECRET`/`DRECK_SECRET_FILE` ignored). |
| `docs/spec.md` (neu, Deutsch) | nach Abschluss: Abschnitt „Team“ mit Entscheidungstabelle (E89). |

### 9.3 Screenshots (`e2e/docs.shots.ts`)

Läuft gegen das Team-Seed (`playwright.docs.config.ts`: Seed mit `--team`, Login als `admin@dreck.test` über den Login-Dialog statt `DRECK_SECRET`).

Neu: `setup.png`, `team.png` (Liste), `team-row.png` (aufgeklappte Zeile), `team-members-see.png`, `account.png`, `project-edit-user-rates.png`, `project-user-budgets.png`, `time-user-picker.png`. Ersetzt: `login.png` (E-Mail + Passwort), `settings.png` (ohne Logout).

---

## 10. Tests

Unit- und API-Tests mit `bun test` neben dem Code (`*.test.ts`), Frontend-Hooks mit dem bestehenden Setup in `packages/frontend`. e2e mit Playwright in `e2e/`.

### 10.1 Test-Infrastruktur

`packages/backend/src/test/test-app.ts` neu:

```ts
type TestUser = { id: number; call: Api['call'] };
type Api = {
  app; db; dataDir; logs: string[];          // logs: alle console.log-Zeilen des Servers (für Links)
  call: …;                                   // als Admin (Setup erledigt, Token)
  as: (user: TestUser) => Api['call'];
  createUser: (input: { role: Role; allProjects?: boolean; projectIds?: number[]; name?: string }) => Promise<TestUser>;
  seedProject: …;                            // bleibt
  setFlags: (flags: Partial<MemberFlags>) => Promise<void>;
  raw: (method, path, init?) => Promise<Response>;   // ohne Auth, für öffentliche Pfade und Cookies
};
```

`createTestApp({ setup?: boolean /* Default true */ })`: mit `setup: false` bleibt die Instanz im Zustand „Setup nötig“ (für T-AUTH-01–04). `createUser` nutzt die Services direkt (User + Passwort + Token). `TEST_SECRET` entfällt.

Log-Ausgaben laufen nicht direkt über `console.log`, sondern über `log: (line: string) => void` in `AppConfig` (Default `console.log`); die Test-App sammelt sie in `logs`. `main.ts` ruft nach den Migrationen `announceSetupLink(db, config, log)` aus `links.ts`; T-AUTH-02 testet diese Funktion direkt.

e2e (`e2e/support/`): `secret.ts` entfällt; neu `credentials.ts` (`ADMIN`, `MANAGER`, `MEMBER` mit E-Mail `<role>@e2e.test`; die Passwörter erzeugt `playwright.config.ts` pro Lauf als `E2E_<ROLE>_PASSWORD`, keine festen Werte im Repo), `log.ts` mit `readLink(kind: 'setup' | 'reset'): Promise<string>` (liest `$DATA_DIR/server.log`, letzter Treffer von `/(setup|reset)/[A-Za-z0-9_-]+`). `playwright.config.ts`: `webServer.command` = `… && mkdir -p DIR && bun packages/backend/dist/server.js --data-dir DIR --port PORT 2>&1 | tee DIR/server.log`, ohne `env.DRECK_SECRET`; Projekte `desktop`/`mobile` mit `storageState: 'e2e/.auth/admin.json'`; Specs für andere Roles mit `test.use({ storageState: 'e2e/.auth/member.json' })`.

### 10.2 Unit-Tests (shared)

| ID | Fall |
|---|---|
| T-ACC-01 | `can()` für jede Zelle der Tabelle in Abschnitt 5, Member je Flag an/aus |
| T-RATE-01 | `resolveRate`: nur Project-Rate → Project-Rate |
| T-RATE-02 | Task-Rate schlägt User×Project (Beispiel Reisezeit 50 €, Junior 80 € → 50 €) |
| T-RATE-03 | User×Task schlägt Task-Rate |
| T-RATE-04 | User×Project schlägt Project-Rate, wenn Task keine eigene Rate hat |
| T-INV-01 | `draftItems(…, mergeRates=false)` unverändert: zwei Rates → zwei Positionen |
| T-INV-02 | `mergeRates=true`, gemischte Gruppe → eine Position Menge 100, Preis = Summe, Text `Web, 15:00 h (…)` |
| T-INV-03 | `mergeRates=true`, Gruppe mit einer Rate → Stunden × Rate wie bisher |
| T-INV-04 | `mergeRates=true` bei `timeEntry` → keine Änderung |
| T-INV-05 | Texte für Gruppierung Task und Beschreibung (`Web – Design, 15:00 h (…)`, `Web – Design: Wireframes, 15:00 h (…)`) |
| T-NAME-01 | `suggestName`: `julia.beispiel@x` → `Julia Beispiel`; `max_mustermann+dreck@x` → `Max Mustermann Dreck`; `@x` → `Admin` |

### 10.3 API-Tests (backend)

**Migration** (`db/migrations/run-migrations.test.ts`)

| ID | Fall |
|---|---|
| T-MIG-01 | Frische DB: genau ein User, id 1, admin, ohne E-Mail/Passwort; `isSetupRequired` true |
| T-MIG-02 | DB auf Stand `0005` mit Time Entries und Ausgaben (Fixture per Migration bis 0005 + Inserts) → nach Migration `user_id = 1` überall |
| T-MIG-03 | Zwei laufende Timer verschiedener User erlaubt, zwei desselben Users → Unique-Fehler |
| T-MIG-04 | `backup-before-0005_budgets.db` hat Modus `0600` |

**Auth** (`features/auth/auth.test.ts`)

| ID | Fall |
|---|---|
| T-AUTH-01 | Setup nötig: `GET /customers` → 401; `GET /auth/setup` → `{ required: true }` |
| T-AUTH-02 | `announceSetupLink` schreibt SETUP LINK in `logs` (Format 6.4); `POST /auth/setup/link` schreibt neuen; alter → `404 link_invalid`; ohne nötiges Setup schreibt `announceSetupLink` nichts |
| T-AUTH-03 | Setup einlösen → 204, Cookie, User hat E-Mail, Name-Vorschlag; `GET /auth/setup` → false; Setup-Link danach → `409 setup_done` |
| T-AUTH-04 | Setup-Token unter `/invite`-Zweck → `404 link_invalid` |
| T-AUTH-05 | Passwort 14 Zeichen → 400 an `password`; 257 → 400; 15 → ok |
| T-AUTH-06 | Login richtig → 204 + Cookie; Cookie öffnet `GET /me` |
| T-AUTH-07 | Login: falsches Passwort, unbekannte E-Mail, Invited, Deactivated → je `401` mit gleicher `message` |
| T-AUTH-08 | Login E-Mail in anderer Schreibweise → ok |
| T-AUTH-09 | 10 Fehlversuche einer E-Mail → 11. `429` mit `Retry-After`; andere E-Mail weiter `401` |
| T-AUTH-10 | Logout löscht Session: alter Cookie → 401 |
| T-AUTH-11 | Abgelaufene Session (`expires_at` in der Vergangenheit) → 401 |
| T-AUTH-12 | `forgot` für aktiven Admin → RESET LINK im Log, keine E-Mail im Log; für Member/unbekannt → 204 ohne Log |
| T-AUTH-13 | Log-Reset-Link nach 1 h → `404 link_invalid`; einmal eingelöst → zweites Mal 404 |
| T-AUTH-14 | Altes Passwort gilt nach `forgot` weiter, bis der Link eingelöst ist |
| T-AUTH-15 | 11 Anfragen `forgot`/`setup/link` in einer Minute → `429` |
| T-AUTH-16 | Reset einlösen löscht alle Sessions und Tokens des Users |
| T-AUTH-17 | `DRECK_PUBLIC_URL=https://dreck.example` → Link beginnt damit; `https://x/pfad` → Config-Fehler |
| T-AUTH-18 | `loadConfig` mit `DRECK_SECRET` → kein Fehler, Warnung (Test in `config.test.ts` bzw. `main`-Funktion) |

**Konto** (`features/me/me.test.ts`)

| ID | Fall |
|---|---|
| T-ME-01 | `GET /me` liefert Role, Sprache `null`, `teamUi` false solo, true mit zweitem User (auch Invited/Deactivated) |
| T-ME-02 | Name ändern ohne Passwort → ok |
| T-ME-03 | E-Mail ändern ohne/mit falschem `currentPassword` → 400 an `currentPassword`; mit richtigem → ok, Session bleibt |
| T-ME-04 | E-Mail eines anderen → `409 email_taken` mit Pfad `email` |
| T-ME-05 | Passwortwechsel: andere Session → 401, aktuelle → ok, Token → ok |
| T-ME-06 | Token anlegen: `secret` beginnt mit `dreck_`, nur einmal in der Response; Liste ohne Secret |
| T-ME-07 | Token nutzen → 200, `lastUsedAt` gesetzt; zweite Nutzung binnen 1 h ändert `lastUsedAt` nicht |
| T-ME-08 | Token widerrufen → 401; fremden Token widerrufen → 404 |
| T-ME-09 | Token hat Rechte des Users: Member-Token auf `/invoices` → 404 |
| T-ME-10 | Sprache `en` setzen, `null` zurücksetzen |

**User** (`features/users/users.test.ts`)

| ID | Fall |
|---|---|
| T-USR-01 | Admin legt Member an → 201, Status invited, Link `invite` 7 Tage |
| T-USR-02 | Einladung einlösen → Status active, Login klappt |
| T-USR-03 | Neuer Einladungslink → alter 404 |
| T-USR-04 | Reset-Link für active → Passwort sofort ungültig (Login 401), Sessions weg, Status invited |
| T-USR-05 | Eigener Reset-Link → 403 |
| T-USR-06 | Deaktivieren: Sessions, Tokens, Links gelöscht, laufender Timer gestoppt (Dauer bis jetzt), Login 401 |
| T-USR-07 | Link für deaktivierten User → `409 user_deactivated` |
| T-USR-08 | Reaktivieren eines Users mit Passwort → `link.purpose = 'reset'`, Status `invited`, Login mit altem Passwort `401`; eines nie eingeladenen → `invite` |
| T-USR-09 | Letzten Admin deaktivieren / herabstufen / löschen (auch sich selbst) → `409 last_admin`; mit zweitem Admin → ok |
| T-USR-10 | User mit Time Entry löschen → `409 has_dependencies`; ohne → 204, Assignments/Rates/Budgets weg |
| T-USR-11 | Manager: Member anlegen ok; Manager/Admin anlegen 403; Member-Role ändern 403; Admin deaktivieren 403; Member deaktivieren/reaktivieren ok |
| T-USR-12 | Herabstufen Manager → Member: `allProjects` true; Hochstufen Member mit Assignments → Assignments gelöscht |
| T-USR-13 | `allProjects` bei Admin → 400 |
| T-USR-14 | Assignment entfernen stoppt laufenden Timer des Members auf diesem Project |
| T-USR-15 | `GET /users` Sortierung und Status; Member → 403 |
| T-USR-16 | E-Mail doppelt (andere Schreibweise) → `409 email_taken` |

**Rechte-Matrix** (`features/access/matrix.test.ts`, tabellengetrieben, ein `test.each` pro Zeile, je Role ein User mit Token; Member mit „Ausgewählte“ = Project A, Project B fremd)

| ID | Request | admin | manager | member |
|---|---|---|---|---|
| T-MX-01 | `POST /customers` | 201 | 201 | 403 |
| T-MX-02 | `PATCH /customers/{id}` | 200 | 200 | 403 |
| T-MX-03 | `DELETE /customers/{id}` (leer) | 204 | 204 | 403 |
| T-MX-04 | `POST /projects` | 201 | 201 | 403 |
| T-MX-05 | `PATCH /projects/{A}` | 200 | 200 | 403 |
| T-MX-06 | `PATCH /projects/{B}` | 200 | 200 | 404 |
| T-MX-07 | `DELETE /projects/{id}` (leer) | 204 | 204 | 403 |
| T-MX-08 | `GET /projects` enthält B | ja | ja | nein |
| T-MX-09 | `GET /projects` A hat `hourlyRateMinor` | ja | ja | nein |
| T-MX-10 | `GET /customers` hat `address` | ja | ja | nein |
| T-MX-11 | `PATCH /settings { defaultTasks }` | 200 | 200 | 403 |
| T-MX-12 | `PATCH /settings { currency }` | 200 | 403 | 403 |
| T-MX-13 | `PATCH /settings { membersSeeAmounts }` | 200 | 403 | 403 |
| T-MX-14 | `GET /settings` | 200 | 200 | 200 |
| T-MX-15 | `GET /invoices` | 200 | 200 | 404 |
| T-MX-16 | `POST /invoices` | 201 | 201 | 404 |
| T-MX-17 | `GET /estimates` | 200 | 200 | 404 |
| T-MX-18 | `GET /backup` | 200 | 403 | 403 |
| T-MX-19 | `GET /users` | 200 | 200 | 403 |
| T-MX-20 | `POST /time-entries` eigener auf A | 201 | 201 | 201 |
| T-MX-21 | `POST /time-entries` eigener auf B | 201 | 201 | 400 (`projectId`) |
| T-MX-22 | `POST /time-entries { userId: member }` auf A | 201 | 201 | – |
| T-MX-23 | `POST /time-entries { userId: anderer }` als Member | – | – | 403 |
| T-MX-24 | `POST /time-entries { userId: member }` auf B | 400 | 400 | – |
| T-MX-25 | `POST /time-entries { userId: deaktiviert }` | 400 (`userId`) | 400 | – |
| T-MX-26 | `PATCH` fremder gestoppter Time Entry | 200 | 200 | 404 |
| T-MX-27 | `PATCH` fremder laufender Time Entry | 409 `running` | 409 | 404 |
| T-MX-28 | `PATCH { userId }` | 400 | 400 | 400 |
| T-MX-29 | `PATCH` eigener `{ hourlyRateMinor }` | 200 | 200 | 403 |
| T-MX-30 | `GET /time-entries` ohne `userId` | alle | alle | eigene |
| T-MX-31 | `GET /time-entries?userId=anderer` | 200 | 200 | 403 |
| T-MX-32 | Time Entry hat `hourlyRateMinor` (Flag aus / an) | ja/ja | ja/ja | nein/ja |
| T-MX-33 | `POST /expenses { userId: member }` | 201 | 201 | – |
| T-MX-34 | `GET /expenses` ohne `userId` | alle | alle | eigene |
| T-MX-35 | `PATCH` fremde Ausgabe | 200 | 200 | 404 |
| T-MX-36 | `GET /reports` Member ohne Flag: nur eigene Zeilen | – | – | ✔ |
| T-MX-37 | `GET /reports?userId=anderer` ohne / mit `seeProjectReport` | 200 | 200 | 403 / 200 |
| T-MX-38 | Report-Sums haben `amountMinor` (Flag aus / an) | ja | ja | nein / ja |
| T-MX-39 | Report mit Flag: fremde Ausgaben fehlen | – | – | ✔ |
| T-MX-40 | Project A hat `budget`/`budgetUsage` (Flag `seeBudget` aus / an); Betrag-Budget nur mit `seeAmounts` | ja | ja | nein / ja |
| T-MX-41 | Project hat `userBudgets`: alle / alle / nur eigenes | ✔ | ✔ | ✔ |
| T-MX-42 | Project hat `userRates` | ja | ja | nein |
| T-MX-43 | `POST /timer/start { timeEntryId: fremder }` | 403 | 403 | 403 |
| T-MX-44 | `POST /timer/start` auf B | 201 | 201 | 400 |
| T-MX-45 | CSV: letzte Spalte User; Member ohne `seeAmounts`: keine Spalte Hourly Rate, Betrag leer bei Time, gefüllt bei Ausgabe | ✔ | ✔ | ✔ |

**Gesperrte Projects und Timer** (`features/access/project-access.test.ts`)

| ID | Fall |
|---|---|
| T-LCK-01 | Member mit eigenem Time Entry auf A, Assignment entfernt → `GET /projects` enthält A mit `locked: true` |
| T-LCK-02 | Eigenen Time Entry auf gesperrtem A ändern/löschen → 403 |
| T-LCK-03 | Neuer Time Entry auf gesperrtem A → 400 `projectId` |
| T-LCK-04 | Report enthält die Stunden auf A weiter |
| T-LCK-05 | Wechsel „Alle“ → „Ausgewählte“ ohne A stoppt laufenden Timer auf A |
| T-LCK-06 | Ein Timer pro User: Admin und Member laufen gleichzeitig; neuer Timer des Admins stoppt nur seinen |
| T-LCK-07 | Archivieren ändert keine Assignment; reaktiviert sehen dieselben Members das Project |

**Rates und Budgets** (`features/projects/user-rates.test.ts`, `budget-usage.test.ts`)

| ID | Fall |
|---|---|
| T-UR-01 | `userRates` speichern; neuer Time Entry des Users übernimmt die Rate nach E63 |
| T-UR-02 | Time Entry von Admin für Member angelegt → Rate des Members |
| T-UR-03 | `userRates` für User ohne Zugriff → 400; für nicht-billable Task → 400 |
| T-UR-04 | `userRates` + `applyToTimeEntries`: nur Time Entries des Users im Task/Project ändern sich; von Hand korrigierte bleiben ohne `includeOverridden` |
| T-UR-05 | Project-Rate ändern + übernehmen: Time Entries mit User-Override behalten ihre Rate |
| T-UR-06 | Customer-Rate ändern + übernehmen: dito |
| T-UR-07 | Zeilen anderer User bleiben beim Speichern unangetastet |
| T-UR-08 | Task löschen (ohne Time Entries) löscht seine `user_rates` |
| T-UB-01 | `userBudgets` speichern; `usage.used` = gerundete Sekunden aller eigenen Time Entries im Project, auch nicht-billable und abgerechnete |
| T-UB-02 | Laufender Timer zählt bis jetzt |
| T-UB-03 | `userBudgetMonthly`: nur aktueller Monat (Zeitzone der Instanz) |
| T-UB-04 | Time Entries anderer User zählen nicht |
| T-UB-05 | `budgetUsage` des Projects stimmt mit dem früheren Browser-Ergebnis überein (Fälle aus `budget-display.test.ts` übernehmen) |
| T-UB-06 | `seconds <= 0` → 400 |

**Rechnung, Backup, Sprache**

| ID | Fall |
|---|---|
| T-INVAPI-01 | Import ohne `mergeRates` mit zwei Usern verschiedener Rate → zwei Positionen |
| T-INVAPI-02 | Import mit `mergeRates` → eine Pauschale, Summe centgenau |
| T-INVAPI-03 | Time Entries deaktivierter User werden importiert; laufende nicht |
| T-BAK-01 | Backup mit Admin-Token → 200; Manager → 403; herabgestufter Admin → 403; deaktivierter Admin → 401 |
| T-BAK-02 | Restore eines Pre-Team-Backups (Datei aus T-MIG-02) → Platzhalter-Admin, Setup nötig, Setup-Link im Log |
| T-I18N-01 | Report-CSV in Instanzsprache, egal welche Sprache der User hat |

### 10.4 Frontend-Hook-Tests

Je Hook ein Test-File neben dem Hook (Muster bestehender `*.test.ts` in `packages/frontend/src`).

| ID | Hook | Fälle |
|---|---|---|
| T-H-01 | `useSession` | `can()` je Role und Flag; `teamUi` |
| T-H-02 | `useSetupPage` | Startweg Default Docker Desktop; „Neuen Link“ → Statusmeldung; 429 → Text mit Sekunden, Knopf wieder aktiv |
| T-H-03 | `useLinkPage` | gültig/ungültig; Setup ohne E-Mail → Feldfehler; zu kurz → Feldfehler |
| T-H-04 | `useForgotPage` | Absenden → Antwortzustand |
| T-H-05 | `useProfileForm` | Feld „Aktuelles Passwort“ erscheint erst bei geänderter E-Mail |
| T-H-06 | `useApiTokens` | Anlegen zeigt Secret einmal; Widerruf entfernt Zeile |
| T-H-07 | `useTeamPage` | eine offene Zeile; Entwurf und „Ungespeicherte Änderungen“; Speichern-Knopf deaktiviert ohne Änderung; Herabstufen setzt „Alle Projects“ + Hinweis; Link bleibt bis Ausblenden |
| T-H-08 | `useMembersSee` | Entwurf, Verwerfen, Speichern; Manager nur lesend |
| T-H-09 | `useUserRates` | Placeholder nach `resolveRate`; Zeilen nur User mit Zugriff; Spalten nur aktive billable Tasks; offen, sobald Override existiert |
| T-H-10 | `useTimePage` | `user`-Parameter; fremder User: kein Timer, Dialog nur Dauer |
| T-H-11 | `useReportsPage` | Filter User in URL; Member ohne Flag ohne Filter |
| T-H-12 | `useNewInvoice` | Checkbox nur sichtbar, wenn sie die Vorschau ändert |
| T-H-13 | `useNavItems` | Member ohne Rechnungen/Angebote/Settings; Name-Link |
| T-H-14 | `useCopy` | Clipboard-Fehler → Fallback-Text |

### 10.5 e2e

| ID | Spec-Datei | Role | Fall |
|---|---|---|---|
| T-E2E-01 | `auth.setup.ts` | – | Setup-Seite sichtbar, Startweg-Karten; Link mit `readLink('setup')` öffnen; E-Mail + Passwort; angemeldet; Onboarding und Settings wie heute; `admin.json` speichern. Ab Etappe 3 zusätzlich: Manager und Member per `POST /users` anlegen, Einladung per `POST /auth/links/{token}` einlösen, `manager.json` und `member.json` speichern |
| T-E2E-02 | `login.spec.ts` | – | Logout auf „Mein Konto“; Login-Dialog mit E-Mail/Passwort; falsches Passwort → Fehlertext |
| T-E2E-03 | `login.spec.ts` | – | „Passwort vergessen?“ → `/forgot` → Antwortkarte; `readLink('reset')` → neues Passwort → angemeldet |
| T-E2E-04 | `invite.spec.ts` | admin | User anlegen, Link aus der Zeile kopieren, in neuem Kontext öffnen, Passwort setzen, Status Aktiv |
| T-E2E-05 | `invite.spec.ts` | admin | Reset-Link für User: dessen alte Session landet im Login-Dialog |
| T-E2E-06 | `account.spec.ts` | member | Sprache „English“ → UI englisch; Rechnung/CSV (als Admin geprüft) bleiben deutsch |
| T-E2E-07 | `account.spec.ts` | member | E-Mail ändern verlangt Passwort; Passwortwechsel beendet zweite Session (zweiter Kontext) |
| T-E2E-08 | `account.spec.ts` | admin | Token anlegen, mit `request` + Bearer nutzen, widerrufen → 401; Reset-Link löscht Token |
| T-E2E-09 | `roles.spec.ts` | member | Navigation ohne Settings, Rechnungen, Angebote; `/invoices` → 404-Seite; Project-Liste ohne Rates; kein „Neues Project“; Report ohne Filter User |
| T-E2E-10 | `roles.spec.ts` | manager | Settings-Tabs Tasks + Team, kein Allgemein; Team: Admin-Zeile „nur lesen“; Schalter nur lesend |
| T-E2E-11 | `roles.spec.ts` | admin | Settings-Tab Team auch solo sichtbar |
| T-E2E-12 | `assignments.spec.ts` | admin + member | Member mit „Ausgewählte“ sieht nur A; Admin entfernt A per `PATCH /users/{id}` (API; der Team-Tab kommt erst in Etappe 6) während Member-Timer läuft → Timer gestoppt; Member sieht A gesperrt mit Hinweis, kann nicht bearbeiten; direkte URL `/projects/B` → 404-Seite |
| T-E2E-13 | `team.spec.ts` | admin | Liste, Zeile aufklappen, Role ändern + Speichern; Abbrechen verwirft; Deaktivieren mit Bestätigung → Gruppe Deactivated; Reaktivieren zeigt Link; Löschen mit Daten → Hinweis |
| T-E2E-14 | `team.spec.ts` | admin | „Was Members sehen“: Vorschau folgt Entwurf; Speichern; Member sieht danach Beträge |
| T-E2E-15 | `time-team.spec.ts` | admin | „Zeit von“ Anna; Eintrag für Anna nur mit Dauer; fremder laufender Eintrag zeigt „läuft“ ohne Bearbeiten |
| T-E2E-16 | `time-team.spec.ts` | admin | Report Filter User, Zeilen pro User, CSV letzte Spalte User |
| T-E2E-17 | `user-rates.spec.ts` | admin | Rates pro User eintragen, Übernehmen-Dialog, Time Entry des Users hat neue Rate |
| T-E2E-18 | `user-rates.spec.ts` | admin + member | User-Budget anlegen; Karte auf Project-Seite; Hinweis auf der Zeitseite des Members |
| T-E2E-19 | `invoices.spec.ts` (erweitern) | admin | „Rates zusammenfassen“ erscheint nur bei gemischten Rates, erzeugt Pauschale |
| T-E2E-20 | alle bestehenden Specs | admin | laufen unverändert mit `admin.json` |

---

## 11. Reihenfolge der Umsetzung

Jede Etappe ist ein eigener PR auf Branch `teams` (oder Unterbranch). Abnahmekriterien sind abhakbar; alle müssen erfüllt sein.

### Etappe 1: Schema, Migration, Auth-Kern (Backend)

Umfang: Abschnitt 4 komplett; `passwords.ts`, `tokens.ts`, `sessions.service.ts`, `api-tokens.service.ts`, `links.ts`, neue Middleware, `/auth/*`, `/me*`, Config ohne Secret, `DRECK_PUBLIC_URL`, Log-Zeilen, `chmod 0600`, neue Fehlercodes, `test-app.ts` neu. `time_entries.user_id`/`expenses.user_id` werden in dieser Etappe überall mit dem Actor befüllt (noch ohne Rechte-Prüfung). `load-secret.ts` und Test gelöscht.

Abnahme:
- [ ] T-MIG-01–04, T-AUTH-01–18, T-ME-01–10, T-NAME-01 grün.
- [ ] Alle bestehenden Backend-Tests grün mit `createTestApp()` (Admin-Token statt Secret).
- [ ] `grep -r "DRECK_SECRET\|loadSecret\|TEST_SECRET" packages/backend/src` findet nur die Warnung in `main.ts`.
- [ ] `bun run check` grün.

### Etappe 2: Login-UI, Setup, Einladung, Reset, Mein Konto, Seed, e2e-Fixtures

Umfang: `SessionProvider`, öffentliche Routen, `SetupPage`, `ForgotPage`, `LinkPage` (Zwecke `setup` und `reset`; `invite` folgt mit `/users` in Etappe 3), `LoginDialog` mit E-Mail, `AccountPage`, Sprache pro User (UI und Dokumente nach E76), Logout umziehen, Navigation mit Name-Link, Solo-Seed ohne Secret (`--team` erst in Etappe 6), e2e-Infrastruktur aus 10.1 mit `admin.json`, `playwright.docs.config.ts` auf Login statt Secret.

Abnahme:
- [ ] T-H-02–06, T-H-14, T-I18N-01 grün.
- [ ] T-E2E-01–03, T-E2E-06 (ohne Rechnungs-Teil), T-E2E-07, T-E2E-08, T-E2E-20 grün.
- [ ] `bun run dev:seed` startet, Login mit `admin@dreck.test` klappt.
- [ ] Setup-Seite im Browser (Chrome DevTools MCP) ohne Konsolenfehler, auch mit `prefers-reduced-motion`.
- [ ] `bun run check`, `bun run test`, `bun run test:e2e` grün.

### Etappe 3: Roles, Rechte-Matrix, Assignments

Umfang: `access.ts`, `project-access.ts`, `redact.ts`, Settings-Flags (API), Rechte in allen Routen, gesperrte Projects, Timer pro User, Timer-Stopp bei Zugriffsverlust und Deaktivieren, `users.service.ts` mit Assignments (API `/users` vollständig), `LinkPage` mit Zweck `invite`. UI: Navigation, Settings-Tabs „Allgemein“/„Tasks“ je Role (Tab „Team“ erst in Etappe 6), Ausblenden von Aktionen ohne Recht, gesperrte Projects mit Hinweis.

Abnahme:
- [ ] T-ACC-01, T-LCK-01–07, T-USR-01–16 grün.
- [ ] T-MX-01–21, 26, 29–32, 34–39, 43, 44 grün (die übrigen folgen in Etappe 4 und 5).
- [ ] T-H-01, T-H-13 grün.
- [ ] T-E2E-01 (mit Manager/Member), T-E2E-09, T-E2E-12 grün.
- [ ] `bun run check`, `bun run test`, `bun run test:e2e` grün.

### Etappe 4: Time Entries im Team

Umfang: Buchen für andere (Time Entries, Ausgaben), `409 running`, `strict` PATCH, Zeitseite mit „Zeit von“, Dialog mit Feld „User“, Ausgabenliste mit Spalte/Filter, Report mit Filter und User-Zeilen, CSV-Spalte.

Abnahme:
- [ ] T-MX-22–25, 27, 28, 33, 45 grün.
- [ ] T-H-10, T-H-11 grün.
- [ ] T-E2E-15, T-E2E-16 grün.
- [ ] `bun run check`, `bun run test`, `bun run test:e2e` grün.

### Etappe 5: Hourly Rate und User-Budget pro User, Rechnungen

Umfang: `user_rates`, `user_budgets`, `resolveRate`, `projectRates`/`applyChangedRates` pro User, `budget-usage.ts` serverseitig, `useMonthlySums.ts` löschen, Abschnitte in „Edit project“, Karte, Hinweis auf der Zeitseite, `mergeRates`.

Abnahme:
- [ ] T-RATE-01–04, T-INV-01–05, T-UR-01–08, T-UB-01–06, T-INVAPI-01–03, T-MX-40–42 grün.
- [ ] T-H-09, T-H-12 grün.
- [ ] T-E2E-17–19 grün; `e2e/budgets.spec.ts` und `e2e/rate-change.spec.ts` unverändert grün.
- [ ] `grep -r useMonthlySums packages/frontend/src` leer.
- [ ] `bun run check`, `bun run test`, `bun run test:e2e` grün.

### Etappe 6: Team-Tab, Backup, Team-Seed

Umfang: `TeamPage` mit allen Komponenten aus 8.2, Tab „Team“ in `SettingsNav`, „Was Members sehen“ mit Vorschau, Backup-Rechte, Seed `--team`, `dev:seed:team`.

Abnahme:
- [ ] T-H-07, T-H-08, T-BAK-01, T-BAK-02 grün.
- [ ] T-E2E-04, T-E2E-05, T-E2E-06 (vollständig), T-E2E-10, T-E2E-11, T-E2E-13, T-E2E-14 grün.
- [ ] `bun run dev:seed:team`: Login als `anna@dreck.test` zeigt Member-Sicht mit User-Budget-Hinweis; `ben@dreck.test` sieht genau zwei Projects.
- [ ] Team-Tab im Browser ohne Konsolenfehler, auch bei 375 px Breite.
- [ ] `bun run check`, `bun run test`, `bun run test:e2e` grün.

### Etappe 7: Docs, Screenshots, Changelog

Umfang: Abschnitt 9.2 und 9.3; `docs/spec.md` mit Abschnitt „Team“; `.specs/team.md` löschen; `.scratch/team/` bleibt bis zum Merge.

Abnahme:
- [ ] `bun run docs:screenshots` grün, neue Bilder in `docs/img`.
- [ ] README, `docs/self-hosting.md` enthalten kein `DRECK_SECRET` mehr außer im Upgrading-Hinweis.
- [ ] `CHANGELOG.md` mit Abschnitt Breaking.
- [ ] `bun run check`, `bun run test`, `bun run test:e2e` grün.
