# Dreck

Einfache, selbst gehostete Zeiterfassung für Einzelunternehmer: Arbeitszeit und Ausgaben auf Projects buchen, je Project und Customer auswerten und als Rechnung abrechnen.

## Language

**Customer**:
Die Person oder Organisation, für die gearbeitet wird. Interne Arbeit läuft über einen eigenen Customer wie „Intern".
_Avoid_: Kunde, Client, Account

**Project**:
Eine Arbeit, die zu genau einem Customer gehört.
_Avoid_: Projekt, Auftrag, Job

**Task**:
Eine Art von Arbeit innerhalb genau eines Projects, z. B. Design oder Entwicklung. Ein Task ist billable oder nicht und hat optional eine eigene Hourly Rate, die statt der des Projects gilt. Ein Task mit Time Entries wird beim Entfernen archiviert.
_Avoid_: Aufgabe, Tätigkeit, Leistung, Activity, Todo

**Default Task**:
Ein Task, den ein neues Project beim Anlegen übernimmt (Name und Billable, keine Rate). Spätere Änderungen betreffen nur neue Projects.
_Avoid_: Standard-Task, Vorlage, globaler Task

**Time Entry**:
Gearbeitete Zeit für ein Project an einem Kalendertag: Datum und Dauer, optional mit Task und Beschreibung, ohne Uhrzeiten. Solange er läuft, wächst seine Dauer; es läuft höchstens einer gleichzeitig. Er trägt die Hourly Rate, die beim Anlegen an seinem Task oder Project galt.
_Avoid_: Buchung, Timesheet, Log, Timer-Eintrag

**Timer**:
Der laufende Time Entry. Ein Timer setzt einen Time Entry von heute fort oder legt einen neuen an; ein neuer Timer stoppt den laufenden.
_Avoid_: Stoppuhr, laufende Buchung

**Ausgabe**:
Ein ausgegebener Betrag mit Datum und Beschreibung, optional für genau ein Project. Eine Ausgabe mit Project ist entweder billable (wird an den Customer weiterverrechnet) oder eigene Kosten; eine Ausgabe ohne Project ist nie billable. Im Code, in der API und in der englischen UI: Expense.
_Avoid_: Expense (im deutschen Text), Kosten, Spesen, Auslage

**Einnahme**:
Ein zugeflossener Betrag mit Zahlungsdatum und Beschreibung. Eine bezahlte Rechnung erzeugt ihre Einnahme selbst; diese bleibt gesperrt, solange die Rechnung bezahlt ist. Alle anderen Zuflüsse werden direkt als Einnahme erfasst. Im Code, in der API und in der englischen UI: Income.
_Avoid_: Umsatz, Erlös, Revenue, Zahlung

**Kategorie**:
Die steuerliche Zuordnung einer Einnahme oder Ausgabe zu einer Zeile der Steuererklärung. Welche Kategorien es gibt und was sie bewirken, hängt vom Land ab. Im Code: Category.
_Avoid_: Steuerkonto, Konto, Sachkonto

**Betrieblicher Anteil**:
Der Prozentsatz einer gemischt genutzten Ausgabe, der betrieblich ist. Die Ausgabe wird in voller Höhe erfasst; steuerlich zählt nur dieser Anteil.
_Avoid_: Betriebsprozent, Privatanteil

**Abzugsfähigkeit**:
Der Prozentsatz des betrieblichen Anteils einer Ausgabe, den das Steuerrecht als Betriebsausgabe anerkennt, z. B. 50 % bei Bewirtung. Er kommt als Vorgabe von der Kategorie und ist je Ausgabe überschreibbar.
_Avoid_: Absetzbarkeit, Abzugsquote

**Anlagegut**:
Eine Ausgabe, die nicht im Jahr der Zahlung, sondern verteilt über ihre Nutzungsdauer abgesetzt wird.
_Avoid_: Investition, Asset, Wirtschaftsgut

**Beleg**:
Der Nachweis für eine oder mehrere Einnahmen oder Ausgaben, bestehend aus einer oder mehreren abgelegten Dateien. Eine Einnahme oder Ausgabe hat höchstens einen Beleg; die Einnahme einer Rechnung braucht keinen, die Rechnung selbst weist sie nach.
_Avoid_: Quittung, Receipt, Anhang, Dokument

**Belegnummer**:
Die Nummer eines Belegs, fortlaufend je Kalendermonat seines Zahlungsdatums und gemeinsam für Einnahmen und Ausgaben. Eine vergebene Belegnummer wird nie wiederverwendet; Lücken entstehen durch Löschen oder einen Wechsel des Monats.
_Avoid_: Buchungsnummer, Laufnummer

**Wirtschaftsjahr**:
Ein Kalenderjahr mit seinem Land und seinen Steuereinstellungen, z. B. Umsatzsteuer-Regelung, Voranmeldungszeitraum und Brutto- oder Nettosystem. Welche Einstellungen es gibt und wie das Jahr ausgewertet wird, hängt von seinem Land ab; ein Jahr kann auch ohne Steuerauswertung sein. Ein neues Wirtschaftsjahr übernimmt Land und Einstellungen des Vorjahres.
_Avoid_: Geschäftsjahr, Steuerjahr, Fiscal Year

**Meldung**:
Eine Erklärung an die Finanzverwaltung für genau ein Wirtschaftsjahr und einen Zeitraum darin, z. B. eine Umsatzsteuer-Voranmeldung für ein Quartal oder die Einkommensteuererklärung. Welche Meldungen es gibt, hängt vom Land und den Einstellungen des Wirtschaftsjahres ab. Der User hält fest, wann er sie abgegeben hat; Änderungen an Daten einer abgegebenen Meldung sind erlaubt, werden aber gewarnt.
_Avoid_: Abgabe, Steuererklärung (für alle Arten), Filing, Einreichung

**Verlauf**:
Die Liste aller Änderungen an einer Einnahme, Ausgabe, einem Anlagegut, Beleg oder Wirtschaftsjahr: wann was angelegt, geändert, gelöscht oder wiederhergestellt wurde, mit altem und neuem Wert. Der ursprüngliche Inhalt bleibt so ersichtlich.
_Avoid_: Historie, Log, Audit-Trail, Änderungsprotokoll

**Steuerart**:
Die umsatzsteuerliche Behandlung einer Rechnung, eines Angebots, einer Einnahme oder einer Ausgabe, z. B. steuerpflichtig, Kleinunternehmer, Reverse Charge, innergemeinschaftlicher Erwerb, ohne Vorsteuer oder nicht steuerbar. Welche Steuerarten es gibt, hängt vom Land ab; der Steuersatz steht daneben.
_Avoid_: Steuerkonto, Steuerschlüssel, Steuermodus, Steuerklasse

**Reverse Charge**:
Steuerart für eine Dienstleistung eines ausländischen Unternehmers: Die Rechnung weist keine Steuer aus, die Steuer schuldet der Empfänger zum Satz seines Landes. Gilt auch für Kleinunternehmer, die sie dann ohne Vorsteuerabzug schulden. Nicht für Waren.
_Avoid_: Steuerschuldumkehr (nur im Gesetzestext), Übergang der Steuerschuld

**Innergemeinschaftlicher Erwerb**:
Steuerart für Waren von einem Unternehmer aus einem anderen EU-Staat: Die Rechnung weist keine Steuer aus, der Empfänger schuldet die Erwerbsteuer zum Satz seines Landes. Kein Reverse Charge, auch wenn es ähnlich aussieht.
_Avoid_: igE (nur als Code), EU-Einkauf

**Steuerschuld**:
Umsatzsteuer, die der Unternehmer ans Finanzamt schuldet, z. B. aus Reverse Charge oder innergemeinschaftlichem Erwerb. Sie wird aus den Einnahmen und Ausgaben berechnet, nicht als eigene Ausgabe erfasst; erfasst wird nur die Zahlung ans Finanzamt.
_Avoid_: Zahllast (nur für den Saldo einer Voranmeldung)

**Steuerhinweis**:
Der Pflichttext zur Steuerart auf einer Rechnung oder einem Angebot, z. B. der Kleinunternehmerhinweis. Er wird vorbefüllt und ist editierbar; er ist kein Teil der Notes.
_Avoid_: Steuervermerk, Fußnote

**Leistungsdatum**:
Das Datum, an dem eine Leistung erbracht wurde. An Rechnung und Angebot ist es Pflicht, bestimmt die Umsatzsteuer-Regelung und zählt zur Kleinunternehmergrenze; gedruckt wird es als Leistungs- oder Lieferdatum. An einer Einnahme oder Ausgabe wird es nur erfasst, wenn die Steuerart oder Kategorie es braucht, z. B. bei Reverse Charge oder regelmäßig wiederkehrenden Zahlungen um den Jahreswechsel.
_Avoid_: Ausstellungsdatum (anderes Datum), Erfüllungsdatum

**Billable**:
Eigenschaft einer Ausgabe oder eines Tasks, die an den Customer weiterverrechnet wird. Ein Time Entry ist billable, wenn sein Task es ist oder er keinen Task hat; das gilt live, nicht kopiert.
_Avoid_: verrechenbar, durchlaufend, Pass-through

**Rounding**:
Die pro Instanz einstellbare Taktung, auf die jeder Time Entry für Reports einzeln aufgerundet wird. Standard ist keine Rounding, also die exakte Dauer.
_Avoid_: Taktung, Abrundung, Intervall

**Hourly Rate**:
Der Geldwert einer Arbeitsstunde. Ein neues Project übernimmt ihn von seinem Customer, ein neuer Time Entry von seinem Task, falls der eine eigene hat, sonst von seinem Project. Ändert er sich an Customer oder Project, entscheidet der User, ob bestehende Time Entries ihn übernehmen; von Hand korrigierte bleiben dabei unberührt, außer er überschreibt sie ausdrücklich.
_Avoid_: Stundensatz, Tarif, Preis

**Default Hourly Rate**:
Die Hourly Rate, die ein neuer Customer beim Anlegen übernimmt. Spätere Änderungen betreffen nur neue Customers.
_Avoid_: Standardsatz, globaler Satz

**Budget**:
Die geplante Obergrenze eines Projects, entweder in Stunden oder als Betrag, für die ganze Laufzeit oder je Kalendermonat. Sein Verbrauch wird wie im Report berechnet; ein überschrittenes Budget sperrt nichts.
_Avoid_: Kontingent, Limit, Rahmen, Estimate (das ist ein Angebot)

**Report**:
Die Auswertung von Stunden, Beträgen und Ausgaben für einen Zeitraum, gegliedert nach Customer und Project.
_Avoid_: Auswertung, Statistik, Abrechnung

**Rechnung**:
Die Abrechnung an genau einen Customer mit Nummer, Positionen, Steuer und Rabatt. Sie ist Entwurf (Draft), Gesendet (Sent) oder Bezahlt (Paid); nur ein Entwurf lässt sich ändern. Im Code, in der API und in der englischen UI: Invoice.
_Avoid_: Invoice (im deutschen Text), Faktura, Beleg, Bill; „Rechnung“ im Sinn von Berechnung

**Angebot**:
Ein Angebot an genau einen Customer mit Nummer, frei geschriebenen Positionen, Steuer und Rabatt, ohne Bezug zu Projects oder erfasster Zeit. Es ist Entwurf (Draft), Gesendet (Sent), Angenommen (Accepted) oder Abgelehnt (Declined); nur ein Entwurf lässt sich ändern. Aus einem Angebot lässt sich eine Rechnung mit denselben Positionen anlegen. Im Code, in der API und in der englischen UI: Estimate.
_Avoid_: Estimate (im deutschen Text), Kostenvoranschlag, Offerte, Quote, Schätzung

**Position**:
Eine Zeile einer Rechnung oder eines Angebots: Beschreibung, Menge, Einzelpreis. Aus erfasster Zeit entstanden, hält sie ihre Time Entries und Ausgaben fest; am Angebot gibt es nur freie Positionen. Im Code und in der API: Invoice Item bzw. Estimate Item.
_Avoid_: Line Item, Rechnungsposten

**Abgerechnet**:
Zustand eines Time Entries oder einer Ausgabe, die zu einer Position gehört. Er ist gesperrt, bis die Position gelöscht wird. Im Code und in der API: invoiced.
_Avoid_: verrechnet, gebucht, Billed (verwechselbar mit Billable)

**Gelöscht**:
Der Zustand einer Einnahme, Ausgabe, eines Anlageguts oder Belegs, der aus Listen, Reports und Steuerauswertungen verschwindet, aber aufbewahrt bleibt und sich wiederherstellen lässt. Erst „endgültig löschen“ entfernt ihn samt Dateien. Eine gelöschte Belegnummer bleibt vergeben.
_Avoid_: Archiviert (bleibt in Reports), entfernt, verworfen

**Archived**:
Der Zustand eines Customers, Projects oder Tasks, der aus Auswahllisten verschwindet und in Reports erhalten bleibt.
_Avoid_: Inaktiv, gelöscht
