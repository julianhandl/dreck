# Backup und Restore im Team

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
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

## Answer

- **Backup bleibt die unveränderte Vollkopie** (`VACUUM INTO`, `backup.routes.ts`): Passwort-Hashes, `sessions` und Token-Hashes bleiben drin, kein Stripping, damit Logins und Tokens nach dem Restore funktionieren. Schutz = Doku-Hinweis in README und `docs/self-hosting.md`: Das Backup enthält Zugangsdaten-Hashes, behandle es wie die Datenbank selbst.
- **Keine Restore-Erkennung.** Nach dem Restore gilt der Stand des Backups (User, Passwörter, Sessions mit ihrem Ablauf, Tokens). Kein „alle Sessions bei jedem Start ungültig“. README-Satz: „Nach dem Restore gilt der Stand des Backups, auch für Passwörter und Zugänge.“ Abmelden einzelner User geht über den Reset-Link.
- **Backup von vor der Team-Migration:** kein Sonderweg. Die Migration läuft beim Start erneut (Platzhalter-Admin, Setup-Link im Log); ein Backup mit Team-Stand in einem älteren Build trifft die bestehende „Datenbank ist neuer“-Sperre in `run-migrations.ts`. Test: Restore eines Pre-Team-Backups ergibt Setup-Link.
- **Backup per CronJob:** kein eigener Backup-Token. Der persönliche API-Token eines Admins genügt (`GET /backup` bleibt Admin-only). `docs/self-hosting.md` ersetzt `Bearer <secret>` durch `Bearer dreck_…`, warnt vor `403` bei deaktiviertem oder herabgestuftem Admin und empfiehlt einen eigenen Admin-User für Automatisierung.
- **`backup-before-<migration>.db`:** unverändert, letzte 3 bleiben, gleiche Schutzstufe wie `dreck.db`, neu mit Rechten `0600`; im Doku-Hinweis erwähnt.
- Dateiname des Backups nutzt weiter die Zeitzone der Instanz.
