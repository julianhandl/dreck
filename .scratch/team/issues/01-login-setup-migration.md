# Login, Setup und Migration

Label: wayfinder:grilling
Type: grilling
Status: resolved
Blocked by: 02
Parent: [Team-Setup](../map.md)

## Question

Wie melden sich User an und wie entsteht der erste Admin, auf neuen wie auf bestehenden Instanzen? Zu entscheiden: Identität (E-Mail oder Username), Rolle des Instance Secrets (nur noch Setup-Token?), Setup-Flow beim ersten Login, Zuordnung bestehender Daten bei der Migration einer Solo-Instanz, Bearer-Token für die API pro User, Passwort-Reset ohne Mail-Versand, Deaktivieren/Löschen eines Users und was mit seinen Sessions passiert.

## Answer

- **Identität:** E-Mail als Login (eindeutig, ohne Beachtung der Groß-/Kleinschreibung, nicht verifiziert) plus Pflichtfeld Name für Spalten und Filter. Admins ändern beides bei allen Usern, jeder User bei sich selbst.
- **Instance Secret entfällt ganz.** Nach dem Wegfall von Bearer-Secret und signiertem Cookie (siehe [Passwort-Hashing und Sessions pro User](02-password-sessions-research.md)) hat es keine Aufgabe mehr. `packages/backend/src/features/auth/secret/load-secret.ts`, `<DRECK_DATA_DIR>/secret`, `DRECK_SECRET` und `DRECK_SECRET_FILE` werden gestrichen. Ist eine der Variablen noch gesetzt, schreibt Dreck beim Start eine Warnung („wird ignoriert") in den Log und startet trotzdem, damit Compose-Dateien und k8s-Manifeste nicht brechen.
- **Migration:** Sie legt einen Platzhalter-Admin ohne E-Mail und Passwort an und ordnet ihm alle bestehenden Daten zu, die künftig einem User gehören (mindestens Time Entries). Damit ist `user_id` sofort `NOT NULL`. Eine neue Instanz durchläuft dieselbe Migration, Setup ist also für frische und migrierte Instanzen gleich. Ein Solo-User richtet nach dem Update einmal sein Login ein: Breaking Change in den Release Notes.
- **Setup über einen Link im Log:** Solange der Platzhalter-Admin kein Passwort hat, zeigt jede Route die Setup-Seite. Bei jedem Start schreibt Dreck einen Setup-Link (`/setup/<token>`) in den Log, auf Knopfdruck („Neuen Link in den Log schreiben") auch einen neuen. Der Setup-Link ist technisch ein Einladungslink für den Platzhalter-Admin. Über ihn setzt man E-Mail, Name und Passwort. Die Seite erklärt in einfacher Sprache und als Accordion, wie man den Log öffnet: `docker run` → `docker logs dreck`, Compose → `docker compose logs app`, Docker Desktop → Containers → dreck → Logs, Kubernetes → `kubectl logs`.
- **Recovery über einen Link im Log:** „Passwort vergessen?" auf der Login-Seite fragt die E-Mail ab. Bei einem aktiven Admin schreibt Dreck einen Reset-Link in den Log, einmalig und 1 h gültig. Die Antwort ist immer gleich („Ist das ein Admin-Konto, steht der Link jetzt im Log des Containers. Sonst wende dich an einen Admin."), die Anleitung ist dasselbe Accordion wie beim Setup. Die Recovery legt nie einen neuen Admin an. Wer Logs lesen kann, kann Admin werden: akzeptiert, weil der Link nur auf Anfrage entsteht, einmalig ist und nach 1 h abläuft.
- **Einladung und Reset durch einen Admin:** Der Admin legt einen User an (E-Mail, Name, Role) und bekommt einen einmaligen Link, den er selbst weitergibt. Ein Reset-Link funktioniert genauso: altes Passwort und alle Sessions werden ungültig. Beide sind 7 Tage gültig, ein neuer Link macht den alten desselben Users ungültig. Kein Initialpasswort.
- **API:** `Authorization: Bearer <secret>` entfällt. Jeder User erzeugt persönliche API-Tokens (Form aus der Research) mit genau seinen Rechten. Tokens sind privat: auch Admins sehen oder widerrufen keine fremden, ihr Hebel ist Deaktivieren. Backup (`GET /api/v1/backup`) darf nur ein Admin. Skripte tauschen das Secret gegen das Token eines Admins: Breaking Change in Release Notes, README und `docs/self-hosting.md`.
- **Deactivated** (GLOSSARY): Der User kann sich nicht anmelden. Sessions, API-Tokens und offene Links werden gelöscht, die Daten bleiben in Reports, ein Admin kann ihn reaktivieren, einen Member auch ein Manager (geändert in [Settings-Tab „Team“](08-team-settings-tab.md)), danach Reset-Link. Löschen nur, solange dem User keine Daten gehören, sonst `409 has_dependencies` (Muster `deleteCustomer` in `packages/backend/src/features/customers/customers.service.ts`, FK `restrict`). Der letzte aktive Admin lässt sich weder deaktivieren noch herabstufen, auch nicht von sich selbst.
- **Sessions:** 90 Tage fix, keine Sliding Expiry, Login-Dialog über der aktuellen Seite wie heute. Beim eigenen Passwortwechsel prüft Dreck das aktuelle Passwort und beendet die anderen Sessions.
- **Throttle:** Login-Fehlversuche pro E-Mail, mit Dummy-`verify` bei unbekannter E-Mail gegen Timing. Setup- und Recovery-Link-Anfragen über die globale Bremse aus `login-throttle.ts` (10/min, `429` mit `Retry-After`).
