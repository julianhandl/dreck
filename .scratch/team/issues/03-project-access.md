# Projektzugriff

Label: wayfinder:grilling
Type: grilling
Status: resolved
Assignee: Julian Handl
Parent: [Team-Setup](../map.md)

## Question

Wer sieht welche Projects? Gibt es eine Zuordnung User ↔ Project (und wie heißt sie im GLOSSARY), sehen Members nur zugeordnete Projects, und bezieht sich ein Manager auf alle oder nur auf zugeordnete Projects? Was passiert mit Customers, Tasks und Time Entries eines Projects, auf das ein User keinen Zugriff (mehr) hat?

## Answer

- **Assignment** (GLOSSARY): Zuordnung eines Members zu einem Project. Pro Member wählt ein Admin oder Manager „Alle Projects" oder „Ausgewählte Projects" mit einer Liste. Heute hat `projects` (`packages/backend/src/features/projects/projects.table.ts`) keinen Bezug zu Usern; die Zuordnung ist neu.
- **Nur Members sind gebunden.** Admin und Manager sehen immer alle Projects, es gibt für sie keine Assignment. Ein Solo-User ist Admin und merkt nichts davon.
- **Anlegen:** Die Wahl „Alle / Ausgewählte" steht im Formular „User anlegen", vorausgewählt „Alle Projects".
- **Pflege nur am User** im Team-Tab: Schalter „Alle / Ausgewählte", darunter Checkbox-Liste der Projects gruppiert nach Customer. Keine zweite Stelle am Project.
- **Sichtbarkeit:** Ein Member mit „Ausgewählte" sieht nur Customers mit mindestens einem sichtbaren Project, nur diese Projects und alle ihre Tasks. Fremde existieren für ihn nicht, auch nicht in Filtern, Reports oder Suchfeldern. API liefert für fremde Projects `404`, nicht `403`.
- **Zugriff verloren** (Assignment entfernt oder Wechsel auf „Ausgewählte"): eigene Time Entries und Ausgaben dort bleiben lesbar, sind aber gesperrt; keine neuen Buchungen; ein laufender Timer auf dem Project stoppt; die Stunden bleiben im eigenen Report.
- **Archivieren** ändert keine Assignments; nach dem Reaktivieren sehen es dieselben Members wieder.
- **Geld und Budget innerhalb sichtbarer Projects** gehören zu [Rechte je Role](04-permissions-matrix.md): granulare Schalter, global für alle Members, nicht pro User. Admin und Manager sehen alles; wer mehr sehen muss, wird Manager.
