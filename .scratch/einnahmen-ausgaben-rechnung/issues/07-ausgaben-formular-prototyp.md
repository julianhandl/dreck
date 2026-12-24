# Prototyp: Formular für Ausgaben und Einnahmen

Label: wayfinder:prototype
Type: prototype
Status: open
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

- Prototyp auf Branch `prototype/ausgaben-formular` (nie gemergt), Commit `032c377`, Ordner `packages/frontend/src/features/expenses/prototype/`. Start: `bun run dev:seed`, dann `/expenses?variant=A|B|C&scenario=none|at|at-ku&kind=expense|income`. Rechenregel: Schalter Brutto/Netto, Steuer berechnet bis manuell überschrieben.
