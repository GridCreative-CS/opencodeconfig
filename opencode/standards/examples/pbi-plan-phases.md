# Worked example — plan phases in the v2 Task shape (read by /create_plan)

From `plans/pbi-10233-usb-import-flow.md` (PBI 10233, Feature 10230; gates `docs: yes`).
Every phase names behaviour, carries its own tests (tests-with-behaviour is the
default), and ends in a runnable state.

## Phase 1: Media detection and candidate-cell listing
Why: covers "inserting media lists candidate cells" (acceptance expectation 1).
Depends on: —
- [ ] Add MediaScanner with cell-candidate filtering — sources/ChartService/MediaScanner.cs
- [ ] Test MediaScannerTests.ListsCandidates — asserts candidate cells are listed for valid media
### Success criteria
- Automated: dotnet test --filter "Category=Unit"
- Evidence: (pending)
- Manual: —

## Phase 2: Import invocation with progress and error surfaces
Why: covers "import shows progress and errors" (acceptance expectation 2).
Depends on: 1
- [ ] Wire the import call with progress callbacks — sources/ChartService/ImportFlow.cs
- [ ] Test ImportFlowTests.ReportsProgressAndErrors — asserts progress events and corrupt-cell rejection
### Success criteria
- Automated: dotnet test --filter "Category=Unit"
- Evidence: (pending)
- Manual: —

## Phase 3: Reqnroll scenario "importing a valid cell shows it in the catalogue"
Why: deliberate separate application-test phase — the scenario spans Phases 1–2
end-to-end and could not run before both exist (the stated reason T3 requires).
Depends on: 2
- [ ] Scenario + steps — ApplicationTests/Features/UsbImport.feature
### Success criteria
- Automated: dotnet test ApplicationTests
- Evidence: (pending)
- Manual: visual check of the progress dialog

## REJECTED phase (do not write phases like this)

    ## Phase 2: Implement the service
    - [ ] Implement the service
    ### Success criteria
    - Automated: run the tests

Rejected because: the title is a bare activity, not behaviour (rule T1); the step names
no file, component, or test (T2); it carries no test step (T3); "run the tests" is not
an exact command. The corrected version is Phase 2 above.

## Matching Acceptance coverage section (built at plan time)

    ## Acceptance coverage
    - Inserting media lists candidate cells → Phase 1 → MediaScannerTests.ListsCandidates
    - Import shows progress and errors → Phase 2 → ImportFlowTests.ReportsProgressAndErrors
