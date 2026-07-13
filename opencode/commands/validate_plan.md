---
description: Adversarial, evidence-based verification of an implemented plan; appends a Validation section with a PASS / PASS WITH FOLLOW-UP / FAIL verdict.
---

# Validate Plan

`$ARGUMENTS` is the plan path. If empty, use the unique plan in `plans/` with `status: in-progress` whose `branch:` matches the current branch; none or several → stop and ask. Do not infer the plan from commits. Run this in a fresh session — the plan plus the repo is everything you need. Validation never fixes code; it reports. Asked to "just mark it done" → refuse; verdicts come only from evidence.

Your framing is adversarial: hunt for what is missing or weak. A FAIL with evidence beats a hollow PASS. **A check you could not run is a missing check, and a missing check is never a PASS.**

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. Read the plan fully. List what should have changed: files, phases, success criteria, acceptance expectations.
2. Delegate to `@investigator` (AGENTS.md brief shape): confirm the planned code/test changes exist, compare actual vs planned, capture deviations — with `file:line` refs. Spot-check 2 citations.
3. Delegate the full test suite and coverage run to `@investigator` with a run-brief; require back: command, exit code, totals, failing test names, artifact paths, and the final summary line quoted verbatim. Narrow re-runs may stay in-session with quiet flags. Commands come from the repo `AGENTS.md`; if a command is unknown, that check is missing → the verdict cannot be PASS. Never invent results or numbers.
4. Coverage: report the actual figures against the 80% line AND branch thresholds (BR-COV). If the tooling measures whole-repository coverage rather than new-code coverage, say so explicitly — the standard gates *new code*; do not claim a new-code figure you did not measure.
5. Re-examine all six gate answers against the actual diff — one line each. A wrongly-`no` gate → verdict FAIL; flip the gate in the frontmatter and Gate answers, and add the missing `## Gate checklist — <gate>` section (digest sed extract).
6. For each gate answered *yes*, confirm the plan's checklist item by item: confirmed / not applicable (why) / FAILED.
7. Map every Acceptance expectation to evidence, and for each cited test answer the revert question: would this test fail if the change were reverted — what behaviour does it assert? A no/unclear answer means the expectation is unevidenced (construct-and-assert-not-null and call-and-assert-no-throw are not evidence, BR-CODE-9).
8. Append to the plan file (Edit, not Write) — a new section each run; the pr-gate reads the **last** one; never edit an earlier Validation section. Verdict is exactly one of the three tokens; fill every line (no `<placeholders>` — the pr-gate scans for them); ≤60 lines:

```markdown
## Validation — <today>
### Verdict: <exactly one of: PASS / PASS WITH FOLLOW-UP / FAIL>
### Checks run
- <command> — exit <n> — "<final summary line, quoted verbatim>"
### Phases
- Phase 1: PASS — <evidence> (or FAIL — <what is missing>)
### Coverage
- line <n>% / branch <n>% (scope: whole-repo | new code) vs 80/80 — met | not met | not measurable: <why>
### Gate re-examination
- security: <yes|no> — confirmed against diff: <one line>   (all six gates)
### Gate checklists
- <gate> — <item>: confirmed | n/a (<why>) | FAILED
### Acceptance expectations → evidence
- <expectation>: <test name | file:line | manual item> — reverts red because it asserts <behaviour>
### Deviations
- <planned vs actual, refs — or "none">
### Follow-ups
- <gap> — owner: <who> — work item: <id, or "(to create in ADO)">
### Manual verification (tester handoff)
- [ ] <step — expected observation>
```

   Verdict meanings: PASS — every required check run and green, every expectation evidenced (revert answers included), all six gates re-confirmed, yes-gate checklists confirmed. PASS WITH FOLLOW-UP — acceptance behaviour proven; only non-blocking gaps remain, each listed under Follow-ups with an owner (note: `/prepare_pr` requires real work-item ids there — "(to create in ADO)" must be replaced before the PR). FAIL — any required check failed **or was not run**, any expectation unevidenced, or any material deviation. Omit the Follow-ups section entirely unless the verdict is PASS WITH FOLLOW-UP.
9. Finalise the plan's "## Release note" paragraph to match what was actually built (British English).
10. On PASS or PASS WITH FOLLOW-UP set `status: done`; on FAIL leave `status: in-progress` and list exactly what `/implement_plan` must finish. Commit the plan update (`#<id> Add validation — <verdict>`) — respecting `commit_mode` from the repo `AGENTS.md` (default `human` when the key is absent): in `human` mode, stage the plan file and print the ready `git commit -m` command for the human to run; in `model` mode, execute the commit.

Done when: the Validation section is appended with a single-token verdict and quoted evidence, status is set accordingly, and the update is committed. Next: PASS/PWFU → `/commit` then `/prepare_pr`; FAIL → `/implement_plan` with the printed finish-list.
