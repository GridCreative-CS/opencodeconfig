# Worked example — Tier B bugfix mini-plan (read by /plan_bugfix)

Bug 11421 (pasted): "ECDIS4500: chart cannot be loaded when the radar overlay is
enabled" — expected: chart loads with overlay active; actual: null-reference on load;
affected: 3.0 and 3.1. `/debug` traced the root cause to `OverlayCompositor.cs:214` and
listed `maintenance/3.0`, `maintenance/3.1`, `main` as affected (from git).

Developer decisions recorded before planning: Tier B; target `maintenance/3.0` (oldest
affected — fixes flow forward via merge-through). Branch: `bugfix/11421-overlay-chart-load`
off `origin/maintenance/3.0`. One Bug per affected version: 11422 tracks the 3.1 line.

The mini-plan (`plans/bug-11421-overlay-chart-load.md`) uses exactly two phases — the
red→green discipline is the structure, not prose:

## Acceptance expectations
> Expected: the chart loads with the radar overlay active. (quoted from Bug 11421)

## Phase 1: Failing regression test (red)
Why: proves the test detects the defect (BR-TEST-6).
Depends on: —
- [ ] Test OverlayChartLoadTests.LoadsWithOverlayEnabled — asserts the chart loads with the overlay active
### Success criteria
- Automated: dotnet test --filter "FullyQualifiedName~OverlayChartLoadTests" — must FAIL before the fix
- Evidence: (pending)
- Manual: —

## Phase 2: Fix (green)
Why: the smallest correct fix for the null reference at OverlayCompositor.cs:214.
Depends on: 1
- [ ] Null-guard the compositor input — sources/Ecdis/OverlayCompositor.cs
### Success criteria
- Automated: dotnet test --filter "FullyQualifiedName~OverlayChartLoadTests"
- Evidence: (pending)
- Manual: —

Gate answers: `multi-version: yes` — the debug report lists three branches, so the plan
carries `## Gate checklist — multi-version` with the merge-through items (BR-GIT-8).

How it plays out: human approves → `/implement_plan` commits the red test
(`#11421 Add failing regression test for chart load with radar overlay`), then the fix
(green) as a separate commit — red-then-green *proves* the test detects the defect.
"What we're NOT doing" defers the adjacent cleanup (no smuggled refactoring,
BR-CODE-8). `/validate_plan` verifies red→green evidence and the full suite; the PR
targets `maintenance/3.0` with the merge-through checklist pasted into the work item
with a named owner.
