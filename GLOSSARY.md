# Dreck

Einfache, selbst gehostete Zeiterfassung für Einzelunternehmer und kleine Teams: Arbeitszeit und Ausgaben auf Projects buchen, je Project und Customer auswerten und als Rechnung abrechnen.

## Language

**User**:
Eine Person, die sich an der Instanz anmeldet. Jede Person, für die Zeit erfasst wird, ist ein User; eine Instanz gehört genau einem Team.
_Avoid_: Person, Mitarbeiter, Worker, Account, Benutzer

**Role**:
Die Berechtigungsstufe eines Users: Admin, Manager oder Member. Jeder User hat genau eine.
_Avoid_: Rolle, Gruppe, Rechte, Worker (statt Member)

**Invited**:
Der Zustand eines angelegten Users, der seinen Einladungslink noch nicht genutzt und kein Passwort gesetzt hat. Er wird angezeigt, nicht gespeichert.
_Avoid_: Eingeladen als eigener Datensatz, pending, ausstehend

**Deactivated**:
Der Zustand eines Users, der sich nicht mehr anmelden kann und dessen Daten in Reports erhalten bleiben. Ein Admin kann ihn reaktivieren, einen Member auch ein Manager.
_Avoid_: Archived (gilt für Customers, Projects, Tasks), gesperrt, gelöscht

**Setup-Link**:
Der Link im Log des Containers, über den man das erste Login anlegt. Nur der neueste gilt; jeder Start schreibt einen neuen.
_Avoid_: Setup-Token, Installationslink

**Einladungslink**:
Der einmalige Link, den ein Admin oder Manager beim Anlegen eines Users bekommt und selbst weitergibt. Gilt 7 Tage.
_Avoid_: Einladung per Mail, Invite-Token

**Reset-Link**:
Der einmalige Link, über den ein User ein neues Passwort setzt. Ein Admin, für Members auch ein Manager, erzeugt ihn im Team-Tab (7 Tage gültig), ein Admin fordert ihn mit „Passwort vergessen?“ für den Log an (1 h gültig).
_Avoid_: Recovery-Link, Passwort-Mail

**API-Token**:
Ein persönlicher Schlüssel, mit dem ein Skript im Namen eines Users auf die API zugreift, mit genau dessen Rechten. Der User legt ihn selbst an und widerruft ihn; er läuft nicht ab.
_Avoid_: Bearer-Secret, Instance Secret, Access Key, Passwort

**Assignment**:
Die Zuordnung eines Members zu einem Project, das er sieht und auf das er bucht. Ein Admin oder Manager gibt einem Member entweder alle Projects frei oder nur ausgewählte.
_Avoid_: Zuweisung, Mitgliedschaft, Project Member, Freigabe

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
Gearbeitete Zeit genau eines Users für ein Project an einem Kalendertag: Datum und Dauer, optional mit Task und Beschreibung, ohne Uhrzeiten. Der User bleibt fest. Solange er läuft, wächst seine Dauer; pro User läuft höchstens einer gleichzeitig. Er trägt die Hourly Rate, die beim Anlegen an seinem Task oder Project galt.
_Avoid_: Buchung, Timesheet, Log, Timer-Eintrag

**Timer**:
Der laufende Time Entry eines Users. Ein Timer setzt einen Time Entry von heute fort oder legt einen neuen an; ein neuer Timer stoppt den laufenden desselben Users. Andere User können einen Timer weder starten noch ändern.
_Avoid_: Stoppuhr, laufende Buchung

**Ausgabe**:
Ein von genau einem User für genau ein Project ausgegebener Betrag mit Datum und Beschreibung. Eine Ausgabe ist entweder billable (wird an den Customer weiterverrechnet) oder eigene Kosten. Im Code, in der API und in der englischen UI: Expense.
_Avoid_: Expense (im deutschen Text), Kosten, Spesen, Auslage

**Billable**:
Eigenschaft einer Ausgabe oder eines Tasks, die an den Customer weiterverrechnet wird. Ein Time Entry ist billable, wenn sein Task es ist oder er keinen Task hat; das gilt live, nicht kopiert.
_Avoid_: verrechenbar, durchlaufend, Pass-through

**Rounding**:
Die pro Instanz einstellbare Taktung, auf die jeder Time Entry für Reports einzeln aufgerundet wird. Standard ist keine Rounding, also die exakte Dauer.
_Avoid_: Taktung, Abrundung, Intervall

**Hourly Rate**:
Der Geldwert einer Arbeitsstunde. Ein neues Project übernimmt ihn von seinem Customer. Ein Project kann für einzelne User eine eigene Hourly Rate festlegen, für das ganze Project oder für einzelne Tasks. Ein neuer Time Entry nimmt die Rate seines Users für seinen Task, sonst die eigene Rate des Tasks, sonst die Rate seines Users im Project, sonst die des Projects. Ändert sie sich, entscheidet der User, ob bestehende Time Entries sie übernehmen; von Hand korrigierte bleiben dabei unberührt, außer er überschreibt sie ausdrücklich.
_Avoid_: Stundensatz, Tarif, Preis

**Default Hourly Rate**:
Die Hourly Rate, die ein neuer Customer beim Anlegen übernimmt. Spätere Änderungen betreffen nur neue Customers.
_Avoid_: Standardsatz, globaler Satz

**Budget**:
Die geplante Obergrenze eines Projects, entweder in Stunden oder als Betrag, für die ganze Laufzeit oder je Kalendermonat. Sein Verbrauch wird wie im Report berechnet; ein überschrittenes Budget sperrt nichts. Für einzelne User gibt es zusätzlich ein User-Budget.
_Avoid_: Kontingent, Limit, Rahmen, Estimate (das ist ein Angebot)

**User-Budget**:
Die geplante Obergrenze in Stunden für die Time Entries eines Users in einem Project, für die ganze Laufzeit oder je Kalendermonat. Es ist unabhängig vom Budget des Projects, ein Project kann User-Budgets ohne eigenes Budget haben. Der User sieht sein eigenes User-Budget immer; ein überschrittenes sperrt nichts.
_Avoid_: Kontingent, Stundenkontingent, Limit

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

**Archived**:
Der Zustand eines Customers, Projects oder Tasks, der aus Auswahllisten verschwindet und in Reports erhalten bleibt.
_Avoid_: Inaktiv, gelöscht
