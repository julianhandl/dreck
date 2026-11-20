# Backup und Restore im Team

Label: wayfinder:grilling
Type: grilling
Status: open
Parent: [Team-Setup](../map.md)

## Question

Was ändert sich an Backup und Restore, wenn die Datenbank User, Passwort-Hashes, Sessions und API-Tokens enthält? Heute liefert `GET /backup` die ganze SQLite-Datei per `VACUUM INTO` (`packages/backend/src/features/backup/backup.routes.ts`), Restore geht nur offline durch Ersetzen von `/data/dreck.db` (README „Backup and restore“). Backup ist laut [Rechte je Role](04-permissions-matrix.md) nur für Admins.

- Bleiben Passwort-Hashes, `sessions` und Token-Hashes im Backup, oder werden Sessions beim Snapshot weggelassen? Wer die Datei hat, hat alle Hashes: reicht der Hinweis in den Docs?
- Restore eines alten Backups bringt alte Passwörter, gelöschte User und gültige alte Sessions zurück: alle Sessions beim Start nach einem Restore ungültig machen? Woran erkennt Dreck einen Restore?
- Restore eines Backups von vor der Team-Migration: läuft die Migration einfach erneut (Platzhalter-Admin, Setup-Link)?
- Backup per API-Token statt Bearer-Secret (CronJob in `docs/self-hosting.md`): braucht es einen Token nur für Backup, oder reicht der persönliche Token eines Admins?
- Was passiert mit dem Backup, das Migrationen vorher schreiben (`backup-before-<migration>.db`), wenn es Hashes enthält?

## Vorgaben aus [Persönliche Einstellungen pro User](11-personal-settings.md)

- API-Tokens laufen nicht ab, jede Role darf welche anlegen, ein Token hat die aktuellen Rechte seines Users. Der Backup-CronJob kann also den persönlichen Token eines Admins nutzen, ohne dass er nach Wochen bricht.
- Das Einlösen eines Reset-Links löscht alle Sessions und Tokens des Users; Deaktivieren sperrt sie. Für den Restore klären: Gelten Tokens aus einem alten Backup wieder?
- Der Dateiname des Backups nutzt weiter die Zeitzone der Instanz.
