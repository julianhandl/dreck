# Prototyp: Formular für Ausgaben und Einnahmen

Label: wayfinder:prototype
Type: prototype
Status: resolved
Assignee: Julian Handl
Blocked by: 05, 06
Map: ../map.md

## Question

Wie verhält sich das Erfassungsformular, wenn brutto, netto, Steuer und Betrieblicher Anteil wechselseitig live rechnen, und wie fügen sich Kategorie, Steuerart, Project (optional), Anlagegut-Schalter und Beleg-Upload ein, ohne das Formular zu überladen?

- Welches Feld „gewinnt“, wenn der User nacheinander netto und brutto ändert? Rundung auf Cent?
- Was sieht ein Kleinunternehmer (Steuerfelder ausgeblendet oder sichtbar)?
- Wie wird ein Beleg für mehrere Ausgaben erfasst (Bon mit zwei Sätzen)?
- Aus [Datenmodell](05-datenmodell-einnahme-ausgabe.md): Leistungsdatum erscheint nur, wenn Steuerart/Kategorie es brauchen; Abzugsfähigkeit vorbefüllt aus Kategorie, überschreibbar; Steuerbetrag centgenau korrigierbar; Anlagegut-Felder (Bezeichnung, Inbetriebnahme, Nutzungsdauer, Methode) beim Schalter.
- Aus [Interface des TaxService](06-taxservice-interface.md): Formular ist backend-getrieben. Feldzustände, Optionen (mit `hint`), Vorschläge und Issues (mit `resolution`, optional `fix`) kommen aus `assess` bei strukturellen Änderungen; Betragstippen rechnet lokal mit `@dreck/shared/tax-amounts`. Wie zeigt das Formular Issues, `fix`-Buttons und den Zustand „wird neu geprüft“? Wie sieht es im generischen Service (`none`) aus, nur Betrag?

## Assets

- Prototyp auf Branch `prototype/ausgaben-formular` (nie gemergt), Commit `d390361` (gewählte Variante B; `032c377` = erste Fassung aller drei Varianten), auf `origin` gepusht, Ordner `packages/frontend/src/features/expenses/prototype/`. Start: `bun run dev:seed`, dann `/expenses?variant=A|B|C&scenario=none|at|at-ku&kind=expense|income`. Rechenregel: Schalter Brutto/Netto, Steuer berechnet bis manuell überschrieben.

## Answer

Entschieden am 2026-12-26 anhand des Prototyps (Branch und Commit siehe Assets). **Variante B** gewinnt: Beleg zuerst.

**Aufbau**
- Zwei Spalten: links der Beleg (Vorschau, Upload, Belegnummer, Zahlungsdatum, Summe je Position und Belegsumme), rechts je Position ein Block. Mobil untereinander.
- Mehrere Positionen: „Weitere Position aus diesem Beleg“ (z. B. Bon mit 10 % und 20 %). Jede Position wird eine eigene Ausgabe am selben Beleg. Das Zahlungsdatum gilt im Formular für alle Positionen, die Beschreibung hat jede Position selbst, vorbefüllt aus der ersten. Das Datenmodell erlaubt weiterhin abweichende Zahlungsdaten.
- Einnahmen: gleiches Formular ohne Betrieblichen Anteil, Abzugsfähigkeit, Project, Billable und Anlagegut.

**Rechenregel**
- Schalter Brutto/Netto bestimmt das editierbare Feld, das andere wird aus dem Satz berechnet. Der Steuerbetrag ist berechnet, bis der User ihn überschreibt; dann bleibt er fix, mit „zurücksetzen“.

**Nichts springt**
- Dauerhafte Felder einer Position ändern nie Lage oder Größe, egal welche Kategorie, Steuerart oder Meldung. Kommende und gehende Zeilen („zurücksetzen“) haben reservierten Platz.
- Hinweis zur gewählten Option: Info-Button neben dem Label mit Popover (Klick/Tippen, Tastatur, Hover), kein reiner Tooltip und keine Zeile unter dem Feld.
- Bedingte Felder (Leistungsdatum, Anlagegut) stehen nach den dauerhaften, die Issues ganz am Ende der Position.

**Issues und Prüfung**
- Feld markiert (Fehler: roter Rand und Kreis, Warnung: Dreieck), verknüpft per `aria-describedby`. Text, `resolution` und „Übernehmen“ (`fix`) in der Liste am Ende, mit Feldname.
- Leere Pflichtfelder erst beim Speichern, Regelverstöße live. Speichern mit Fehlern blockiert und fokussiert das erste fehlerhafte Feld.
- Laufende Prüfung: dezentes „wird geprüft …“ neben den Buttons, das Formular bleibt bedienbar.

**Steuerart hängt an der Kategorie**
- `assess` liefert nur Steuerarten, die bei der Kategorie möglich und sinnvoll sind, die passendste als Vorschlag. Das Frontend filtert nicht.
- Ist die gewählte Steuerart nach einem Kategoriewechsel nicht mehr erlaubt, ersetzt sie der Vorschlag, auch wenn der User sie selbst gewählt hat. Bewusste Ausnahme zu „Vorschläge überschreiben nie“ aus [Interface des TaxService](06-taxservice-interface.md). Eine weiterhin erlaubte Wahl bleibt.
- Die Meldung über die Umstellung gehört in reservierten Platz bei der Steuerart (im Prototyp noch unten beim Speichern-Button).
- „Ohne Vorsteuer“ bleibt bei Ausgaben fast überall wählbar (Lieferant Kleinunternehmer, ausländische USt).
- Die Zuordnung im Prototyp ist nur ein Vorschlag, siehe [Steuerarten je Kategorie, GWG-Grenze, Vorsteuer bei Bewirtung](11-at-steuerarten-je-kategorie.md).

**Kleinunternehmer und `none`**
- Kleinunternehmer: ein Feld „Betrag“ (brutto), keine Steuerart, keine Steuer. **Überholt durch Recherche:** Kleinunternehmer schulden Reverse Charge bei Auslandsleistungen, siehe [Steuerarten für Wareneinkauf aus dem Ausland, Reverse Charge für Kleinunternehmer](12-steuerarten-ausland-kleinunternehmer.md). Absetzbar = brutto × Betrieblicher Anteil × Abzugsfähigkeit (Bruttosystem, siehe [Einkommensteuer](01-at-einkommensteuer-ear.md)).
- `none`: Betrag, Zahlungsdatum, Beschreibung, Project, Billable, Beleg; keine Steuerfelder.

**Anlagegut**
- Kategorie Anlagegut schaltet den Schalter automatisch ein. Degressiv ist mit 30 % (Höchstsatz) vorbefüllt.
- Nutzungsdauer wird nicht geraten: leeres Pflichtfeld, Richtwerte im Popover (Computer 3–5, Möbel 10, Pkw mindestens 8 Jahre), als nicht amtlich gekennzeichnet außer Pkw.
- Statt „Absetzbar“ mit dem vollen Betrag steht dort die AfA dieses Jahres.
- „Billable ohne Project“ ist ein Fehler mit `fix` (Billable abwählen).

**Im Prototyp falsch, bei der Umsetzung korrigieren**
- GWG-Grenze wird einmal brutto, einmal netto geprüft. Annahme aus der Recherche: netto bei Vorsteuerabzug, sonst brutto (Ticket 11).
- Bewirtung: 50 % nur mit Werbezweck, sonst 0 %. Die Warnung fragt nach dem Werbezweck und schlägt nicht bei Werten unter 50 % an.
- Degressive AfA: Ausschluss für gebrauchte Güter und Pkw (außer 0 g CO2) fehlt.
- Nutzungsdauer per Stichwort, Anzeige „Absetzbar“ beim Anlagegut und Ort der Umstellungs-Meldung: siehe oben.

Alle übrigen Regeln in `fake-assess.ts` sind Attrappen, keine Entscheidungen.

Geprüft mit Playwright bei 1280 und 390 px Breite. Nicht geprüft: Screenreader und echtes Touch-Gerät.
