# Setup- und Recovery-Seite

Label: wayfinder:prototype
Type: prototype
Status: open
Assignee: Julian Handl
Parent: [Team-Setup](../map.md)

## Question

Wie sehen Setup-Seite, „Passwort vergessen?" und das Formular hinter dem Setup-Link aus, damit ein Solo-User ohne Technikkenntnisse (Docker in WSL, Docker Desktop) ohne Hilfe durchkommt? Zu zeigen: Ton und Texte (`de`/`en`), Accordion „So öffnest du den Log" (`docker logs dreck`, `docker compose logs app`, Docker Desktop, `kubectl logs`) mit Kopier-Buttons, Button „Neuen Link in den Log schreiben", Antwort nach der Recovery-Anfrage. Wie wenige Felder reichen im Setup (Name optional mit Vorschlag aus der E-Mail? Passwort-Wiederholung nötig?). Mechanik siehe [Login, Setup und Migration](01-login-setup-migration.md). Prototyp zum Reagieren, nicht zum Ausliefern.

## Prototyp

- Branch `prototype/setup-recovery-page` (Wegwerf, kein PR), Start `bun run prototype`, dann `http://localhost:5173/prototype/setup-recovery?variant=A|B|C&screen=setup|setup-form|setup-expired|done|login|forgot|forgot-sent|reset|reset-expired&lang=de|en[&mock=429]`. Der Button „Log (n)“ zeigt einen simulierten Container-Log.
- A: Accordion-Seite, Name optional mit Vorschlag, „Passwort anzeigen“; B: Assistent mit Kachel-Auswahl der Umgebung und Einfügefeld für den Link, kein Namensfeld, Passwort zweimal; C: Log-Beispiel neben der Anleitung, Name Pflicht, Auge-Icon.
- Offene Fragen zum Reagieren:
  1. Accordion (A/C) oder Kachel-Auswahl mit nur einer Anleitung (B)? Falls Accordion: zu oder Docker Desktop offen?
  2. Reihenfolge der Anleitung: Docker Desktop zuerst oder `docker run`?
  3. Log-Beispiel neben der Anleitung (C) oder nur der Text „Such nach SETUP LINK“?
  4. Name: optional mit Vorschlag aus der E-Mail (A), gar nicht fragen (B) oder Pflicht (C)?
  5. Passwort: Wiederholung, Checkbox „anzeigen“ oder Auge-Icon? Live-Zähler bis 15 Zeichen oder Fehler erst beim Absenden?
  6. Log-Zeilen englisch mit sprachneutralen Markern SETUP LINK / RESET LINK, oder zweisprachig?
  7. **Öffentliche Adresse:** Dreck kennt sie nicht; hinter Proxy, auf anderem Port oder per LAN-IP stimmt `http://localhost:3000/setup/…` nicht. Optionen: Einfügefeld auf der Seite (B), `DRECK_PUBLIC_URL`, nur den Pfad loggen.
  8. Läuft der Setup-Link zeitlich ab, oder gilt nur „der neueste funktioniert“? Macht ein Neustart den alten ungültig?
  9. Darf die E-Mail in der RESET-LINK-Zeile stehen? Sie landet dann auch in Log-Aggregatoren.
  10. Route des Reset-Links: `/reset/<token>` oder dieselbe wie die Einladung?
  11. Gehören Setup-Link und Reset-Link ins GLOSSARY?
  12. 429: sekündlicher Countdown (stört Screenreader) oder nur „später noch einmal“?
  13. Kopieren-Button scheitert über HTTP außerhalb von localhost; reicht der Hinweis „von Hand markieren und kopieren“?
