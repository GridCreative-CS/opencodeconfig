---
description: Emit paste-ready Azure DevOps PR content for the current branch; hard-gated on validation evidence (workcheck pr-gate / feature-gate).
---

# Prepare PR

`$ARGUMENTS` is empty for a PBI/bugfix PR from the current branch's plan, `--accept-gap "<justification>"` to record and pass a documented gap, or `feature <feature-id>` for a feature→main/maintenance PR. There is no ADO access — everything below is session output; the developer creates and completes the PR in ADO.

Branch — !`git branch --show-current`

## PBI / bugfix PR (default)

1. Locate the plan for the current branch (`branch:` frontmatter). No plan and the branch is `bugfix/*` → refuse with: "Tier A has no plan by design; prepare the PR manually with the Tier A evidence note from `/debug` — see the README's Tier A path." No plan on any other branch → stop and ask.
2. Run the `workcheck` tool (`check: "pr-gate"`, `plan: <path>`). It reads the **last** Validation section and passes only on an anchored `Verdict: PASS`, a `PASS WITH FOLLOW-UP` whose follow-ups all carry real work-item ids, or a `FAIL` covered by a dated accepted-gap entry. Its verdict is final — there is no talking past a FAIL:
   - FAIL without `--accept-gap` → refuse; point to `/validate_plan` (or to creating the follow-up work items).
   - With `--accept-gap "<justification>"` (empty justification → refuse): append the entry below to the plan's `## Accepted gaps`, commit it (`#<id> Record accepted gap`), then re-run the tool and proceed only on its PASS:

```markdown
- date: <today> — check: <the failing workcheck line> — justification: <text>
  — accepted-by: <name/role, or "developer in session"> — follow-up: <work item, or (none)>
```

3. `git status` — branch pushed, working tree clean; if not, say exactly what is missing.
4. Emit:

```markdown
### PR: <branch> → <target_branch>
**Title:** #<id> <work-item title>
**Description:**
- What & why: <from the plan's Overview and phases>
- How to test: <so the reviewer can run a small test — the Review Guidelines expect one>
- Validation evidence: <verdict token; each Checks-run line with its quoted summary; coverage figures with scope; gate checklist summary; accepted gaps if any>
- Release note: <the plan's finalised paragraph — paste into the work item as well>
**Reminders:**
- Link work item #<id> (not automatic in ADO).
- Policy: PBI→feature = 1 developer reviewer (**the code review happens here**); bugfix→main/maintenance = 1 developer first, **then** the tester.
- <if gates.multi-version is yes> Merge-through checklist — paste into the work item and name an owner (may be someone else; the obligation must stay visible):
  - [ ] maintenance/<x.y> → <next> → … → main — one PR per merge, build validation runs; forced completion allowed by those with permissions (code already reviewed); manual retest recommended for complex merges.
### Board update (reporting convenience — the committed plan stays the Task record)
- <one line per phase: name — done>
```

Done when: the gate passed genuinely (or via a recorded accepted gap) and the PR content is emitted. Next: the developer creates the PR; a reviewer runs `/review_pr <branch>` in a fresh session.

## Feature PR (`feature <id>`)

1. Load the Feature acceptance criteria and child PBI ids from the "Adopted Feature decomposition" record in the Feature research doc (`research/*feature-<id>*`). Record missing or stale → ask the developer to paste the criteria and child ids from ADO (fallback, not the norm). Neither available → stop; **never reconstruct criteria or the child list from memory**.
2. Ask the developer to confirm the child-id list matches ADO, then run the `workcheck` tool (`check: "feature-gate"`, `feature: <id>`, `children: "<ids>"`, `version: <from the repo AGENTS.md — ask if missing>`). It verifies per child: plan exists with matching `parent_feature`, `status: done`, last verdict PASS/PWFU, release-note file present — and flags plans claiming this feature that are missing from the list. FAIL → stop and print the failing lines; finish the children first.
3. Compile release notes: copy each plan's Release note paragraph to `documentation/release-notes/<version>/pbi-<pbi-id>.md`. Create the directory if needed; commit.
4. Run the application-test suite and coverage on the feature branch via an `@investigator` run-brief (commands from the repo `AGENTS.md`); note Doxygen status if the pipeline enforces it. Report actual results — never assumed ones.
5. Emit the feature verification report:
   - each Feature acceptance criterion (from step 1, never memory) → Reqnroll scenario / test name / listed user test;
   - aggregated Manual verification list from all child plans (the tester's handoff);
   - full suite + coverage status, quoted;
   - MadCap topics updated under `documentation/manual/` — list which, or flag as missing;
   - title `#<id> <feature title>`;
   - policy reminder: 1 developer (sanity check of the diff — **no code review here**, that happened at the PBI PRs) + 1 tester (user tests, or informed sign-off when none apply); resolve merge conflicts with main **before** involving the tester (fresh PBI branch pulling main into the feature branch);
   - instruction: paste the report into the PR **and attach it to the Feature work item** (audit trail); delete the feature branch manually after completion.

Resume: stateless — the decomposition record, child plans, and release-note files reconstruct everything in a fresh session.
Done when: feature-gate PASS, release notes in place, and the report emitted with a complete criterion→evidence map.
