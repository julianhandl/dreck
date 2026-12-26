# Steuereinstellungen: global vs. pro Wirtschaftsjahr, Steuerart auf der Rechnung

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 02
Map: ../map.md

## Question

Welche Steuereinstellungen liegen wo, und wie kommt die Steuerart auf eine Rechnung?

Spannung aus der Charting-Session: Kleinunternehmer-Status soll **pro Wirtschaftsjahr** gelten (vergangene Jahre bleiben richtig), der Rechnungs-Modus wurde aber als **globale Setting** beschrieben. Zu klären:
- Gilt für eine Rechnung der Status des Wirtschaftsjahres ihres Ausstellungsdatums? Was bei unterjährigem Wechsel (Grenze überschritten)?
- Reverse Charge hängt am Customer (EU-B2B mit UID), nicht an der Instanz: wird die Steuerart aus Instanz-Status + Customer vorgeschlagen und ist pro Rechnung überschreibbar?
- Welche Felder bekommen Settings, Wirtschaftsjahr, Customer (UID, Land) und Rechnung (Steuerart, Hinweistext)?
- Verhältnis zur bestehenden `defaultTaxBasisPoints`.
- Aus der Recherche (Tickets 01, 02): Brutto- oder Nettosystem ist Wahlrecht (Kleinunternehmer: brutto) und gehört pro Wirtschaftsjahr dazu. Kleinunternehmer-Status kann unterjährig enden (> 60.500 €): wird das als Datum im Wirtschaftsjahr gespeichert, oder warnt Dreck nur? Option zur Regelbesteuerung bindet 5 Jahre.

## Answer

Entschieden im Grilling am 2026-12-21. Neue Glossar-Begriffe: Wirtschaftsjahr, Steuerart, Steuerhinweis, Leistungsdatum.

**Grundsatz:** Alle Steuerregeln und länderspezifischen Einstellungen kommen zur Laufzeit aus dem `TaxService` des Landes (Liste der Einstellungen je Wirtschaftsjahr, Steuerarten, Vorschlagsregeln, Warnungen, Default-Steuerhinweise). Der Kern speichert nur länderunabhängige Felder und die Werte, die der Service definiert. Wie die länderspezifischen Werte gespeichert werden, klärt [Interface des TaxService](06-taxservice-interface.md). Die AT-Werte unten sind Inhalt der AT-Implementierung.

**Kern (länderunabhängig)**
- Settings: Land, Steuernummer (neu), UID (`senderVatId`, vorhanden), Steuerhinweis-Override je Steuerart, Default der Datumsbezeichnung (Leistungs- oder Lieferdatum). `defaultTaxBasisPoints` entfällt; der Vorschlag kommt vom Service.
- Wirtschaftsjahr = Kalenderjahr, ein Datensatz je Jahr, Beginn nicht wählbar. Ein neues Jahr wird beim ersten Datum darin als Kopie des Vorjahres angelegt, mit Banner „bitte prüfen“. Der User stellt alle Werte selbst ein; Dreck leitet nichts aus dem Vorjahresumsatz ab und prüft keine Bindungsfristen.
- Customer: `country` (ISO, Default = Land der Instanz), `isBusiness`, `vatId` (nur Formatprüfung, kein VIES).
- Rechnung und Angebot (gleiche Logik):
  - Neues Pflichtfeld **Leistungsdatum**; Default `periodTo`, falls gesetzt, sonst Ausstellungsdatum. Bezeichnung „Leistungsdatum“ oder „Lieferdatum“ aus den Settings, pro Dokument überschreibbar. Gedruckt wird der Leistungszeitraum, falls gesetzt, sonst das Leistungsdatum.
  - Snapshot: Steuerart, Satz, `taxNote` (Steuerhinweis), dazu UID und Land beim `recipient`.
  - Der Vorschlag kommt vom Service (Eingaben: Customer, Leistungsdatum, Wirtschaftsjahr). Im Entwurf wird er neu berechnet, wenn sich Customer oder Leistungsdatum ändern; manuelle Änderungen gehen dabei mit UI-Hinweis verloren. Ab „Gesendet“ eingefroren.
  - Der Steuerhinweis wird vorbefüllt (Settings-Override, sonst Service-Default), ist editierbar und wird auch bei 0 % unter den Summen und vor den Notes gedruckt.
  - Angebot → Rechnung übernimmt Steuerart, Satz und Steuerhinweis.

**AT-Implementierung**
- Einstellungen je Wirtschaftsjahr: Umsatzsteuer-Regelung (Kleinunternehmer / regelbesteuert) mit optionalem Datum „regelbesteuert ab“; Voranmeldungszeitraum (keiner / Quartal / Monat); Brutto- oder Nettosystem (Default netto, für Kleinunternehmer ausgeblendet = brutto).
- Vorschlag: (1) EU-Unternehmer mit UID → Reverse Charge; (2) Unternehmer im Drittland → nicht steuerbar; (3) sonst Kleinunternehmer am Leistungsdatum → Kleinunternehmer 0 %, sonst steuerpflichtig 20 %. Kleinunternehmer mit EU-B2B: Warnung „mit Steuerberater klären“.
- Warnungen bei 55.000 € und 60.500 € Umsatz im laufenden Jahr (nach Leistungsdatum), mit Vorschlag für „regelbesteuert ab“; gesetzt wird es nur vom User.
- Default-Steuerhinweise je Steuerart (Kleinunternehmer § 6 Abs. 1 Z 27, Übergang der Steuerschuld, nicht steuerbar).

**Weitergereicht:** Steuerart und Leistungsdatum für bestehende Rechnungen und Angebote → [Migration bestehender Ausgaben und bezahlter Rechnungen](08-migration-bestand.md). Kategorie der USt-Zahlungen im Bruttosystem → [Datenmodell von Einnahme, Ausgabe und Anlagegut](05-datenmodell-einnahme-ausgabe.md). Speicherform der länderspezifischen Jahres-Einstellungen und Vertrag für Vorschlag/Warnungen/Hinweise → [Interface des TaxService](06-taxservice-interface.md).

**Korrektur 2026-12-26** durch [Migration bestehender Ausgaben und bezahlter Rechnungen](08-migration-bestand.md): Land steht nicht in den Settings, sondern am Wirtschaftsjahr. Customer-Land: Default = Land des aktuellen Wirtschaftsjahres (bei `none` leer), `country`/`isBusiness`/`vatId` nullable.
