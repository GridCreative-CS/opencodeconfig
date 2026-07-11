---
description: Emit paste-ready Azure DevOps PR content for the current branch; refuses without a validation PASS.
---

# Prepare PR

`$ARGUMENTS` is empty for a PBI/bugfix PR from the current branch's plan, or `feature <feature-id>` for a feature→main/maintenance PR. There is no ADO access — everything below is session output; the developer creates and completes the PR in ADO.

Branch — !`git branch --show-current`

## PBI / bugfix PR (default)

1. Read the plan for the current branch. Run the `workcheck` tool (`check: "pr-gate"`, `plan: <path>`): the Validation section must exist with `Verdict: PASS` — or the developer explicitly accepted a documented gap, which is then quoted in the output. Otherwise refuse and point to `/validate_plan`.
2. `git status` — branch pushed, working tree clean; if not, say exactly what is missing.
3. Emit:

```markdown
### PR: <branch> → <target_branch>
**Title:** #<id> <work-item title>
**Description:**
- What & why: <from the plan's Overview and phases>
- How to test: <so the reviewer can run a small test — the Review Guidelines expect one>
- Validation evidence: <verdict, suite result, coverage figures, gate checklist summary>
- Release note: <the plan's finalised paragraph — paste into the work item as well>
**Reminders:**
- Link work item #<id> (not automatic in ADO).
- Policy: PBI→feature = 1 developer reviewer (**the code review happens here**); bugfix→main/maintenance = 1 developer first, **then** the tester.
- <if gates.multi-version is yes> Merge-through checklist — paste into the work item and name an owner (may be someone else; the obligation must stay visible):
  - [ ] maintenance/<x.y> → <next> → … → main — one PR per merge, build validation runs; forced completion allowed by those with permissions (code already reviewed); manual retest recommended for complex merges.
### Board update (reporting convenience — the committed plan stays the Task record)
- <one line per phase: name — done>
```

## Feature PR (`feature <id>`)

1. Collect every `plans/pbi-*.md` with `parent_feature: <id>`. All must be `status: done` — list any that are not, and stop.
2. Compile release notes: copy each plan's Release note paragraph to `documentation/release-notes/<version>/pbi-<pbi-id>.md`. `<version>` comes from the `version:` line in the repo's `AGENTS.md` — ask if it is missing there. Create the directory if needed.
3. Run the application-test suite and coverage on the feature branch (commands from the repo `AGENTS.md`); note Doxygen status if the pipeline enforces it. Report actual results — never assumed ones.
4. Emit the feature verification report:
   - each Feature acceptance criterion → Reqnroll scenario / test name / listed user test;
   - aggregated Manual verification list from all child plans (the tester's handoff);
   - full suite + coverage status;
   - MadCap topics updated under `documentation/manual/` — list which, or flag as missing;
   - title `#<id> <feature title>`;
   - policy reminder: 1 developer (sanity check of the diff — **no code review here**, that happened at the PBI PRs) + 1 tester (user tests, or informed sign-off when none apply); resolve merge conflicts with main **before** involving the tester (fresh PBI branch pulling main into the feature branch);
   - instruction: paste the report into the PR **and attach it to the Feature work item** (audit trail); delete the feature branch manually after completion.
