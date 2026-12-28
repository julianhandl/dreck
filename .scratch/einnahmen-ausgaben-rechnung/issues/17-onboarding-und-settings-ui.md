# Onboarding, Wirtschaftsjahr-Einstellungen und Navigation der E/A-Rechnung

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 04, 06, 10, 13
Map: ../map.md

## Question

Wo setzt der User Land, Wirtschaftsjahr-Einstellungen und Steuerhinweise, und wo erscheinen Hinweise, Issues und Papierkorb?

Bereits gesetzt (aus [Steuereinstellungen](04-steuereinstellungen.md), [Interface des TaxService](06-taxservice-interface.md), [Aufbewahrung, Löschen und Änderungsprotokoll](10-aufbewahrung-loeschen-protokoll.md)): Land `none | AT` des ersten Wirtschaftsjahres im Onboarding (Default `none`), danach je Jahr änderbar (Sperre weg von AT, Warnung bei Abweichung vom Vorjahr); Wirtschaftsjahr-Felder über generischen Renderer; Meldungen als Checkliste mit Datum und Abschnitt „Verlauf“ in den Wirtschaftsjahr-Einstellungen.

Vorschläge, die sich aus dem Bisherigen ergeben:
- Wirtschaftsjahr-Einstellungen als eigener Bereich in Settings, je Jahr; Steuerhinweise je Steuerart dort (vom Service vorbefüllt, überschreibbar).
- Banner „neues Wirtschaftsjahr prüfen“, Warnungen zur Kleinunternehmergrenze und `evaluate`-Issues nach dem Schreiben gesammelt auf der Report-Seite (Issues über dem Report) aus [Report-Seiten und Dashboard der Einnahmen-Ausgaben-Rechnung](13-report-seiten-und-dashboard.md); nach dem Speichern zusätzlich ein Toast mit Link.
- Papierkorb als Unterpunkt von „Ausgaben“ (neben dem Anlagenverzeichnis).
- Steuerart-Auswahl im Rechnungsformular: dasselbe Muster wie im Ausgabenformular aus [Prototyp: Formular für Ausgaben und Einnahmen](07-ausgaben-formular-prototyp.md) (Optionen und Vorschlag aus `assess`, Vorschlag nach Customer-Land/UID).

Offen:
- Navigation: eigener Hauptpunkt „E/A-Rechnung“ (Dashboard, Reports, Anlagenverzeichnis, Papierkorb) oder unter „Ausgaben“ und „Reports“ verteilt?
- Im Service `none`: Navigation ausblenden oder leere Zustände? Die Report-Seite zeigt bei `none` „Keine Steuerauswertung“ ([Report-Seiten und Dashboard der Einnahmen-Ausgaben-Rechnung](13-report-seiten-und-dashboard.md)); offen, ob sie dann in der Navigation bleibt.
- Dashboard und Reports sind eine Seite je Wirtschaftsjahr (Zeitleiste + Kennzahl-Liste, aus Ticket 13); „Als abgegeben markieren“ sitzt dort. Doppelt sich das mit der Checkliste in den Wirtschaftsjahr-Einstellungen?
