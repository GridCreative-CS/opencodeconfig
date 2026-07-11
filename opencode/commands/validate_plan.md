---
description: Verify an implemented plan with evidence; appends a Validation section with a PASS/FAIL verdict.
---

# Validate Plan

`$ARGUMENTS` is the plan path. If empty, use the unique plan in `plans/` with `status: in-progress` whose `branch:` matches the current branch; none or several → stop and ask. Do not infer the plan from commits.

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. Read the plan fully. List what should have changed: files, phases, success criteria, acceptance expectations.
2. Delegate to `@investigator`: confirm the planned code/test changes exist, compare actual vs planned, capture deviations — with `file:line` refs.
3. Run every phase's Automated criteria, then the repo's full test and coverage commands (from the repo `AGENTS.md`). If a command is unknown, report that as a gap — never invent results or numbers.
4. Coverage: report the actual figures against the 80% line AND branch thresholds (BR-COV). If the tooling measures whole-repository coverage rather than new-code coverage, say so explicitly — the standard gates *new code*; do not claim a new-code figure you did not measure.
5. For each frontmatter gate answered *yes*, confirm the plan's checklist item by item: confirmed / not applicable (why) / FAILED.
6. Map every Acceptance expectation to evidence: a test name, a `file:line`, or a Manual verification item. An expectation with no evidence fails the validation.
7. Append to the plan file (Edit, not Write):

```markdown
## Validation — <today>
### Verdict: PASS | FAIL
### Phases
- Phase 1: PASS | FAIL — <evidence>
### Automated checks
- <command>: pass | fail
### Coverage
- line <n>% / branch <n>% (scope: whole-repo | new code) vs 80/80 — met | not met | not measurable: <why>
### Gate checklists
- <gate> — <item>: confirmed | n/a (<why>) | FAILED
### Acceptance expectations → evidence
- <expectation>: <test name | file:line | manual item>
### Deviations
- <planned vs actual, with refs>
### Manual verification (tester handoff)
- [ ] <step>
```

8. Finalise the plan's "## Release note" paragraph to match what was actually built (British English).
9. On PASS set `status: done`; on FAIL leave `status: in-progress` and list exactly what `/implement_plan` must finish.

Be honest about gaps — a FAIL with evidence beats a hollow PASS. Next: `/commit`, then `/prepare_pr`.
