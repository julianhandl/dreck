# Passwort-Hashing und Sessions pro User in Bun/Hono

Label: wayfinder:research
Type: research
Status: resolved
Parent: [Team-Setup](../map.md)

## Question

Welche Mittel bieten Bun und Hono (installierte Versionen: hono ^4.13, Bun-Runtime) für Passwort-Hashing und für an einen User gebundene Sessions? Insbesondere: `Bun.password` (Algorithmen, Defaults, Verify), ob das heutige zustandslose signierte Cookie (`packages/backend/src/features/auth/session-cookie.ts`) mit User-ID tragfähig ist oder serverseitige Sessions nötig sind, um bei Deaktivierung oder Passwortwechsel Sessions zu widerrufen, und Optionen für persönliche API-Tokens (Hashing, Speicherung). Ohne neue Dependency, wenn möglich.


## Answer

- **`Bun.password` genügt, ohne neue Dependency.** Default argon2id `m=65536,t=2,p=1` (64 MiB) liegt über dem OWASP-Minimum (`m=19456,t=2`). Die Defaults also übernehmen und immer die async-Variante nutzen (läuft im Worker Thread). Output ist ein PHC-String mit Salt, `verify` erkennt den Algorithmus selbst. Gemessen ≈ 50 ms pro Hash.
- **Fallen:** `hash('')` wirft, `verify` wirft bei ungültigem Hash-String (`UnsupportedAlgorithm`) statt `false`. Passwortregeln nach NIST/OWASP: mindestens 15 Zeichen, Maximum ≥ 64, keine Composition Rules, kein Truncate. Beim Passwortwechsel das aktuelle Passwort prüfen. Kein Pepper, denn sonst macht eine Secret-Rotation alle Passwörter ungültig.
- **Empfehlung Sessions: serverseitige Tabelle `sessions` (Variante b).** Cookie = 32 Zufallsbytes base64url, DB speichert nur SHA-256 als Primärschlüssel, `user_id` mit `on delete cascade`, `expires_at`. Ein zustandsloser Cookie mit `session_version` (Variante a) braucht pro Request ebenfalls einen User-Lookup. Er kann aber keine einzelne Session widerrufen, und Logout bliebe clientseitig. Das verletzt OWASP („invalidate the session at least on server side").
- Heute bleibt ein kopierter Cookie nach dem Logout bis zu 90 Tage gültig, weil `endSession` nur den Cookie löscht. Mit (b) löscht Logout die Zeile, Passwortwechsel löscht die anderen Sessions des Users, Deaktivieren löscht alle. Die Role kommt pro Request aus der DB.
- **Hono:** Die Cookie-Helper reichen (`setCookie`, optional `prefix: 'host'` nur bei `secure`, sonst wirft Hono auf `localhost`). `hono/jwt` ist zustandslos und hilft beim Widerruf nicht. `@hono/session` ist eine neue Dependency (`jose`) ohne SQLite-Storage, also nicht nehmen.
- **API-Tokens:** `dreck_` + 32 Zufallsbytes base64url (Präfix für Secret Scanning wie bei GitHub), gespeichert als SHA-256 unique (fast hash genügt laut OWASP/NIST für High-Entropy-Secrets). Argon2 wäre falsch: ≈ 50 ms pro Request und kein Lookup per Index möglich. Eigene Tabelle `api_tokens` mit `name`, `last_used_at`, `expires_at` nullable. Widerruf = löschen, Klartext nur einmal anzeigen.
- **Timing:** Lookup über den Hash braucht keinen Vergleich im App-Code. Beim Login einen Dummy-Hash verifizieren, wenn der User fehlt, und für unbekannten User, falsches Passwort und deaktivierten User dieselbe 401-Antwort liefern (OWASP gegen User Enumeration).
- **Throttle:** Der heutige globale Zähler (10 Fehler pro Minute) lässt einen Angreifer das ganze Team aussperren. OWASP und NIST verlangen einen Zähler pro Account. Vorschlag: `Map<username, number[]>`, unbekannte Usernames mitzählen, dazu ein höherer globaler Deckel als DoS-Bremse für argon2. Den Bearer-Fehlerzähler vom Login trennen oder streichen (256-Bit-Tokens lassen sich nicht erraten).
- Offen für die Spec (Decisions-Tabelle): Session-Ablauf 90 Tage wie heute oder 30 Tage (NIST AAL1), Mindestlänge des Passworts. Ob der Bearer mit dem Instance Secret bleibt, klärt Ticket 01.
- Kontext: Branch `research/password-sessions`, Datei `docs/wayfinder/research/passwort-hashing-und-sessions.md` (mit Quellen und Zitaten).
