# Österreich: Steuerarten je Kategorie, GWG-Grenze, Vorsteuer bei Bewirtung

Recherchestand und Abrufdatum aller Quellen: **2026-12-26**. Baut auf `research/at-einkommensteuer-ear` (Kategorienliste, E1a-Kennzahlen) und `research/at-umsatzsteuer` (U30/U1) auf. Keine Rechtsberatung.

Kennzeichnung: Aussagen mit Quelle sind belegt. **(Einschätzung)** = Ableitung oder Produktvorschlag, den keine Quelle so ausspricht. Welche Steuerart je Kategorie zuerst steht und welche als „unrealistisch“ weggelassen wird, ist immer Einschätzung: Das Gesetz kennt keine Buchungskategorien.

## Quellen

| Kürzel | Quelle | Stand |
| --- | --- | --- |
| UStG | [UStG 1994, RIS, geltende Fassung](https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873) | Fassung vom 26.12.2026 |
| EStG | [EStG 1988, RIS, geltende Fassung](https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570) | Fassung vom 26.12.2026 |
| UStR | [UStR 2000, Findok (PDF)](https://findok.bmf.gv.at/findok/iwg/19/19969/19969.23.pdf) | idF 25.11.2026 |
| EStR | [EStR 2000, Findok (PDF)](https://findok.bmf.gv.at/findok/iwg/19/19973/19973.24.pdf) | idF 21.4.2026 |

UStR und EStR sind Auslegungsbehelfe, nicht verbindlich. Beide liegen hier in aktueller Fassung vor (die Einkommensteuer-Recherche hatte nur die EStR von 2009).

## 1. Kurzantwort je Teilfrage

1. **Zuordnung:** Tabelle in Abschnitt 2. Der Vorschlag aus dem Prototyp hat zwei Fehler:
   - **Reverse Charge gibt es nicht für Warenkäufe.** § 19 Abs. 1 zweiter Satz UStG erfasst nur sonstige Leistungen und Werklieferungen ausländischer Unternehmer. Waren aus einem anderen EU-Staat sind ein **innergemeinschaftlicher Erwerb** (U30 KZ 070/065), Waren aus dem Drittland unterliegen der **Einfuhrumsatzsteuer** (KZ 061/083). Bei Büromaterial, GWG und Anlagegut fehlt der ig. Erwerb. RC bleibt bei GWG/Anlagegut nur für unkörperliche Güter (z. B. Software-Download = sonstige Leistung, UStR Rz 345, „Software-Überlassung“).
   - **Kleinunternehmer schulden Reverse Charge.** Auch unecht befreite Unternehmer sind Leistungsempfänger im Sinne des § 3a Abs. 5 Z 1 UStG (UStR Rz 638o); damit geht nach § 19 Abs. 1 die Steuerschuld auf sie über. „Kleinunternehmer: keine Steuerart“ (Ticket 07) ist für ausländische Dienstleistungen falsch.
2. **13 %:** ja, selten aber real: Inlandsflug (§ 10 Abs. 3 Z 9), Schnittblumen (Anlage 2 Z 4), Künstlerleistungen (§ 10 Abs. 3 Z 4), Brennholz (Anlage 2), Wein ab Hof (§ 10 Abs. 3 Z 11). **4,9 %:** nur beim Einkauf bestimmter Lebensmittel zum Mitnehmen/als Lieferung, nie im Restaurant (§ 10 Abs. 1a; UStR Rz 1162). **Restaurant:** Speisen 10 %, Getränke meist 20 % (Abschnitt 3.3).
3. **GWG-Grenze:** 1.000 € auf die Anschaffungskosten. Abziehbare Vorsteuer zählt nicht mit, nicht abziehbare schon: **netto bei Vorsteuerabzug, brutto ohne**. Geprüft wird **vor** dem Betrieblichen Anteil.
4. **Vorsteuer bei Bewirtung:** bei 50 % Abzugsfähigkeit **voll**, bei 0 % **gar nicht**. Nie halb.

## 2. Kategorie → mögliche Steuerarten

### 2.1 Schlüssel

| Schlüssel | Bedeutung | U30 |
| --- | --- | --- |
| `20`, `13`, `10`, `4,9` | inländischer Steuersatz (§ 10 UStG) | Umsatz 022/006/029/124, Vorsteuer 060 |
| `RC` | Reverse Charge, ausländischer Leistender (§ 19 Abs. 1). Braucht zusätzlich einen Satz, fast immer 20 % (E-Publikationen 10 %) | 057 + 066 |
| `igE` | innergemeinschaftlicher Erwerb (Waren aus EU), mit Satz | 070/072 ff. + 065 |
| `oV` | ohne Vorsteuer: Kleinunternehmer-Lieferant, unecht befreit, ausländische USt, kein Beleg mit USt | – |
| `nst` | nicht steuerbar, keine Steuerfelder | – |

Einfuhr aus dem Drittland: Die Lieferantenrechnung ist `oV`. Die EUSt (Spediteur/Zoll) ist eigene Vorsteuer (§ 12 Abs. 1 Z 2; KZ 061). Ob Dreck dafür eine eigene Steuerart „nur EUSt“ braucht, ist eine Produktentscheidung.

### 2.2 Ausgaben (erste = Vorschlag, Regelbesteuerung)

| Kategorie (Code → E1a-KZ) | Steuerarten | Begründung / Hinweis |
| --- | --- | --- |
| Waren/Rohstoffe/Hilfsstoffe (AT-A-100 → 9100) | `20`, `10`, `13`, `4,9`, `igE`, `oV` | Satz hängt an der Ware (§ 10, Anlagen 1–3) |
| Fremdpersonal/Subunternehmer (AT-A-110 → 9110) | `20`, `RC`, `13`, `oV` | 13 % Künstler (§ 10 Abs. 3 Z 4). Bauleistungs-RC (§ 19 Abs. 1a) nur, wenn man selbst Bauleistungen erbringt: weggelassen |
| Löhne/Gehälter (AT-A-120 → 9120) | `nst` | Dienstverhältnis ist keine unternehmerische Leistung |
| AfA linear + GWG-Sofortabzug (AT-A-130 → 9130) | siehe GWG und Anlagegut; AfA-Lauf `nst` | AfA ist gerechnet, Vorsteuer entsteht beim Kauf (EStR Rz 746) |
| – GWG | `20`, `igE`, `RC`, `oV` | `RC` nur für Software/Downloads |
| – Anlagegut | `20`, `igE`, `RC`, `oV` | wie GWG. Laptops/Tablets ab 5.000 € netto von Inländern: RC nach UStBBKV (UStR Rz 2605b, KZ 032), Sonderfall |
| AfA degressiv (AT-A-134 → 9134) | `nst` (nur AfA-Lauf) | Kauf läuft über Anlagegut |
| Instandhaltung Gebäude (AT-A-150 → 9150) | `20`, `oV` | |
| Reisekosten (AT-A-160 → 9160) | `10`, `20`, `13`, `oV` | 10 % Bahn/Bus/Taxi (§ 10 Abs. 2 Z 6), Nächtigung (Z 3 lit. c); 13 % Inlandsflug; grenzüberschreitende Flug-/Bahn-/Schiffsreise steuerfrei (§ 6 Abs. 1 Z 3); Ausland: `oV`. Kein RC (Ort = Beförderungsstrecke bzw. Grundstück/Tätigkeitsort, § 3a Abs. 9–11). Siehe 3.6 |
| Öffi-Jahreskarte 50 % (AT-A-165 → 9165) | `oV`, `10` | Vorsteuer nur bei nachgewiesener unternehmerischer Nutzung; ohne Abzug 50 % vom Brutto (EStR Rz 1700a) |
| Kfz tatsächlich (AT-A-170 → 9170) | `oV`, `20` | PKW/Kombi/Kraftrad ohne Vorsteuerabzug (§ 12 Abs. 2 Z 2 lit. b). `20` nur 0 g CO2 (Z 2a) oder Fahrzeuge außerhalb dieser Gruppe |
| Miete/Pacht/Leasing (AT-A-180 → 9180) | `20`, `10`, `oV`, `RC` | Geschäftsraum unecht befreit, außer Vermieter optiert (§ 6 Abs. 1 Z 16, Abs. 2); Wohnraum 10 %; Leasing beweglicher Sachen 20 % bzw. RC |
| Provisionen/Lizenzen (AT-A-190 → 9190) | `20`, `RC`, `13`, `oV` | |
| Werbung/Repräsentation (AT-A-200 → 9200) | `20`, `RC`, `10`, `13`, `oV` | RC: Google/Meta Ads. 10 %: Lebensmittel/Bücher als Werbegeschenk; 13 %: Blumen. Trinkgeld: `oV`. Abzugsfähigkeit 0 %: nur `oV` (3.5) |
| – Bewirtung | `10`, `20`, `oV`; beim Einkauf zusätzlich `4,9` | siehe 3.3–3.5. Abzugsfähigkeit 0 %: nur `oV` |
| Buchwert abgegangener Anlagen (AT-A-210 → 9210) | `nst` | Systembuchung |
| Arbeitsplatzpauschale (AT-A-215/217) | `nst` | Pauschale, kein Leistungsbezug |
| Ergonomisches Mobiliar (AT-A-216 → 9216) | `20`, `igE`, `oV` | Warenkauf |
| Arbeitszimmer (AT-A-275 → 9275) | `20`, `10`, `oV` | 10 % Wohnraummiete; 20 % Strom |
| Zinsen/Finanzierung (AT-A-220 → 9220) | `oV` | Kredite unecht befreit (§ 6 Abs. 1 Z 8) |
| SVS, Selbständigenvorsorge (AT-A-225 → 9225) | `nst` | kein Leistungsaustausch (§ 1 Abs. 1 Z 1) |
| Spenden (AT-A-243…209) | `nst` | keine Gegenleistung |
| **9230-Unterkategorien** (AT-A-230) | | |
| – Büromaterial | `20`, `igE`, `oV` | Prototyp-`10` entfällt, wenn Bücher unter Fachliteratur laufen; Prototyp-`RC` falsch (Ware) |
| – Software/Abos | `20`, `RC`, `oV` | bei Vorschlag nach Lieferant: ausländischer Anbieter → `RC` |
| – Telefon/Internet | `20`, `RC`, `oV` | |
| – Porto | `oV`, `20` | Post-Universaldienst befreit (§ 6 Abs. 1 Z 10); Paketdienste 20 % **(Einschätzung, Normalsatz)** |
| – Fachliteratur | `10`, `RC`, `20`, `oV` | Bücher, Zeitungen (Anlage 1), E-Publikationen 10 % (§ 10 Abs. 2 Z 9); bei `RC` Satz 10 % |
| – Aus-/Fortbildung | `20`, `oV`, `RC` | private Schulen u. ä. befreit (§ 6 Abs. 1 Z 11) |
| – Beratung | `20`, `RC`, `oV` | |
| – Versicherungen | `oV` | befreit (§ 6 Abs. 1 Z 9 lit. c) |
| – Gebühren/Abgaben | `oV`, `20` | hoheitliche Gebühren tragen keine USt; `20` für Entgelte mit USt-Ausweis **(Einschätzung)** |
| – Bankspesen | `oV`, `RC`, `20` | Zahlungsverkehr unecht befreit (§ 6 Abs. 1 Z 8), auch wenn der Anbieter im Ausland sitzt |
| – Energie | `20`, `13`, `oV` | 13 % Brennholz |
| – Reinigung | `20`, `oV` | |
| – Betriebsstoffe | `20`, `igE`, `oV` | |
| – USt-Zahllast (AT-A-231 → 9230) | `nst` | EStR Rz 745 |
| verausgabte Vorsteuer (AT-A-900 → 9233) | `nst` | berechnet, nicht erfassbar |

### 2.3 Einnahmen

| Kategorie (Code → E1a-KZ) | Steuerarten | Begründung / Hinweis |
| --- | --- | --- |
| Erlöse Leistungen/Waren (AT-E-100 → 9040) | `20`, `10`, `13`, `4,9`, EU-B2B (nicht steuerbar, Reverse Charge, ZM), Drittland (nicht steuerbar), steuerfrei mit VSt (Ausfuhr, ig. Lieferung), steuerfrei ohne VSt, Inlands-RC (KZ 021) | „alle“. Vorschlag besser nach Kunde: EU-Kunde mit UID → EU-B2B; Drittland-Unternehmer → Drittland **(Einschätzung)**. Kennzahlen: `research/at-umsatzsteuer` |
| Erlöse § 109a (AT-E-110 → 9050) | wie 9040 | |
| Verkauf Anlagevermögen (AT-E-200 → 9060) | `20`, steuerfrei/ig. Lieferung, `nst` | PKW/Kombi/Kraftrad ohne Vorsteuerrecht: Verkauf nicht steuerbar (UStR Rz 1931) |
| Sonstige Einnahmen (AT-E-300 → 9090) | `nst`, steuerfrei ohne VSt, `20`, `10`, `13` | Vorschlag **nicht** `20`: echter Schadenersatz und echte Zuschüsse sind nicht steuerbar (UStR Rz 1), Zinsen befreit (§ 6 Abs. 1 Z 8) |
| USt-Gutschrift (AT-E-310 → 9090) | `nst` | EStR Rz 745 |
| vereinnahmte USt (AT-E-900 → 9093) | `nst` | berechnet |

### 2.4 Kleinunternehmer

| Fall | Steuerarten |
| --- | --- |
| Einnahmen | keine (befreit, § 6 Abs. 1 Z 27) |
| Ausgaben Inland / Ausland mit ausländischer USt | keine (ein Feld Betrag brutto) |
| Kategorien mit `RC` in 2.2 | zusätzlich `RC`: 20 % Steuerschuld, **kein** Vorsteuerabzug |
| Kategorien mit `igE` in 2.2 | `igE` nur, wenn die Erwerbsschwelle von 11.000 € überschritten oder auf sie verzichtet wurde (UStR Rz 3626 ff.). Auftreten mit UID beim EU-Lieferanten gilt als Verzicht (Rz 3636). Sonst zahlt man die USt des Lieferlandes und wählt nichts |

## 3. Sonderfälle

### 3.1 13 %

Belegte Fälle mit Bezug zu den Kategorien (§ 10 Abs. 3 UStG, Anlage 2): Inlandsflug (Z 9), Künstler (Z 4), Schnittblumen und Pflanzen, Brennholz (Anlage 2), Wein ab Hof vom Erzeuger (Z 11, nicht Buschenschank), Kino/Theater/Museum (Z 6, 7; im betrieblichen Kontext selten). **Beherbergung ist nicht mehr 13 %**: Das galt 1.5.2016 bis 31.10.2018 (UStR Rz 2201); heute 10 % (§ 10 Abs. 2 Z 3 lit. c).

### 3.2 4,9 % (seit 1.7.2026)

- Nur Lieferung und Einfuhr der in Anlage 3 genannten Waren (§ 10 Abs. 1a): u. a. Milch, Joghurt, Butter, Hühnereier, bestimmtes Gemüse und Obst, Reis, Weizenmehl/-grieß, Teigwaren, Brot, Speisesalz.
- Nicht für sonstige Leistungen, also nicht für Restaurant und Catering (UStR Rz 1162).
- Realistisch nur bei Waren (Handel) und beim Supermarkt-Einkauf für die Bewirtung von Geschäftsfreunden **(Einschätzung)**. Ein Bon mit 4,9/10/20 % sind drei Positionen.

### 3.3 Restaurant: Speisen und Getränke

- Speisen aus Anlage 1 im Restaurant: **10 %** (§ 10 Abs. 2 Z 1 lit. b). Gedeck folgt den Speisen (UStR Rz 1173b).
- Getränke sind keine Nebenleistung zu Speisen (UStR, „Restaurationsumsätze“, VwGH 98/14/0055), also eigener Satz.
- **10 %** nur für Getränke aus Anlage 1: Leitungswasser (Unterposition 2201 90 00) und bestimmte Milch(misch)getränke ohne Kaffee-/Tee-Zusatz. Alles andere (Kaffee, Tee, Säfte, Limonaden, Mineralwasser, Alkohol) **20 %** (§ 10 Abs. 1; Mineralwasser: Umkehrschluss aus Anlage 1, **Einschätzung**). Die 10 % auf offene alkoholfreie Getränke (2020, § 28 Abs. 51) sind ausgelaufen.
- Typischer Restaurantbeleg: zwei Positionen (10 % und 20 %). `10` als Vorschlag, `20` wählbar.

### 3.4 GWG-Grenze 1.000 €

- § 13 EStG: Anschaffungs-/Herstellungskosten je einzelnem abnutzbaren Anlagegut ≤ 1.000 €. Teile, die eine wirtschaftliche Einheit bilden, zählen zusammen. Bei EAR Abzug im Jahr der Verausgabung. Nicht für zur entgeltlichen Überlassung bestimmte Güter.
- **Netto/brutto:** Abziehbare Vorsteuer gehört nicht zu den Anschaffungskosten (§ 6 Z 11 EStG) und zählt nicht in die 1.000 € (EStR Rz 740). Nicht abziehbare Vorsteuer gehört zu den Anschaffungskosten (EStR Rz 737). Also: **Vorsteuerabzug → netto; Kleinunternehmer / kein Abzug → brutto.**
- Das gilt **auch im Bruttosystem**: Die bezahlte Vorsteuer ist dort sofort eigene Betriebsausgabe, die Anschaffungskosten bleiben netto (EStR Rz 745, 746). Die Grenze hängt am Vorsteuerabzug, nicht an Brutto-/Nettomethode.
- **Betrieblicher Anteil:** Privatnutzung kürzt die maßgebenden Anschaffungskosten **nicht** (EStR Rz 3894). Laptop 1.500 € netto, 60 % betrieblich → kein GWG. Erst AfA bzw. Abzug wird gekürzt. Gleiches für die Abzugsfähigkeit **(Einschätzung)**.
- Summe mehrerer Positionen zum selben Gut zählt (Einheit), mehrere selbständige Güter auf einem Beleg zählen einzeln.
- Wahlrecht: Aktivieren statt Sofortabzug ist zulässig, je Gut (EStR Rz 3897). Sofort abgesetzte GWG bringen keinen investitionsbedingten Gewinnfreibetrag (EStR Rz 3898).
- **Unklar:** Wird bei gemischter Nutzung die Vorsteuer nur anteilig abgezogen (§ 12 Abs. 2 Z 1 lit. b UStG), ist nicht ausdrücklich geregelt, ob der nicht abgezogene private Vorsteueranteil in die 1.000 € zählt. Rz 737 und Rz 3894 zusammen sprechen für „ja“; keine Quelle sagt es für diese Kombination.

### 3.5 Vorsteuer bei Bewirtung

- § 12 Abs. 2 Z 2 lit. a UStG schließt aus, was **überwiegend** nach § 20 Abs. 1 Z 1–5 EStG nicht abzugsfähig ist. Für Bewirtung gilt umsatzsteuerlich der Stand des § 20 EStG zum 1.1.1995: **entweder zur Gänze** abzugsfähig (Werbezweck und betriebliche Veranlassung weitaus überwiegend) **oder zur Gänze ausgeschlossen** (UStR Rz 1925). Steht die Nichtabzugsfähigkeit beim Leistungsbezug (Gasthaus) fest, gibt es von vornherein keine Vorsteuer (UStR Rz 1926).

| Fall (EStR Rz 4814 ff.) | Abzugsfähigkeit ESt | Vorsteuer |
| --- | --- | --- |
| Bewirtung ist Leistungsinhalt / hat Entgeltcharakter / ohne Repräsentationskomponente (Rz 4816–4820) | 100 % | voll |
| Werbezweck nachgewiesen, betrieblich weitaus überwiegend (Rz 4821 f.) | 50 % | **voll** |
| hauptsächlich Repräsentation (Rz 4825) | 0 % | keine |

- Der Nachweis gilt je einzelner Ausgabe, bloße Glaubhaftmachung reicht nicht (EStR Rz 4823): Wer, welches Geschäft, welcher Werbezweck gehört zum Beleg.
- Rechnung im Nettosystem (100 € netto Speisen, 50 %): Vorsteuer 10 €, Betriebsausgabe 50 €. Kleinunternehmer: 50 % von 110 € = 55 €. Bruttosystem (regelbesteuert): 50 € in KZ 9200 plus 10 € bezahlte Vorsteuer als Ausgabe (**Einschätzung** aus EStR Rz 745).
- Rz 1925 formuliert in der Vergangenheit („waren … vorsteuerabzugsberechtigt“), beschreibt aber die weiterhin anzuwendende Rechtslage.

### 3.6 Reisekosten

- Inländische betriebliche Reise: Vorsteuer auf **Verpflegung nur aus den Pauschbeträgen** (Tagesgeld), nicht aus Restaurantrechnungen; bei **Nächtigung** wahlweise aus Pauschale oder Rechnung (§ 13 Abs. 1 UStG; 10 %). Beleg mit Zeit, Ziel, Zweck, Person, Betrag nötig (§ 13 Abs. 4).
- Also: Verpflegungsbeleg unter Reisekosten → `oV`; Tagesgeld → `10` aus der Pauschale; Nächtigung → `10`.
- Kilometergeld → `oV` (keine Rechnung, außerdem PKW-Ausschluss).
- Parken, Maut, Gepäck u. ä.: `20` **(Einschätzung, Normalsatz)**.
- Mietwagen: `oV` (PKW-Ausschluss, § 12 Abs. 2 Z 2 lit. b; Ausnahme 0 g CO2). Taxi: `10` (Personenbeförderung).

## 4. Konsequenzen für Dreck

1. **Neue Steuerart `igE`** (innergemeinschaftlicher Erwerb) für Waren-Kategorien. Ohne sie ist U30 KZ 070/065 nicht befüllbar. Einfuhr/EUSt entscheiden (eigene Steuerart oder bewusst nicht unterstützt).
2. **`assess` braucht den Modus:** Kleinunternehmer bekommen nicht pauschal „keine Steuerart“, sondern bei RC-fähigen Kategorien die Wahl „keine“ / `RC`. Betrifft die Entscheidung aus Ticket 07.
3. **Keine Doppelzählung bei RC im Bruttosystem:** Die RC-Steuer wird ans Finanzamt gezahlt und läuft als „USt-Zahlung“. Sie darf nicht zusätzlich in der Ausgabe stecken **(Einschätzung)**. In die GWG-Grenze zählt sie beim Kleinunternehmer als nicht abziehbare Vorsteuer mit.
4. **`RC` und `igE` brauchen einen Satz** (nicht fix 20 %).
5. **Kategorie allein reicht nicht für den Vorschlag:** Lieferantenland (RC/igE/`oV`) und Abzugsfähigkeit (0 % → nur `oV`) als Eingaben für `assess`.
6. **Reisekosten ist zu grob:** Unterarten (Fahrt, Nächtigung, Tagesgeld, Verpflegungsbeleg, Kilometergeld) würden den Vorschlag richtig machen. Minimal: `hint` an den Optionen.
7. **Prototyp-Kategorien** decken AT nicht ab. Die Liste in 2.2/2.3 gilt je Kategorie bzw. 9230-Unterkategorie.
8. **GWG-Prüfung:** `ak = netto + nicht abziehbare Vorsteuer`, vor Betrieblichem Anteil, gegen 1.000 €, je Wirtschaftsgut (nicht je Position).
9. **Bewirtung:** `abzugsfähigkeit` 50 % kürzt nur die ESt-Ausgabe, nie den Vorsteuerbetrag. 0 % → Vorsteuer 0.
10. **Datumsabhängigkeit:** `4,9` nur für Leistungen ab 1.7.2026.

## 5. Offen / unklar

- Keine Quelle ordnet Steuerarten Buchungskategorien zu; Reihenfolge und Weglassungen sind Einschätzung.
- GWG bei nur anteilig abgezogener Vorsteuer (3.4).
- RC-Satz und Befreiungen bei einzelnen ausländischen Diensten (z. B. Zahlungsdienstleister-Gebühren) hängen vom Vertrag ab; nicht anbieterbezogen geprüft.
- UStR 3542 ff. (Gastronomie) behandelt nur die ausgelaufene 5-%-Regel; die heutige Satzaufteilung bei Getränken folgt aus Gesetz und Anlage 1, eine aktuelle Getränkeliste in den UStR wurde nicht gefunden.
- USP-Seiten wurden für diese Fragen nicht herangezogen; alle Aussagen stützen sich auf RIS und Findok.
