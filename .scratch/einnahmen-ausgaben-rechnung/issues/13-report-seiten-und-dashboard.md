# Report-Seiten und Dashboard der Einnahmen-Ausgaben-Rechnung

Label: wayfinder:prototype
Type: prototype
Status: resolved
Assignee: Julian Handl
Blocked by: 06, 10, 12
Map: ../map.md

## Question

Wie sehen die Seiten für E1a, U30 und U1 und das Dashboard der Einnahmen-Ausgaben-Rechnung aus?

- Aus [Interface des TaxService](06-taxservice-interface.md): `evaluate` liefert generische Sections/Lines mit `sourceIds` und Periodentyp. Offen sind Darstellung, Navigation, Zeitraumwahl (Monat/Quartal/Jahr je Report) und Drill-down von einer Kennzahl zu ihren Einnahmen/Ausgaben.
- CSV für den Steuerberater: ausgelagert in [CSV-Export für den Steuerberater](18-csv-export-steuerberater.md) (2026-12-28); der Prototyp zeigt nur den Ort des Export-Buttons.
- Dashboard (aus [Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer](12-steuerarten-ausland-kleinunternehmer.md)): aktuelle Steuerschuld des Jahres, beim Kleinunternehmer je Quartal mit Fälligkeit, sonst bis zur nächsten UVA. Was noch: Gewinn bisher, Stand Kleinunternehmergrenze, offene Meldungen aus der Checkliste ([Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md)), `evaluate`-Issues?
- Wie verhält sich alles im generischen Service `none` (keine Reports)?

## Assets

- Prototyp auf Branch `prototype/report-seiten` (nie gemergt), Commit `4ab6115`, auf `origin` gepusht (Variante D = Zeitleiste aus B + Kennzahl-Liste aus C; `8da5b66` = Varianten A/B/C), Worktree `/Users/at059394/pvt/dreck-proto-reports`, Ordner `packages/frontend/src/features/reports/prototype/`. Start: `bun run dev:seed`, dann `/reports?variant=A|B|C&scenario=at|at-ku|none&year=2026|2025`. A: Kacheln + Tabs, Drill-down im Drawer. B: Jahres-Zeitleiste mit Meldungen als Meilensteinen, U30 inline. C: Formular-Spiegel mit Baum links, KZ zum Abtippen, Drill-down in der Zeile.

## Answer

Entschieden am 2026-12-28 anhand des Prototyps (Branch und Commit siehe Assets). **Variante D** gewinnt: Zeitleiste aus B, Kennzahl-Liste aus C. Kein ADR, keine neuen Glossar-Begriffe.

**Aufbau: eine Seite je Wirtschaftsjahr**
- Kopf „Wirtschaftsjahr 2026“ mit ← → für das Jahr. Dashboard und Reports sind dieselbe Seite, keine eigene Dashboard-Seite.
- Links die Werte: Steuerschuld bzw. Zahllast des **ältesten offenen Zeitraums** mit Fälligkeit und dem Zusatz „+ n weitere offen“ (keine Summe), Gewinn bisher (Einnahmen − Ausgaben laut E1a), Stand Kleinunternehmergrenze bzw. „regelbesteuert“.
- Mitte die **Jahres-Zeitleiste** als Navigation: Zeiträume der Voranmeldung (Monate oder Quartale, aus den Meldungen im `catalog`) mit Steuerschuld/Zahllast als Balken und der Meldung als Meilenstein mit Status. Rechts „Jahresende“ mit U1 und E1a. Klick wählt den Report; der gewählte Zeitraum ist hervorgehoben.
- Darunter die `evaluate`-Issues (Text, `resolution`, „Übernehmen“ bei `fix`).
- Darunter der gewählte Report als **Kennzahl-Liste**: Kopf mit Name, Status, Fälligkeit, „CSV exportieren“ ([CSV-Export für den Steuerberater](18-csv-export-steuerberater.md)) und „Als abgegeben markieren“ (setzt `filedAt`, siehe [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md)). Sections als Zwischenüberschrift; je Line große KZ, Label, „n Buchungen · Steuer …“, Betrag zum Abtippen ohne Währungszeichen, Kopieren-Button. Drill-down klappt **in der Zeile** auf und zeigt die Rohzeilen aus `sourceIds` (Belegnummer, Datum, Beschreibung, Betrag) mit Link zum Formular; schließt beim Zeitraumwechsel.
- Mobil: Zeitleiste wird eine **senkrechte Liste der Zeiträume** (ohne Balken), U1/E1a am Ende ohne Wischen erreichbar.

**Status einer Meldung** (vom `TaxService`, das UI rendert nur): abgegeben (`filedAt`) → läuft (Zeitraum nicht vorbei) → überfällig (Fälligkeit überschritten) → offen. Fälligkeiten liefert der Service mit der Meldung.

**Kleinunternehmer**: Zeitleiste zeigt die Quartale mit Steuerschuld (Reverse Charge/`igE`) und Fälligkeit, Status „bezahlt“ statt „abgegeben“, ohne „Als abgegeben markieren“ (keine U30-Meldung, siehe [Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer](12-steuerarten-ausland-kleinunternehmer.md)); U1 und E1a am Jahresende. Warnung zur Kleinunternehmergrenze ab **80 %** von 55.000 €, als `evaluate`-Issue; die Schwelle gehört dem Service.

**`none`**: keine Zeitleiste, nur „Keine Steuerauswertung“ mit Hinweis aufs Land im Wirtschaftsjahr. Ob die Seite dann in der Navigation bleibt → [Onboarding, Wirtschaftsjahr-Einstellungen und Navigation der E/A-Rechnung](17-onboarding-und-settings-ui.md).

**Zu prüfen bei der Umsetzung (Annahmen des Prototyps, keine Entscheidungen)**
- Fälligkeit U1 und E1a am 30.06. des Folgejahres und Verschiebung der U30-Fälligkeit auf den nächsten Werktag: offen in [Österreich: Fristen von U30, U1 und E1a](19-at-fristen-meldungen.md).
- Formel KZ 095 und Darstellung Bemessungsgrundlage vs. Steuer je KZ: aus der Recherche abgeleitet, mit dem Steuerberater-Szenario aus [Interface des TaxService](06-taxservice-interface.md) prüfen.
- Issues reagieren im Prototyp nicht auf „Als abgegeben markieren“ (statische Fake-Daten); echt kommen sie nach jedem Schreibvorgang neu aus `evaluate`.
- Mobile Umbrüche der KZ-Zeilen (Kopieren-Button) uneinheitlich.

Geprüft mit Playwright bei 1280 und 390 px für `at`, `at-ku`, `none`. Nicht geprüft: Dark Mode, Tastatur, Screenreader.
