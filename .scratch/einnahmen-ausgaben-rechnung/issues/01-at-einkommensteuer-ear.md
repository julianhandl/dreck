# Österreich: Mindestanforderungen der Einnahmen-Ausgaben-Rechnung (Einkommensteuer)

Label: wayfinder:research
Type: research
Status: resolved
Blocked by: –
Map: ../map.md

## Question

Was muss Dreck mindestens erfassen und berechnen, damit ein österreichischer Solo-Selbstständiger (Einzelunternehmer, EAR nach § 4 Abs. 3 EStG) die Beilage **E1a** zur Einkommensteuererklärung vollständig ausfüllen kann? Stand Steuerjahr 2026, Primärquellen (BMF, USP, RIS, aktuelle E1a-Ausfüllhilfe).

Konkret:
- Voraussetzungen der EAR (wer darf, Buchführungsgrenzen) und Zufluss-/Abflussprinzip inkl. Ausnahmen (regelmäßig wiederkehrende Zahlungen, 15-Tage-Regel, Vorauszahlungen).
- Kennzahlen der E1a für Betriebseinnahmen und -ausgaben: Liste mit Nummer, Bezeichnung und was hineingehört → Grundlage der AT-Kategorien.
- Umsatzsteuer in der EAR: Brutto- vs. Nettomethode, Behandlung bei Kleinunternehmern (Vorsteuer als Aufwand).
- Anlagegüter: GWG-Grenze, Nutzungsdauern, Halbjahres-AfA, Anlagenverzeichnis (Pflichtinhalt), degressive AfA, Ausscheiden.
- Gemischt genutzte Ausgaben: Betrieblicher Anteil, Sonderregeln (PKW, Handy, Arbeitszimmer, Bewirtung 50 %, Repräsentation), Vorsteuerausschluss.
- SVS-Beiträge und andere Ausgaben, die in eigenen Kennzahlen landen; Gewinnfreibetrag (Grundfreibetrag nur als Kennzahl, nicht als ESt-Berechnung).
- Aufzeichnungs- und Belegpflichten (Inhalt, Aufbewahrung 7 Jahre, Nummerierung).

Ergebnis: Markdown mit Quellen-Links, gegliedert so, dass daraus Kategorienliste und Datenfelder ableitbar sind.

## Answer

Recherche auf Branch `research/at-einkommensteuer-ear` (nie gemergt), Datei `research/at-einkommensteuer-ear.md`; Abschnitt „Konsequenzen für Dreck“ enthält AT-Kategorienliste → E1a-Kennzahl und Datenfelder.

Kern:
- EAR: freie Berufe nie buchführungspflichtig; Gewerbe bis 700.000 € Umsatz (2 Jahre) bzw. 1 Mio. €.
- Zahlungsdatum maßgeblich (§ 19 EStG); 15-Tage-Regel für regelmäßig wiederkehrende Zahlungen; Vorauszahlungen über mehr als laufendes + Folgejahr verteilen. Bestätigt: Einnahme einer Rechnung erst bei Zahlung.
- E1a-Kennzahlen: Einnahmen 9040, 9050, 9060, 9090, 9093; Ausgaben 9100–9233; 9040/9050 Pflicht; Brutto-/Nettosystem und ÖNACE-Kennzahl anzugeben. Kleinunternehmer: Bruttosystem.
- Bruttosystem: bezahlte USt-Zahllast = Ausgabe (9230), Gutschrift = Einnahme (9090).
- Anlagegüter: GWG ≤ 1.000 €, Halbjahres-AfA, Pkw ≥ 8 Jahre, Luxustangente 40.000 €, degressive AfA ≤ 30 % (KZ 9134), Anlageverzeichnis 6 Pflichtfelder; Investitionsfreibetrag (1.11.2025–31.12.2026).
- Neben „Betrieblicher Anteil“ braucht es eine „Abzugsfähigkeit“ (z. B. Bewirtung 50 %); Kfz-Vorsteuer ausgeschlossen außer E-Pkw.
- SVS → KZ 9225 im Zahlungsjahr; Grundfreibetrag 15 % bis 33.000 € (KZ 9221).
- Arbeitsplatzpauschale entfällt ab 2027 (BGBl. I 62/2026).
- Belegnummern-Format frei; Schema `26-03-5-1` zulässig. Aufbewahrung 7 Jahre.

Unsicher: E1a 2026 noch nicht veröffentlicht (Kennzahlen aus 2025); keine amtliche Nutzungsdauer für Laptop/Handy; mehrere EStR-Stellen evtl. veraltet; offene Punkte im Dokument markiert.
