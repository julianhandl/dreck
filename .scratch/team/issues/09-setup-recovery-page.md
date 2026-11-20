# Setup- und Recovery-Seite

Label: wayfinder:prototype
Type: prototype
Status: resolved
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

## Answer

Variante D („B + C kombiniert“) abgenommen. Prototyp auf Branch `prototype/setup-recovery-page` (Commit `c7a8ec4`, Wegwerf, kein PR), Dateien `packages/frontend/src/features/login/prototype/VariantD.tsx`, `StartMethodPicker.tsx`, `BrowserMock.tsx`, `useBrowserMock.ts`, Texte `de`/`en` in `setup-recovery.messages.ts`.

- **Setup-Seite, eine Spalte:** alles in einer Dialog-Karte wie in C (Wortmarke, Titel „Willkommen bei Dreck“, Intro), maximal `max-w-3xl`. Drei nummerierte Schritte wie in B, darunter „Kein Link im Log, oder er funktioniert nicht?“ mit „Neuen Link in den Log schreiben“.
  1. **„Wie startest du Dreck?“ (Q1, Q2):** Radio-Karten untereinander statt Accordion, Docker Desktop zuerst und vorausgewählt, dann Terminal (`docker run`), Docker Compose, Kubernetes. Jede Karte zeigt als Unterzeile, wie man Dreck laut README gestartet hat: Terminal den vollen `docker run …`, Compose `docker compose up -d`, Docker Desktop und Kubernetes das Image `ghcr.io/julianhandl/dreck`. Kein Kopier-Knopf am Startbefehl (er startet sonst einen zweiten Container).
  2. **„So öffnest du den Log“ (Q3):** nur die Anleitung der gewählten Karte mit Kopier-Knöpfen (`docker logs dreck` + `docker ps`, `docker compose logs app`, `kubectl logs deployment/dreck`, Docker Desktop als Klickpfad), dann „Such nach SETUP LINK …“, dann das Beispiel „So sieht es im Log aus“ (statisch, kein funktionierender Link), dann „Nur der neueste Link funktioniert. Er steht ganz unten.“
  3. **„Link im Browser öffnen“:** kein Einfügefeld. Text: „Markier den Link im Log und kopier ihn. Klick oben in die Adresszeile deines Browsers, füg den Link ein und drück Enter.“ Darunter ein Mock-Browser als Schleife (Adresszeile anklicken → `Strg+V` → Enter → Formular), mit Schrittliste und Knopf „Animation anhalten“ (WCAG 2.2.2); bei `prefers-reduced-motion` startet er angehalten.
- **„Antwort nach Anfrage“ (Recovery):** gleiche Karte mit Statustext („Ist das ein Admin-Konto, steht der Link jetzt im Log des Containers. Sonst wende dich an einen Admin.“) und denselben drei Schritten, Beispiel und Mock mit RESET LINK bzw. `/reset/…`.
- **Formulare** (Setup, Reset, „Passwort vergessen?“, Fertig, Link ungültig): zentrierte Dialog-Karte aus C.
- **Kein Name im Setup (Q4):** Der Name wird aus der E-Mail vorgeschlagen und gespeichert (`julia.beispiel@…` → „Julia Beispiel“), änderbar später in den persönlichen Einstellungen.
- **Passwort (Q5):** ein Feld mit Checkbox „Passwort anzeigen“, keine Wiederholung (abweichend vom Prototyp D). Fester Hinweis „mindestens 15 Zeichen“, Prüfung erst beim Absenden, keine Regeln zur Zusammensetzung.
- **Log-Zeilen nur Englisch (Q6)** mit den sprachneutralen Markern SETUP LINK und RESET LINK; die Seite verweist auf sie.
- **Öffentliche Adresse (Q7):** neue optionale Variable `DRECK_PUBLIC_URL` (ohne Pfad-Suffix). Ohne sie bauen Links auf `http://localhost:<DRECK_PORT>` auf, passend zum README-Befehl. Unter „Kein Link im Log, oder er funktioniert nicht?“ ein Satz: hinter Proxy, anderem Port oder LAN-IP `DRECK_PUBLIC_URL` setzen.
- **Setup-Link (Q8):** läuft nicht ab; nur der neueste gilt. Jeder Start und jeder Knopfdruck schreibt einen neuen und macht den alten ungültig. Er gilt nur, solange der Platzhalter-Admin kein Passwort hat.
- **Keine E-Mail im Log (Q9):** Die RESET-LINK-Zeile nennt nur Link, Gültigkeit (1 h, einmal). Das Beispiel im Prototyp mit E-Mail ist überholt.
- **Routen (Q10):** `/setup/<token>`, `/invite/<token>`, `/reset/<token>`; der Server speichert den Zweck am Token, ein Token unter falscher Route ist ungültig („Dieser Link funktioniert nicht mehr“).
- **GLOSSARY (Q11):** Setup-Link, Einladungslink, Reset-Link neu.
- **429 (Q12):** kein Sekunden-Countdown. Einmal „Zu viele Anfragen. Versuch es in <Retry-After> Sekunden noch einmal.“, danach wird der Knopf wieder aktiv.
- **Kopieren (Q13):** Scheitert die Clipboard-API (HTTP außerhalb von localhost), steht „Kopieren geht hier nicht. Markier den Befehl und kopier ihn von Hand.“; der Befehl hat `select-all`.
- **Offen für die Docs (Fog der Map):** Die README nennt keinen Startweg für Docker Desktop und Kubernetes; die Karten zeigen dort nur das Image.
