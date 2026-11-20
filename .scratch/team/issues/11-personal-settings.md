# Persönliche Einstellungen pro User

Label: wayfinder:grilling
Type: grilling
Status: open
Parent: [Team-Setup](../map.md)

## Question

Welche Einstellungen gehören dem User, welche bleiben bei der Instanz, und wo pflegt ein User sie? Heute liegen `language` und `timezone` nur instanzweit in `settings` (`packages/backend/src/features/settings/settings.table.ts`, Settings „Allgemein“, laut [Rechte je Role](04-permissions-matrix.md) nur Admin).

- Sprache und Zeitzone pro User, mit der Instanz als Default, oder weiter nur instanzweit? Was gilt für Log-Zeilen, CSV, Rechnungen und Angebote (Sprache des Customers?)?
- Zeitzone pro User berührt „aktueller Monat“ bei User-Budgets und beim monatlichen Budget des Projects (K9 in [Budget pro User](07-budget-per-user.md)) sowie „heute“ auf der Zeitseite: wessen Zeitzone zählt?
- Eigene Seite „Mein Konto“ (Name, E-Mail, Passwort ändern, persönliche API-Tokens `dreck_…` aus [Login, Setup und Migration](01-login-setup-migration.md)) oder ein Tab in Settings? Was sieht ein Member in Settings überhaupt?
- Passwort ändern: altes Passwort nötig? Werden andere Sessions beendet? E-Mail ändern: darf der User das selbst, und was passiert mit dem Login?
- API-Tokens: Name, letzte Nutzung, Ablauf? Rechte eines Tokens = Rechte des Users? Sieht ein Admin fremde Tokens oder kann er sie widerrufen?
