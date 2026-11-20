# Budget pro User

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Blocked by: 03, 06
Parent: [Team-Setup](../map.md)

## Question

Wie sieht ein Budget pro User aus, auf Project und auf Task? Bekommen Tasks überhaupt ein eigenes Budget (heute nur am Project, siehe `docs/budgets.md`, `packages/shared/src/budget/`)? Stunden oder auch Betrag, Laufzeit oder je Kalendermonat wie beim Project-Budget? Wie verhält sich die Summe der User-Budgets zum Budget des Projects, und wer sieht welches Budget?

## Vorgaben aus [Hourly Rate pro User](06-hourly-rate-per-user.md)

- Die Hourly Rate pro User gibt es nur im Project, gepflegt in „Edit project“ im einklappbaren Abschnitt „Rates pro User“ (Tabelle User × Project/Tasks, sichtbar ab mehr als einem User). Ein Budget pro User kann dieselbe Stelle und dieselben Zeilen nutzen.

## Answer

Konflikte und Flows im Asset [Budget-Logik im Team](https://claude.ai/artifact/EcZw7zKM3Cr4qyNokXQfke) (Rechenkette, Beispiel, K1–K9, F1–F5; alle mit Empfehlung entschieden).

- **User-Budget** (neu im GLOSSARY): Obergrenze **nur in Stunden** pro User × Project. Kein Budget am Task, auch nicht pro User × Task (Out of scope).
- **Unabhängig vom Budget des Projects:** Ein Project kann User-Budgets ohne eigenes Budget haben. Ein Schalter „Jeden Monat neu“ pro Project gilt für alle User-Budgets des Projects. Er ist getrennt von `budget_monthly` in `packages/backend/src/features/projects/projects.table.ts`. Die Summe der User-Budgets wird nicht gegen das Budget des Projects geprüft und auch nicht angezeigt. Überbuchen ist erlaubt.
- **Was zählt:** die gerundeten Stunden aller Time Entries im Project, deren Besitzer der User ist. Das umfasst Billable und Nicht-Billable, einen laufenden Timer bis jetzt, abgerechnete Time Entries und archivierte Tasks. Ausgaben und Time Entries anderer User zählen nicht. Der Monat ergibt sich aus `time_entries.date`, „aktueller Monat“ gilt in der Zeitzone der Instanz. Stufen und Berechnung kommen aus `budgetUsage()` (`packages/shared/src/budget/budget.ts`). Ein überschrittenes User-Budget sperrt nichts. Das Budget des Projects bleibt unverändert: Ein Betrag zählt nur billable Zeit, optional dazu billable Ausgaben.
- **Der Server rechnet den Verbrauch (K1):** Heute rechnet der Browser aus `/reports` (`useMonthlySums.ts`, `budget-display.ts`). Ein Member ohne „Project-Report sehen“ bekäme dort nur eigene Time Entries und sähe ein falsches Budget des Projects. Neu liefert die API den Verbrauch am Project mit: Budget des Projects und User-Budgets, jeweils für die ganze Laufzeit bzw. den aktuellen Monat, gefiltert nach Rechten. `useMonthlySums` entfällt.
- **Sichtbarkeit:** Ein Member sieht **sein eigenes** User-Budget immer, ohne Schalter. User-Budgets anderer sieht er nie. Das Budget des Projects sieht er weiter nur mit „Budget sehen“, einen Betrag nur zusammen mit „Beträge sehen“. Admin und Manager sehen und pflegen alle User-Budgets (Matrix: Budgets).
- **„Budget sehen“ verrät die Summe der Team-Stunden (K2), akzeptiert:** Die Vorschau im Team-Tab sagt: „Members sehen die gebuchten Stunden des ganzen Projects.“
- **„Edit project“:** eigener einklappbarer Abschnitt „User-Budgets“ unter „Budget“, nicht in der Tabelle „Rates pro User“. Er ist sichtbar ab mehr als einem User und geöffnet, sobald ein User-Budget existiert. Kein gespeicherter Schalter „an/aus“. Inhalt: der Schalter „Jeden Monat neu“, darunter eine Zeile pro User mit einem Feld für Stunden (`10:00` oder `12,5`, > 0, leer = kein User-Budget). Als Zeilen erscheinen dieselben User wie bei „Rates pro User“: aktive User mit Zugriff.
- **Anzeige:**
  - Project-Seite: eine Karte „User-Budgets“ mit Balken pro User. Ein Member sieht nur seinen eigenen.
  - Zeitseite: unter dem Feld des Projects in Timer und Formular ein Hinweis wie „8:00 h von 10:00 h im November“ bzw. „8:00 h von 100:00 h“, der Zustand immer ausgeschrieben wie bei `BudgetBar`. Bucht jemand für einen anderen User, zeigt der Hinweis das User-Budget des Besitzers. Ohne User-Budget erscheint kein Hinweis.
  - Liste „Projects“: unverändert.
  - Report und CSV: kein User-Budget (Q12).
  - Zeiträume (K8): Stehen auf einer Karte ein Budget für die ganze Laufzeit und eines pro Monat, bekommt das für die ganze Laufzeit den Zusatz „gesamt“.
- **Lebenszyklus** wie bei „Rates pro User“: Ein User ohne Zugriff oder ein deaktivierter User verschwindet aus Abschnitt und Karte. Sein User-Budget bleibt gespeichert und zählt weiter (K7). Beim Löschen des Users oder des Projects wird es mitgelöscht (cascade) und zählt nicht für `409 has_dependencies`.
- **Akzeptiert ohne Änderung:**
  - K3: Nicht-billable Zeit verbraucht das User-Budget.
  - K4: Buchungen und Korrekturen durch Admin oder Manager zählen beim Besitzer, ohne Hinweis „gebucht von“.
  - K5: Rates pro User und „Übernehmen“ verschieben ein Budget in Betrag, der Dialog zeigt keine Auswirkung aufs Budget.
  - K6: Eine andere Rundung ändert alle Budgets rückwirkend.
  - K9: Ein Timer über das Monatsende zählt ganz im Monat seines Datums.
