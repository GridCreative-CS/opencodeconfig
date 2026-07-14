---
work_item: 10233
parent_feature: 10230
branch: pbi/10233-usb-import-flow
target_branch: feature/10230-s100-import
status: approved
gates:
  security: no
  third-party: no
  contracts: no
  docs: yes
  multi-version: no
  new-repo: no
---

# USB import flow calling the chart-service import API — Implementation Plan

## Overview
Adds the tester-visible USB import entry point for Feature 10230.

## Acceptance expectations
- Inserting media lists candidate cells; import shows progress and errors.

## Affected areas and standards
- Chart service import API (`sources/ChartService/Import.cs:42`) — contract UNCHANGED.
- Digest rules in play: BR-TEST-3, BR-DOC-2.

## Current State
- Media detection absent; see `sources/ChartService/Media.cs:10`.

## What we're NOT doing
- No catalogue persistence changes (that is PBI 10234).

## Risks
- USB mock flakiness — mitigated with a fake media provider.

## Acceptance coverage
- Inserting media lists candidate cells → Phase 1 → MediaScannerTests.ListsCandidates
- Import shows progress and errors → Phase 2 → ImportFlowTests.ReportsProgressAndErrors

## Phase 1: Media detection and candidate-cell listing
Why: makes candidate cells visible when media is inserted.
Depends on: —
- [ ] Add MediaScanner — sources/ChartService/MediaScanner.cs
- [ ] Test MediaScannerTests.ListsCandidates — asserts candidate cells are listed
### Success criteria
- Automated: dotnet test --filter "Category=Unit"
- Evidence: (pending)
- Manual: —

## Phase 2: Import invocation with progress and error surfaces
Why: covers the progress-and-errors acceptance expectation.
Depends on: 1
- [ ] Wire the import call — sources/ChartService/ImportFlow.cs
- [ ] Test ImportFlowTests.ReportsProgressAndErrors — asserts progress and corrupt-cell rejection
### Success criteria
- Automated: dotnet test --filter "Category=Unit"
- Evidence: (pending)
- Manual: —

## Gate answers
- security: no — no input handling, authn/authz, crypto, or DB access touched
- third-party: no — no dependency added or upgraded
- contracts: no — import API surface unchanged
- docs: yes — user-visible import flow changes the operator manual
- multi-version: no — behaviour exists only on main
- new-repo: no — existing repository

## Gate checklist — docs
- [ ] Release note drafted (BR-DOC-3).
- [ ] MadCap topic updated under documentation/manual/ (BR-DOC-2).

## Open decisions

## Release note
The USB import flow now lists candidate cells and reports progress and errors during import.

## Deviation log

## Accepted gaps

## Gate overrides
