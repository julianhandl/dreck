# Persönliche Einstellungen pro User

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Parent: [Team-Setup](../map.md)

## Question

Welche Einstellungen gehören dem User, welche bleiben bei der Instanz, und wo pflegt ein User sie? Heute liegen `language` und `timezone` nur instanzweit in `settings` (`packages/backend/src/features/settings/settings.table.ts`, Settings „Allgemein“, laut [Rechte je Role](04-permissions-matrix.md) nur Admin).

- Sprache und Zeitzone pro User, mit der Instanz als Default, oder weiter nur instanzweit? Was gilt für Log-Zeilen, CSV, Rechnungen und Angebote (Sprache des Customers?)?
- Zeitzone pro User berührt „aktueller Monat“ bei User-Budgets und beim monatlichen Budget des Projects (K9 in [Budget pro User](07-budget-per-user.md)) sowie „heute“ auf der Zeitseite: wessen Zeitzone zählt?
- Eigene Seite „Mein Konto“ (Name, E-Mail, Passwort ändern, persönliche API-Tokens `dreck_…` aus [Login, Setup und Migration](01-login-setup-migration.md)) oder ein Tab in Settings? Was sieht ein Member in Settings überhaupt?
- Passwort ändern: altes Passwort nötig? Werden andere Sessions beendet? E-Mail ändern: darf der User das selbst, und was passiert mit dem Login?
- API-Tokens: Name, letzte Nutzung, Ablauf? Rechte eines Tokens = Rechte des Users? Sieht ein Admin fremde Tokens oder kann er sie widerrufen?

## Answer

- **Sprache pro User:** neue Spalte `users.language` (`'de' | 'en'`, nullable). `null` heißt „Wie die Instanz“, Default für jeden neuen User; kein Sprachfeld beim Anlegen im Team-Tab, ein Admin ändert fremde Sprachen nicht. Die UI-Sprache ist `user.language ?? settings.language` (heute nur `settings.language` in `packages/frontend/src/i18n/I18nProvider.tsx`). Seiten vor dem Login (Login, Setup, Einladung, Reset) nehmen wie heute die Sprache des Browsers.
- **Sprache der Dokumente bleibt die Sprache der Instanz**, egal wer öffnet: Dokument von Rechnung und Angebot (Labels, Datumsformat, Druck), Texte der Positionen beim Import (`invoice-import.ts` tut das schon), CSV des Reports samt Trennzeichen (`report-csv.ts` tut das schon). `InvoiceDocument.tsx` und das Dokument des Angebots rendern mit `messages[settings.language]` statt `useI18n()`; die Bedienoberfläche rundherum folgt dem User. Log-Zeilen bleiben Englisch (siehe [Setup- und Recovery-Seite](09-setup-recovery-page.md)).
- **Settings „Allgemein“:** Feld „Sprache“ bleibt, Hinweis „Gilt für Rechnungen, Angebote und CSV und für alle User, die keine eigene Sprache gewählt haben.“ Das Onboarding setzt weiter Sprache und Zeitzone der Instanz.
- **Zeitzone nur instanzweit**, kein Wert pro User. `time_entries.date` (`timer.service.ts`), „heute“ (Fortsetzen, vergessener Timer), Monatsgrenzen von Budget und User-Budget und der Dateiname des Backups gelten in der Zeitzone der Instanz.
- **Seite „Mein Konto“ unter `/account`** für jede Role, eine Seite im zweispaltigen Formular-Layout von `SettingsPage.tsx`, jeder Abschnitt mit eigenem Speichern, kein Prototyp:
  1. **Profil:** Name, E-Mail, Sprache (Select „Wie die Instanz (Deutsch)“ / „Deutsch“ / „English“), Role nur lesend („Deine Role: Member“). Name ohne Passwort änderbar. Sobald die E-Mail geändert ist, erscheint „Aktuelles Passwort“ als Pflichtfeld; Sessions bleiben; vergebene E-Mail → `409` am Feld `email`; keine Bestätigung per Mail.
  2. **Passwort:** aktuelles und neues Passwort, je mit „anzeigen“, keine Wiederholung. Danach werden alle anderen Sessions des Users gelöscht, die aktuelle bleibt; API-Tokens bleiben.
  3. **API-Tokens:** Liste mit Name, erstellt, zuletzt genutzt (relativ: „heute“, „vor 3 Tagen“, „nie“) und „Widerrufen“ mit Bestätigung. „Neuer Token“ fragt den Namen ab und zeigt den Klartext genau einmal mit Kopier-Button und „Wird nur jetzt angezeigt“.
  4. **Abmelden:** zieht von Settings „Allgemein“ hierher, weil Manager und Members „Allgemein“ nicht sehen.
- **Navigation** (`packages/frontend/src/app/layout/MainNav.tsx`): Desktop rechts „Settings“ (nur Admin und Manager; Manager sieht „Tasks“ und „Team“) und der Name des Users als Link auf `/account`; mobil beide am Ende der Liste. Members sehen den Menüpunkt Settings nicht.
- **API-Tokens:** `dreck_…` wie in [Passwort-Hashing und Sessions](02-password-sessions-research.md), aber **ohne Ablauf** (`expires_at` entfällt). Name Pflicht, höchstens 100 Zeichen, nicht eindeutig, keine Obergrenze für die Anzahl. Alle Roles dürfen Tokens anlegen; ein Token hat die aktuellen Rechte seines Users (Role und Assignments live aus der DB). `last_used_at` wird höchstens einmal pro Stunde geschrieben (Bedingung im `UPDATE`). Widerruf = löschen.
- **Fremde Tokens:** Ein Admin sieht keine fremden Tokens. Deaktivieren sperrt alle Tokens des Users (Auth prüft „User aktiv“), Löschen entfernt sie per Cascade, das Einlösen eines Reset-Links löscht alle Sessions **und** alle Tokens. Der eigene Passwortwechsel lässt Tokens bestehen.
- **Out of scope:** Zeitzone pro User, Sprache pro Customer, „Konto löschen“ oder „Deaktivieren“ in „Mein Konto“.
