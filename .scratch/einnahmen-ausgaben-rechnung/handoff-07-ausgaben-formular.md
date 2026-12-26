> Done on 2026-12-26: ticket 07 is resolved, the branch is pushed, the worktree is removed. Nothing left to do here.

# Handoff: Wayfinder session on ticket 07 (expense form prototype)

Written 2026-12-24. Continues the wayfinder "Work through the map" session started 2026-12-21.

## Context

- Skill: `wayfinder` (`/Users/at059394/.agents/skills/wayfinder/SKILL.md`), mode "Work through the map". Tracker: local-markdown.
- Map: `.scratch/einnahmen-ausgaben-rechnung/map.md` (destination: implementable spec for an Austrian Einnahmen-Ausgaben-Rechnung in Dreck). Read the map first, not every ticket.
- Ticket being worked: [Prototyp: Formular für Ausgaben und Einnahmen](issues/07-ausgaben-formular-prototyp.md), type `wayfinder:prototype` (HITL). Claimed: `Assignee: Julian Handl`. Status still `open`.
- Only one ticket per session: do not resolve any other ticket.
- Project rules: `AGENTS.md` (delegate code to Sonnet sub-agents; be terse; German domain terms per `GLOSSARY.md`).

## What is done

1. The user decided the open design questions before the build:
   - **Calculation rule (a):** a Brutto/Netto toggle decides which field is editable; the other one is computed from the rate. The tax amount is computed until the user edits it by hand; then it stays fixed, with a "zurücksetzen" (reset) link.
   - **Einnahmen:** no separate prototype; only an Ausgabe/Einnahme switch (Einnahme = no Betrieblicher Anteil, Abzugsfähigkeit, Project, Billable or Anlagegut).
   - **Location:** `packages/frontend/src/features/expenses/prototype/`; `ExpensesPage` renders the prototype while `?variant` is set.
2. A Sonnet sub-agent built the UI prototype (three variants, fake `assess` with ~400 ms delay, no persistence):
   - Worktree: `/Users/at059394/pvt/dreck-proto-ausgaben`, branch `prototype/ausgaben-formular` (based on `ea-rechnung`), commit `032c377`. **Not pushed** (the skill says push the throwaway branch; ask the user or push when closing).
   - A: one panel with progressive disclosure. B: receipt first, two columns, "Weitere Position aus diesem Beleg". C: receipt header with positions as table rows that open into details.
   - Switcher at the bottom: `?variant=A|B|C`, `?scenario=none|at|at-ku`, `?kind=expense|income`; arrow keys ← → cycle the variant.
   - Typecheck and biome pass. Playwright checked the amounts, the Reverse Charge error with its fix, the save block and adding a position in B.
   - **Not checked in a browser:** GWG fix, Anlagegut section, file upload/preview, duplicate warning.
3. The assets link is already in ticket 07 (section `## Assets`).
4. The dev server was restarted on 2026-12-21. It may not be running anymore; check it first:
   - Start: `cd /Users/at059394/pvt/dreck-proto-ausgaben && bun run dev:seed` (frontend :5173, backend :3000, log in the terminal or `/tmp/proto-ausgaben-dev.log`).
   - Login password: value of `$DRECK_SECRET` (set in the user's shell).
   - URL: http://localhost:5173/expenses?variant=A&scenario=at
   - Stop: `pkill -f dreck-proto-ausgaben`

## Choices the sub-agent made on its own (the user has to confirm these)

- In B and C, all positions of one receipt share the payment date; in C they also share the description.
- Required fields that are empty are only reported on save; while typing, only rule violations show.
- For a Kleinunternehmer, the deductible amount = gross × share × Abzugsfähigkeit (**needs a tax check**).
- Choosing the Anlagegut category switches the Anlagegut toggle on automatically.
- Useful life is guessed from keywords in the name (laptop 3, car 8, furniture 10, otherwise 5).
- Half-year AfA applies when the asset is first used from July.
- Degressive AfA defaults to 30 % (maximum).
- An Anlagegut at ≤ 1.000 € net shows a warning suggesting GWG.
- "Billable without Project" is an error, and its fix unticks Billable.
- The Bewirtung warning only appears once Abzugsfähigkeit is changed away from 50 %.
- The receipt number is always fake (`JJ-MM-007`).

## Open: what is still needed from the user

The user has not answered yet. Ask:

1. Which variant wins, or which parts should be combined (e.g. A for single expenses, C rows for receipts with several positions)?
2. Should all positions of one receipt share one payment date (and description)? (Ticket 03 already uses the earliest payment date for the receipt number.)
3. Required fields only on save, rule violations live: OK?
4. Confirm or correct the choices above, especially the Kleinunternehmer deductible amount.

## Next steps after the answers

1. Write `## Answer` in ticket 07 (decided on …): the winning variant, the calculation rule (a), how issues, fix buttons and the "wird geprüft" (re-checking) state look, `none` and Kleinunternehmer views, receipts with several positions, and which fake rules count as decisions (the rest are for implementation). Link the branch and commit as the primary source.
2. Ticket 07: set `Status: resolved`.
3. Map `Decisions so far`: one line for ticket 07 with a link and gist (style of the existing lines).
4. Fog/new tickets: check whether answers make items under "Not yet specified" specifiable. Candidates: "Zahlungsdetails von Einnahmen" (income payment details), and a possible tax check of the Kleinunternehmer deductible amount, as a research ticket if unclear. Create new tickets as `issues/NN-*.md` in the existing format (Label, Type, Status, Blocked by, Map, `## Question`), then wire blocking.
5. Push the branch `prototype/ausgaben-formular` (no PR, never merge). Ask whether the worktree should be removed (`git worktree remove ../dreck-proto-ausgaben`).
6. Nothing from the prototype goes into `ea-rechnung`/`main`: the map is in planning mode; implementation comes later.

## Still free in the frontier afterwards (for later sessions)

- [Migration bestehender Ausgaben und bezahlter Rechnungen](issues/08-migration-bestand.md) (grilling)
- [Aufbewahrung, Löschen und Änderungsprotokoll](issues/10-aufbewahrung-loeschen-protokoll.md) (grilling)
