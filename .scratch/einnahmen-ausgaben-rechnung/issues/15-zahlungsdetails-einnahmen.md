# Zahlungsdetails von Einnahmen: Teilzahlung, Skonto, Spesen, Rückzahlung

Label: wayfinder:grilling
Type: grilling
Status: open
Blocked by: 05, 08
Map: ../map.md

## Question

Was passiert, wenn der Zahlungseingang einer Rechnung nicht genau dem Rechnungsbetrag entspricht?

Vorschläge, die sich aus dem Bisherigen ergeben:
- Einnahme bleibt 1:1 zur Rechnung ([Datenmodell](05-datenmodell-einnahme-ausgabe.md)). „Als bezahlt markieren“ fragt Zahlungsdatum und optional einen abweichenden Betrag; die Steuer wird anteilig aus dem Rechnungssatz gerechnet (Istbesteuerung: es zählt, was zufließt).
- Bankspesen sind eine eigene Ausgabe (Kategorie Bankspesen, [Steuerarten](12-steuerarten-ausland-kleinunternehmer.md)), nicht ein Abzug an der Einnahme.
- Skonto/Kürzung: Einnahme mit geringerem Betrag reicht, keine Rechnungskorrektur in Dreck.
- Rückzahlung: Ausgabe mit Kategorie „Erlöse“-Minderung oder negative Einnahme?

Offen:
- Teilzahlungen (Raten): echte 1:n-Beziehung Rechnung → Einnahmen oder Out of scope mit Workaround (Rechnung erst bei voller Zahlung bezahlt markieren)? Wirkung auf Status „Bezahlt“ und auf das Datenmodell.
- Rückzahlung/Gutschrift an den Customer: wie im Modell, ohne Stornorechnung.
- Fremdwährung: in Scope?
