---
description: Investigate a bug read-only; produce a report shaped for the Azure DevOps Bug work item.
---

# Debug

`$ARGUMENTS` describes the problem — ideally the Bug id plus expected vs actual behaviour and affected version(s), pasted from the work item. Expected behaviour or affected version missing → ask before investigating; never invent either.

State:
- Status — !`git status`
- Branch — !`git branch --show-current`
- Recent commits — !`git log --oneline -10`

Steps:
1. If a file path is given, read it fully. Restate Expected vs Actual precisely — the pair must be falsifiable (a test could assert it).
2. Delegate to `@investigator` in one brief: find the relevant logs and error/stack traces, check recent changes (`git diff`) against the symptom, and inspect the code path and data/config state involved. Findings with `file:line` refs.
3. Branch impact: if a culprit commit is identifiable, `git branch -a --contains <sha>`; otherwise check whether the defective code exists on `main` and each `maintenance/*` (e.g. `git grep <pattern> <branch>`). Derived from git, never assumed.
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
- <main / maintenance/x.y — from git>
### Blast radius
- <other code paths sharing the defect>
### Suggested tier
- A (trivial: root cause certain, fix local and small — fix directly with a regression test)
- B (normal — /plan_bugfix)
```

Read-only — do not edit files. Flag anything outside reach (browser console, hardware, external services) for the user to check. The report is shaped to paste into the Bug work item; one Bug per affected product version (or one maintenance cycle, per team decision). Findings worth keeping beyond this bug go to `research/` as usual, committed on the bugfix branch once it exists.

Next: the developer records the tier and picks the target branch — the oldest affected branch that gets the fix; fixes flow forward via merge-through, never backward.
