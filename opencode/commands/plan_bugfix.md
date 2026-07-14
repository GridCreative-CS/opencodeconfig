---
description: Mini-plan for a Tier B bug fix on a bugfix/ branch — same approval gate as /create_plan, lighter template, red→green as structure.
---

# Plan Bugfix

`$ARGUMENTS` is the Bug id, the target branch the developer chose (the **oldest affected** branch that receives the fix — fixes flow forward via merge-through, never backward), and the accepted `/debug` report (pasted or a path). Missing id, target branch, or report → stop and ask. Tier A bugs skip this command entirely (manual path per `/debug` — no plan, no plan-like stub).

Today — !`date +%F`

Steps:
1. `git fetch origin` first, then create the branch off the *current* target: `git checkout -b bugfix/<id>-<short-kebab-slug> origin/<target>`; confirm with the `workcheck` tool (`check: "branch"`). A fix branched off a stale target produces avoidable conflicts.
2. Decide the smallest correct fix from the report's root cause. If the fix touches shared code, weigh at least one alternative and record why the chosen one wins.
3. Answer the six gate questions with one line of evidence each (identical to `/create_plan`; `multi-version` is *yes* when the debug report lists more than one branch containing the defect). For each *yes*, extract only that gate's digest section into the plan as `## Gate checklist — <gate>` (security→BR-SEC, third-party→BR-3P, contracts→BR-CON, docs→BR-DOC, multi-version→BR-GIT, new-repo→BR-REPO):
   `bash -c 'sed -n "/^## BR-SEC/,/^## BR-/p" "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
4. Read the worked example, then write `plans/bug-<id>-<slug>.md` via bash quoted heredoc:
   `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/examples/bugfix-walkthrough.md"'`
   Exactly two phases unless justified — the red→green discipline is the structure. Leave no unfilled `<placeholders>`; Evidence lines say `(pending)`:

```markdown
---
work_item: <id>
branch: bugfix/<id>-<slug>
target_branch: <target>
status: draft
gates:
  security: no
  third-party: no
  contracts: no
  docs: no
  multi-version: no
  new-repo: no
---

# Bug <id>: <symptom> — Fix Plan

## Acceptance expectations
> Expected: <the Bug's Expected behaviour, quoted from the work item>

## Fix approach
<smallest correct fix; alternative weighed if shared code is touched>

## What we're NOT doing
<adjacent cleanups deferred — a bug fix does not smuggle refactoring (BR-CODE-8)>

## Phase 1: Failing regression test (red)
Why: proves the test detects the defect (BR-TEST-6).
Depends on: —
- [ ] <test step — test project + name, asserting the Expected behaviour>
### Success criteria
- Automated: <exact test command> — must FAIL before the fix
- Evidence: (pending)
- Manual: <if a red test is impractical: why, and the manual re-test that replaces it>

## Phase 2: Fix (green)
Why: <the smallest correct fix, one line>
Depends on: 1
- [ ] <fix step — file, change>
### Success criteria
- Automated: <the same test command, now passing, plus the suite command>
- Evidence: (pending)
- Manual: —

## Gate answers
- security: <yes|no> — <one line of evidence>
- third-party: <yes|no> — <one line of evidence>
- contracts: <yes|no> — <one line of evidence>
- docs: <yes|no> — <one line of evidence>
- multi-version: <yes|no> — <one line of evidence>
- new-repo: <yes|no> — <one line of evidence>

## Open decisions

## Release note
<one paragraph, British English>

## Deviation log

## Accepted gaps

## Gate overrides
```

5. Self-check with the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`): the only expected failure is `status: draft`; fix anything else now.
6. Commit the plan: `#<id> Add fix plan for <symptom>`.

The same gate applies: `/implement_plan` refuses until the human sets `status: approved` and Open decisions is empty. Implementation order: regression test first, committed red (`#<id> Add failing regression test for <symptom>`), then the fix (green) — separate commits by default because red-then-green *proves* the test detects the defect; collapse only if a red commit would break unrelated CI usage.

Resume: the plan's two phases and checkboxes are the complete state.
Done when: the structured mini-plan is committed and `workcheck` fails only on `status: draft`. Next: human approval → `/implement_plan` → `/validate_plan` → `/commit` → `/prepare_pr`.
