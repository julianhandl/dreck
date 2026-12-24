# Österreich: Umsatzsteuer für Solo-Selbstständige (Kleinunternehmer, UVA, Jahreserklärung)

Label: wayfinder:research
Type: research
Status: resolved
Blocked by: –
Map: ../map.md

## Question

Welche Regeln, Werte und Kennzahlen braucht Dreck, um für einen österreichischen Solo-Selbstständigen die **Umsatzsteuervoranmeldung (U30)** und die **Umsatzsteuerjahreserklärung (U1)** vorzubereiten, und was gilt für Kleinunternehmer? Stand 2026, Primärquellen (BMF, USP, RIS, Formular-Ausfüllhilfen).

Konkret:
- Kleinunternehmerregelung: aktuelle Umsatzgrenze (brutto/netto), Toleranzregel, was zur Grenze zählt, Wirkung bei Überschreiten (ab wann regelbesteuert), Option zur Regelbesteuerung (Bindung), Pflichthinweis auf Rechnungen, EU-Kleinunternehmerregelung ab 2025 nur am Rande.
- Steuersätze (20/13/10 % u. a.) und welche für Dienstleister typisch sind.
- Ist- vs. Sollbesteuerung: wer muss was, Wirkung auf den Zeitpunkt der USt (relevant, weil Einnahmen nach Zahlungsdatum erfasst werden).
- Voranmeldungszeitraum: monatlich/vierteljährlich/keine UVA, Grenzen, Fristen.
- U30- und U1-Kennzahlen, die für Solo-Selbstständige relevant sind (Lieferungen/Leistungen, steuerfreie, nicht steuerbare Auslandsleistungen, innergemeinschaftliche Erwerbe, Reverse Charge § 19, Vorsteuer, Vorsteuer aus Reverse Charge).
- Grenzüberschreitend: Einkauf von EU-/Drittland-Anbietern (Google, AWS, Adobe), Verkauf an EU-B2B und Drittland, Zusammenfassende Meldung (nur benennen), Pflichtangaben auf der Rechnung (UID des Kunden, Hinweis „Reverse Charge“).
- Rechnungsmerkmale nach § 11 UStG inkl. Kleinbetragsrechnung.
- Vorsteuerausschlüsse (PKW u. a.) und Kürzung bei gemischter Nutzung.

Ergebnis: Markdown mit Quellen-Links, gegliedert nach Steuerarten (so dass eine Liste von Steuerarten pro Einnahme/Ausgabe ableitbar ist) und Formularkennzahlen.

## Answer

Recherche auf Branch `research/at-umsatzsteuer` (nie gemergt), Datei `research/at-umsatzsteuer.md`; Abschnitt 10 „Konsequenzen für Dreck“ enthält Steuerarten → U30/U1-Kennzahlen und Feldliste für Settings, Customer, Rechnung, Ausgabe.

Kern:
- Kleinunternehmer: 55.000 € (Vorjahr und laufendes Jahr), vereinbartes Entgelt nach **Leistungsdatum**, nicht Zahlung. Toleranz bis 60.500 € → Befreiung bis Jahresende; darüber Wegfall sofort ab dem überschreitenden Umsatz. Option zur Regelbesteuerung nur ab Jahresbeginn, 5 Jahre Bindung.
- Istbesteuerung für nicht buchführungspflichtige Solo-Selbstständige: USt und Vorsteuer (Inland) nach Zahlung. Ausnahme Reverse Charge: Leistungsmonat zählt.
- Sätze 20 / 13 / 10 %, seit 1.7.2026 zusätzlich 4,9 % (Nahrungsmittel).
- UVA: Vorjahresumsatz ≤ 55.000 € keine Abgabe bei rechtzeitiger Zahlung (interne Voranmeldung aufbewahren); ≤ 100.000 € vierteljährlich; darüber monatlich. Fällig am 15. des zweitfolgenden Monats.
- Kennzahlen U30: Umsätze 000/001/021/022/029/006/124; Reverse Charge Ausland 057/066; ig. Erwerb 070–077/065; Vorsteuer 060 u. a. Nicht steuerbare Auslandsleistungen (EU-B2B, Drittland) nicht in 000 — nur Zusammenfassende Meldung.
- Rechnung: § 11 Abs. 1 vs. vereinfacht (≤ 400 €, Kleinunternehmer), nicht bei EU-Reverse-Charge; Kunden-UID ab 10.000 €.
- Kein Vorsteuerabzug auf PKW/Kombi/Kraftrad außer E-Pkw u. a.

Unsicher: U1 2026 nicht abrufbar; Zeitbezug der UVA-Schwellen beim Istversteuerer; Kleinunternehmer als Reverse-Charge-Empfänger; Wortlaut des Kleinunternehmer-Hinweises nur Praxis; OSS/ZM nur benannt. Details in Abschnitt 9 der Datei.
