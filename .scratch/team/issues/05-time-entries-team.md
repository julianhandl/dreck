# Time Entries im Team

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 04
Parent: [Team-Setup](../map.md)

## Question

Wie verhalten sich Time Entries mit mehreren Usern? Ein Timer pro User statt pro Instanz, darf jemand für andere buchen oder deren Time Entries korrigieren (Manager?), was passiert mit Time Entries deaktivierter User, und wie filtern Zeitseite und Report nach User?

## Vorgaben aus [Rechte je Role](04-permissions-matrix.md)

- Members buchen nur eigene Time Entries auf sichtbaren Projects und ändern nie deren Hourly Rate.
- Mitklären: Darf ein Manager eine Ausgabe für einen anderen User erfassen (z. B. das Flugticket eines Members), und wer ist dann Besitzer? Gleiche Regel wie fürs Buchen für andere.
- Report pro User aufgeschlüsselt (Filter, Spalte User) gehört hierher; der eigene Report der Members ist entschieden.

## Answer

- **Timer pro User:** `time_entries_single_running` (`packages/backend/src/features/time-entries/time-entries.table.ts`) wird ein Unique-Index pro `user_id`. Ein neuer Timer stoppt nur den eigenen laufenden. „Heute“ bleibt der Tag in der Zeitzone der Instanz (persönliche Zeitzone: Fog „Persönliche Einstellungen“).
- **Für andere buchen:** Admin und Manager legen Time Entries und Ausgaben für jeden aktiven User an, Feld „User“ im Dialog. Besitzer ist der gewählte User, kein Feld „erstellt von“, kein Audit-Log. Für andere nur mit Dauer: kein Timer starten, kein ▶. Das Project muss für den Ziel-User sichtbar sein, sonst `400` auf `projectId`; die Project-Auswahl zeigt nur dessen Projects.
- **Korrigieren:** Admin und Manager ändern und löschen Time Entries und Ausgaben aller User, solange sie gestoppt und nicht abgerechnet sind. Ein fremder laufender Time Entry ist bis zum Stopp unantastbar: `409 { code: 'running' }` (neuer Code nach dem Muster `requireNotInvoiced` in `time-entries.service.ts`), die UI blendet Bearbeiten, Löschen und ▶ aus und zeigt „läuft“. Systemstopps (Deaktivierung, Zugriffsverlust aus [Projektzugriff](03-project-access.md)) greifen trotzdem.
- **Besitzer unveränderlich:** Project und Task bleiben per Bearbeiten verschiebbar, der User nicht; `userId` gibt es nur beim Anlegen, nicht in `PATCH`. Falsch gebucht = löschen und neu anlegen. Gilt auch für Ausgaben.
- **Members:** erfassen, ändern, löschen eigene Time Entries und Ausgaben ohne Frist; einzige Sperre ist „Abgerechnet“.
- **Deactivated:** Beim Deaktivieren stoppt der laufende Timer zu diesem Zeitpunkt. Time Entries und Ausgaben bleiben, erscheinen im Report, sind abrechenbar und von Admin/Manager korrigierbar. Keine neuen Buchungen für ihn (nicht im Feld „User“, API `400` auf `userId`). In Filtern bleibt er auswählbar, mit „(deaktiviert)“.
- **Zeitseite:** zeigt immer genau einen User. Admin und Manager wählen „Zeit von: [User]“ (in der URL), Default der eigene; keine Ansicht „Alle“, keine Spalte „User“. Der Dialog übernimmt den angezeigten User: Feld „User“ vorbelegt, Project-Vorbelegung und Beschreibungsvorschläge aus dessen Time Entries, bei einem anderen User nur „Save entry“ mit Pflichtdauer.
- **Ausgabenliste:** Admin und Manager sehen standardmäßig alle Ausgaben, mit Spalte und Filter „User“.
- **Report:** Filter „User“ (Einzelauswahl, URL, `userId`) neben Customer und Project. Gliederung bleibt Customer → Project; darunter eine Zeile pro User, sobald im Zeitraum mehr als ein User auf dem Project gebucht hat. Keine Gliederung „User zuerst“. CSV bekommt immer, auch bei Solo, die Spalte „User“ (Name) als letzte Spalte.
- **Members im Report:** Mit „Project-Report sehen“ sehen sie Zeilen pro User mit Namen und dürfen nach User filtern; ohne den Schalter nur Eigenes, kein Filter „User“, keine fremden Namen.
- **API:** `GET /api/v1/time-entries`, `GET /api/v1/expenses` und der Report liefern ohne Parameter alles, was der Aufrufer sehen darf (Admin/Manager: alle User; Member: Eigenes bzw. mit Schalter den Project-Report); `userId` filtert. Die UI übergibt immer `userId`, wo sie einen User zeigt.
- **Team-UI erscheint**, sobald mehr als ein User existiert; deaktivierte zählen mit, gelöschte nicht (korrigiert die Map-Note „ab dem zweiten aktiven User“).
