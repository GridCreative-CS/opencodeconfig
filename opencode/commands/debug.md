---
description: Investigate a bug read-only; produce a report shaped for the Azure DevOps Bug work item.
---

# Debug

`$ARGUMENTS` describes the problem — ideally the Bug id plus expected vs actual behaviour and affected version(s), pasted from the work item. Expected behaviour or affected version missing → ask before investigating; never invent either. Read-only: asked to fix during /debug → decline and point to the tier paths below.

State:
- Status — !`git status`
- Branch — !`git branch --show-current`
- Recent commits — !`git log --oneline -10`

Steps:
1. If a file path is given, read it fully. Restate Expected vs Actual precisely — the pair must be falsifiable (a test could assert it).
2. Delegate to `@investigator` in one brief (AGENTS.md brief shape): find the relevant logs and error/stack traces, check recent changes (`git diff`) against the symptom, and inspect the code path and data/config state involved. Findings with `file:line` refs; spot-check 2 citations before relying on them.
3. `git fetch origin` first — stale local refs give a wrong branch-impact list. Then: if a culprit commit is identifiable, `git branch -a --contains <sha>`; otherwise check whether the defective code exists on `main` and each `maintenance/*` (e.g. `git grep <pattern> origin/<branch>`). Derived from git, never assumed.
4. Report:

```markdown
## Bug report — #<id, or "no id yet">
### Expected
### Actual
### Reproduction / evidence
- <error / log line / red-test sketch, with refs>
### Root cause
<traced explanation backed by cited code — or "not established"; never guess>
### Affected code
- `file:line`
### Branches containing the defect
- <main / maintenance/x.y — from freshly fetched git>
### Blast radius
- <other code paths sharing the defect>
### Suggested tier
- A (trivial: root cause certain, fix local and small — manual path below)
- B (normal — /plan_bugfix)
```

5. When suggesting Tier A, also print this skeleton and the manual path. Tier A has **no plan by design** — `/validate_plan` and `/prepare_pr` do not apply; `/commit` still applies (id from the branch). The developer: branches `bugfix/<id>-<slug>` off the oldest affected branch, writes the regression test red, fixes to green, runs the suite, fills this note, and pastes it into the Bug **and** the manually created PR:

```markdown
## Tier A fix evidence — Bug <id>
- Fix: <file:line — one-line summary>
- Regression test: <name> — red at <pre-fix sha>: "<quoted failure>" → green: "<quoted pass>"
- Full suite: <command> — "<final summary line>"
- Coverage: <figures, or not measured — why>
- Release note: <one paragraph, British English>
```

Flag anything outside reach (browser console, hardware, external services) for the user to check. The report is shaped to paste into the Bug work item; one Bug per affected product version (or one maintenance cycle, per team decision). Findings worth keeping beyond this bug go to `research/` as usual, committed on the bugfix branch once it exists.

Done when: the report is emitted (root cause traced or honestly "not established"), branch impact is git-derived, a tier is suggested, and the Tier A skeleton is printed when applicable. Next: the developer records the tier and picks the target branch — the oldest affected branch that gets the fix; fixes flow forward via merge-through, never backward. Tier B → `/plan_bugfix <id> <target> <report>`.
