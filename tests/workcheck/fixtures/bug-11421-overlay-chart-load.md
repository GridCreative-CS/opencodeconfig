---
work_item: 11421
branch: bugfix/11421-overlay-chart-load
target_branch: maintenance/3.0
status: approved
gates:
  security: no
  third-party: no
  contracts: no
  docs: no
  multi-version: yes
  new-repo: no
---

# Bug 11421: chart load fails with radar overlay — Fix Plan

## Acceptance expectations
> Expected: the chart loads with the radar overlay active.

## Fix approach
Null-guard the overlay compositor input (`OverlayCompositor.cs:214`). Alternative (reorder init) rejected: wider blast radius in shared code.

## What we're NOT doing
- No cleanup of adjacent overlay code — a bug fix does not smuggle refactoring.

## Phase 1: Failing regression test (red)
Why: proves the test detects the defect (BR-TEST-6).
Depends on: —
- [ ] Test OverlayChartLoadTests.LoadsWithOverlayEnabled — asserts the chart loads with the overlay active
### Success criteria
- Automated: dotnet test --filter "FullyQualifiedName~OverlayChartLoadTests" — must FAIL before the fix
- Evidence: (pending)
- Manual: —

## Phase 2: Fix (green)
Why: the smallest correct fix for the null reference.
Depends on: 1
- [ ] Null-guard the compositor input — sources/Ecdis/OverlayCompositor.cs
### Success criteria
- Automated: dotnet test --filter "FullyQualifiedName~OverlayChartLoadTests"
- Evidence: (pending)
- Manual: —

## Gate answers
- security: no — rendering path only
- third-party: no — no dependency change
- contracts: no — no message/schema/API change
- docs: no — behaviour restored, not changed
- multi-version: yes — defect on maintenance/3.0, maintenance/3.1, main
- new-repo: no — existing repository

## Gate checklist — multi-version
- [ ] Merge-through: maintenance/3.0 → maintenance/3.1 → main, one PR per merge (BR-GIT-8).

## Open decisions

## Release note
Charts now load correctly when the radar overlay is enabled.

## Deviation log

## Accepted gaps

## Gate overrides
