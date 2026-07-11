# Worked example — Feature breakdown (read by /plan_feature)

Epic (ADO): "Rhodium INS should be able to import and present S-100 charts"

## Accepted vertical Feature 10230: "Rhodium INS imports S-100 chart cells from USB media"

Verticality — one line of evidence per answer, never a bare YES:

1. YES — observable via the import dialog (public UI): a tester inserts a USB stick and
   sees the cell appear in the chart catalogue.
2. YES — import alone demonstrates S-100 handling even if every other Feature dies.
3. YES — layers: UI flow, parsing, persistence, catalogue listing all included.

Outcome: navigators can bring S-100 cells aboard without shore support.

## Accepted vertical Feature 10231: "Rhodium INS presents imported S-100 charts on the ECDIS display"

The second vertical — same evidence discipline.

## REJECTED horizontal cut: ~~"S-100 data layer"~~

Fails Q1 (no tester-observable behaviour through any public interface) and Q2 (proves
nothing about the Epic on its own). Its content is distributed into 10230 and 10231.
This is the classic horizontal trap: a layer, not a behaviour.

## PBIs under Feature 10230 (each ≈1 week, one repo, 2–5 plan phases)

1. PBI 10232 "S-100 cell parsing and validation in the chart service"
   contributes: makes any import possible — scope: parsing/validation only —
   acceptance: Given a valid cell When parsed Then it is accepted; Given a corrupt cell
   When parsed Then it is rejected with a diagnostic — depends on: —
2. PBI 10233 "USB import flow calling the chart-service import API"
   contributes: the tester-visible entry point — scope: UI flow + API call, no
   persistence — acceptance: Given inserted media When scanned Then candidate cells are
   listed; import shows progress and errors — depends on: 1
3. PBI 10234 "Imported-cell catalogue persistence and listing"
   contributes: makes the imported cell visible and durable — acceptance: Given an
   imported cell When the system restarts Then the catalogue still lists it — depends on: 2
4. Enabler PBI 10235 "S-100 test-cell fixtures and Reqnroll import scenarios"
   justification (required for every enabler): the Feature's acceptance criteria are
   Given/When/Then over the public interface; these fixtures make them executable.
   An enabler is a PBI of this Feature — never a standalone "infrastructure" Feature.

## Title checks (evidence per title)

- product scope: "Rhodium INS" / "chart service" named — yes.
- work scope: "imports … from USB media" states the work — yes.
- recognisable end: cell visible in catalogue = a demonstrable stop line — yes.
