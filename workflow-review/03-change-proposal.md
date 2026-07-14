# Change Proposal — Mapping the Target Workflow onto the Existing Qwen/OpenCode Config

**Date:** 2026-07-10
**Status:** **Approved and applied 2026-07-11.** Open questions decided per the recommendations recorded in §10; one amendment during implementation (see §3.1: an `AGENTS.md` "Working style" section, added at the author's request).
**Builds on:** `workflow-review/01-current-state-audit.md` and `workflow-review/02-target-workflow.md` (including all author answers recorded in both §9/§12).

---

## 1. Change summary

The existing research → plan → implement → validate → commit loop is kept as the skeleton; it is extended, not replaced. The smallest coherent change set is:

1. **Every existing command survives under its own name except `/local_review`** (confirmed GitHub-era leftover — audit §9 Q3). Its useful mechanic (worktree checkout) is merged into the new `/review_pr`.
2. **Plans become PBI-scoped work-item artifacts.** `plans/<date>-<slug>.md` becomes `plans/pbi-<id>-<slug>.md` with machine-checkable frontmatter (`work_item`, `parent_feature`, `branch`, `target_branch`, `status`, `gates`). A plan's phases *are* the PBI's Tasks (target §7.4). Research and plans are committed to the product repo (audit §9 Q1).
3. **The plan-review gate grows teeth.** `/implement_plan` refuses while `status ≠ approved` or "Open decisions" is non-empty; `--force "<justification>"` proceeds but appends a permanent record to the plan (audit §9 Q2).
4. **Deterministic rules become code.** A new dependency-free tool `tools/workcheck.ts` (same convention as `tools/list.ts`) validates branch names, `#00000` commit prefixes, plan frontmatter/gate state, and validation verdicts — a weak model follows a failing check more reliably than prose (target principle 6; open question 9 decided in favour of the tool).
5. **Five new commands** cover what no existing file can: `/plan_feature` (Feature → PBI breakdown, verticality test), `/plan_bugfix` (Tier B mini-plan), `/prepare_pr` (paste-ready ADO PR content, PBI and feature modes), `/review_pr` (reviewer-side, requested "now" — target §12 Q5), `/bootstrap_repo` (greenfield scaffold).
6. **One binding-rules digest** (`opencode/standards/binding-rules.md`) distils the enforceable subset of the wiki standards, with stable rule ids and wiki provenance per section (audit §9 Q6; drift detection deferred per target §12 Q7).
7. **The model-pinning gotcha is fixed** by removing `model:` from the three subagent frontmatters so they inherit the session model — delegation stops breaking when the Spark serves the 27B (target §12 Q10; must be verified at migration, see §10).
8. **The stale `AGENTS.md` "there is no `list` tool" paragraph is reconciled** with `tools/list.ts` (audit §9 Q4), and `AGENTS.md` gains one short work-item-discipline section.

Everything context-engineering-related is untouched: the three read-only subagents' remits and permissions, the >3-reads/>2-greps delegation rule, Edit-over-Write, heredoc-for-config, research-describes-never-proposes, honest-reporting rules, atomic commits, no AI attribution.

### Detection coverage required by the brief

| Must detect | Where it is detected |
| --- | --- |
| Horizontal Features | `/plan_feature` step 3 — three-question verticality test; a NO stops the breakdown and proposes a vertical re-cut |
| PBIs with no clear Feature contribution | `/plan_feature` step 4 — every PBI carries a one-line "contributes:" statement; enablers require a justification tying them to observable behaviour |
| Tasks that introduce new scope | `/implement_plan` mismatch rule — new functional scope demotes the plan to `draft` and stops; `/review_pr` scope check flags diff content beyond the plan |
| Uncovered functional requirements | `/validate_plan` step 6 — every acceptance expectation must map to a test, a `file:line`, or a manual item; `/prepare_pr feature` maps every Feature criterion to evidence |
| Features without integrated verification | `/prepare_pr feature` refuses unless all child plans are `status: done`, and requires the criterion→evidence map + green application-test suite |
| Implementation contradicting requirements/architecture | `/implement_plan` Expected/Found mismatch rule with mechanical consequence (demote + stop); digest citation rule (claims cite BR-ids / `file:line` / work-item ids) |
| Standards that cannot be met | Plan "Open decisions" + gate checklists marked `FAILED`; `/validate_plan` reports coverage as "not measurable" rather than inventing figures; waivers routed to TPM + Decision Log (BR-COV-4) |

---

## 2. File impact matrix

| # | File | Current responsibility | Disposition | Proposed responsibility | Backward compatible |
| --- | --- | --- | --- | --- | --- |
| 1 | `opencode/opencode.json` | Providers, model, permissions | **Retained unchanged** | Same | — |
| 2 | `opencode/tui.json` | Theme | **Retained unchanged** | Same | — |
| 3 | `opencode/tools/list.ts` | Satisfies phantom `list` calls | **Retained unchanged** | Same | — |
| 4 | `opencode/AGENTS.md` | Global session rules (delegation, Edit-over-Write, heredocs) | **Updated** | Same + reconciled `list` paragraph + short work-item discipline section | Yes |
| 5 | `opencode/agents/investigator.md` | Read-only exploration subagent | **Updated** (1 line) | Same, model inherited instead of pinned | Yes\* |
| 6 | `opencode/agents/architect.md` | Cross-service concept mapping | **Updated** (1 line) | Same, model inherited | Yes\* |
| 7 | `opencode/agents/boundaries.md` | Service-boundary analysis | **Updated** (1 line) | Same, model inherited | Yes\* |
| 8 | `opencode/commands/research_codebase.md` | Factual codebase research → `research/` | **Updated** (minor) | Same + optional work-item id in filename/frontmatter | Yes |
| 9 | `opencode/commands/create_plan.md` | Generic task → phased plan | **Replaced (same file)** | One PBI → phased plan with frontmatter + gates, on a `pbi/` branch | No — legacy date-slug plans need a one-time frontmatter retrofit (§9) |
| 10 | `opencode/commands/implement_plan.md` | Execute plan phases | **Replaced (same file)** | Same + enforced plan gate, branch check, `--force` audit trail, mismatch-demotion rule | No — refuses un-gated plans by design |
| 11 | `opencode/commands/validate_plan.md` | Verify plan, report | **Replaced (same file)** | Evidence-based PASS/FAIL appended to the plan; coverage vs 80/80; tester handoff; removes infer-from-commits fallback | Mostly — explicit path still works |
| 12 | `opencode/commands/commit.md` | Atomic commits, no attribution | **Updated** | Same + mandatory `#00000` prefix derived from plan/branch | No — refuses commits without a derivable id (intended: the standard requires it) |
| 13 | `opencode/commands/debug.md` | Read-only root-cause investigation | **Updated** | Same + Bug-work-item-shaped report, branch-impact analysis, tier suggestion | Yes |
| 14 | `opencode/commands/local_review.md` | GitHub fork worktree checkout | **Removed** (merged) | Worktree mechanic lives on inside `/review_pr` | n/a — confirmed leftover |
| 15 | `opencode/commands/plan_feature.md` | — | **New** | Feature → vertical PBI breakdown (session output for ADO); feature branch creation | n/a |
| 16 | `opencode/commands/plan_bugfix.md` | — | **New** | Tier B bug mini-plan on a `bugfix/` branch | n/a |
| 17 | `opencode/commands/prepare_pr.md` | — | **New** | Paste-ready ADO PR content; PBI and feature modes; refuses without validation PASS | n/a |
| 18 | `opencode/commands/review_pr.md` | — | **New** | Reviewer-side assistant for ADO PR branches; rule-id-cited comments | n/a |
| 19 | `opencode/commands/bootstrap_repo.md` | — | **New** | Greenfield repo scaffold to the C# standard | n/a |
| 20 | `opencode/standards/binding-rules.md` | — | **New** | Agent-readable digest of binding rules with wiki provenance | n/a |
| 21 | `opencode/tools/workcheck.ts` | — | **New** | Deterministic branch/commit/plan-gate/pr-gate checks | n/a |
| 22 | `README.md` | Repo + workflow documentation | **Updated** | Command table, three delivery paths, model-pinning note | Yes |
| 23 | `CLAUDE.md` | Claude Code instructions for this repo | **Updated** | Gotcha reduced to two sync sites; mentions workcheck + standards dir | Yes |
| 24 | `spark_model_installation_instructions.md` | Server-side model manual | **Retained unchanged** | Same | — |

\* Backward compatible **provided** OpenCode's model inheritance behaves as documented — verification step in §9; fallback in §10 Q1.

Supplemented-by-new-file summary: `create_plan` (PBI planning) is supplemented by `plan_feature` (the level above it) and `plan_bugfix` (the lighter sibling); `commit` is supplemented by `prepare_pr` (the step after it); `debug` is supplemented by `plan_bugfix` (the bridge the audit found missing).

---

## 3. Proposed diffs and replacement content

### 3.1 `opencode/AGENTS.md` — updated

**Reason:** reconcile the stale `list` paragraph (audit contradiction 2, Q4 answered "yes"); give every session the never-invent-work-items rule and the branch/commit conventions, because these apply outside any single command. Kept deliberately short — `AGENTS.md` is loaded into every session, so every line here costs context everywhere.
**Related standards:** Git Development Standard (branch names, `#00000`); EPIC/Feature/PBI title guidelines (ids come from ADO).
**Impact on existing users:** none negative; sessions gain the conventions they previously had to know by heart.
**Amendment (applied 2026-07-11, at the author's request):** `AGENTS.md` additionally gains a six-bullet "Working style" section at the top — lead with the outcome, verify before claiming, evidence over narrative, act then report, state mismatches explicitly, finish the step — encoding the working discipline of a strong engineering agent as global rules for the weak model.

```diff
 ## Listing directories

-There is no `list` tool. To list a directory, use `glob` with a pattern like `path/*` or `path/**/*`, or use `bash` with `ls`. Prefer `glob` for pattern matches and `bash ls` for quick inspection.
+A custom `list` tool (from `tools/list.ts`) lists a single directory like `ls`. For pattern
+matches or recursion prefer `glob`; `bash ls` also works for quick inspection.

 ## Writing XML/JSON/YAML config files
```

Appended at the end of the file:

```markdown
## Work items, branches, commits

Work is driven by Azure DevOps work items (Epic → Feature → PBI → Task; Bug). There is no
Azure DevOps access from this machine:

- **Never invent work-item ids or content** (descriptions, acceptance criteria, affected
  versions). They are supplied by the developer. If a command needs them and they are
  missing, stop and ask — this is the one sanctioned exception to "resolve questions
  through research, not by asking".
- Branches: `feature/00000-name`, `pbi/00000-name`, `bugfix/00000-name` — digits are the
  ADO work-item id. Commit messages start with `#00000 `.
- The `workcheck` tool validates branch names, commit messages, and plan gates. Trust its
  verdict over your own parsing.
- The binding-rules digest (the enforceable subset of the team wiki standards) is at
  `standards/binding-rules.md` inside the OpenCode config directory. Read it when a plan
  gate triggers:
  `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
```

### 3.2 `opencode/agents/investigator.md`, `architect.md`, `boundaries.md` — updated (same one-line diff each)

**Reason:** audit contradiction 6 / target §12 Q10 — the pinned 35B model breaks all delegation when the Spark serves the 27B, and delegation is the workflow's core mechanism. Omitting `model:` makes agents inherit, reducing the model-id sync sites from five to two (both inside `opencode.json`).
**Related standard:** none (runtime concern).
**Impact:** switching served models no longer requires editing three agent files. Must be verified on the Spark before the change is considered done (§9 step 2).

```diff
 mode: subagent
-model: localllm/nvidia/Qwen3.6-35B-A3B-NVFP4
 temperature: 0.2
```

Everything else in the three agents — descriptions, permissions (`edit: deny`, `write: false`, `task: false`), prompts — is retained unchanged.

### 3.3 `opencode/commands/research_codebase.md` — updated (minor)

**Reason:** target F2 — research tied to a Feature carries the Feature id in its filename and frontmatter for traceability. Everything else (describe-never-propose, delegation, heredoc write) is retained verbatim.
**Related standard:** traceability chain (target §11).
**Impact:** none for id-less research; the old naming still works.

```diff
-`$ARGUMENTS` is the research question. Document what exists today — do NOT suggest changes, critique, or propose improvements unless explicitly asked.
+`$ARGUMENTS` is the research question, optionally prefixed with a Feature/work-item id.
+Document what exists today — do NOT suggest changes, critique, or propose improvements
+unless explicitly asked. Never invent work-item content; if an id is given without a
+description you need, ask.
```

```diff
-4. Write to `research/<today>-<kebab-desc>.md` using a bash quoted heredoc (not a large Write). Write the content shown between the fences:
+4. Write to `research/<today>-<kebab-desc>.md` — or, when a Feature id was supplied,
+   `research/<today>-feature-<id>-<kebab-desc>.md` — using a bash quoted heredoc (not a
+   large Write). Write the content shown between the fences:
```

```diff
 ---
 date: <today>
 topic: <question>
 branch: <branch>
+work_item: <id, if supplied>
 ---
```

### 3.4 `opencode/commands/create_plan.md` — replaced (full content)

**Reason:** target F4. The plan becomes the PBI's Task-level record: work-item frontmatter, gate questions, PBI branch creation, and the machine-checkable shape `/implement_plan` and `workcheck` depend on. The original's load-bearing ideas — research-before-planning, "Open decisions", "What we're NOT doing", small testable phases, heredoc writes — are all retained.
**Related standards:** Git Development Standard (BR-GIT-2/3/5), coverage gate (BR-COV), conditional checklists (BR-SEC/3P/CON/DOC).
**Impact:** plans without an id are no longer produced; legacy plans need a one-time frontmatter retrofit to pass the new gate (§9).

````markdown
---
description: Plan one PBI — research, then a phased plan with work-item frontmatter on a pbi/ branch.
---

# Create Plan (one PBI)

`$ARGUMENTS` is the PBI id followed by its pasted description and acceptance expectations
(or a path to a file containing them). A plan covers exactly one PBI; the plan's phases are
the PBI's Tasks.

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. Find the PBI id (digits) in `$ARGUMENTS`. No id or no description → stop and ask; never
   invent work-item ids or content.
2. Read the repo's `AGENTS.md` if present (test/coverage commands, target branch,
   deviations) and the Feature research doc (`research/*feature-*`) if one exists. If
   `$ARGUMENTS` names a file, read it fully plus files it references.
3. Explore before planning. Delegate anything needing >3 reads or >2 greps to
   `@investigator`; use `@architect` across services/languages. Then read the key files cited.
4. Decide the approach from the evidence. Genuinely undecidable items — including unknown
   test/coverage commands (never guess commands) — go under "Open decisions"; everything
   else is resolved by research, not by asking.
5. Answer the six gate questions (yes/no) for the frontmatter:
   - security — input handling, authn/authz, crypto, logging of user data, error responses, or DB access touched?
   - third-party — dependency added or upgraded?
   - contracts — message topics, protobufs, storage schemas, or public APIs touched?
   - docs — user-visible behaviour changed?
   - multi-version — does the behaviour/defect exist on maintenance branches?
   - new-repo — new repository or component? (then `/bootstrap_repo` applies)
   For each *yes*, copy that gate's checklist from the binding-rules digest into the plan
   as its own section:
   `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
   A new dependency is additionally an Open decision until the developer approves it.
6. Determine `target_branch`: the current branch if it matches `feature/\d+-...`, otherwise
   ask. Create the PBI branch if needed:
   `git checkout -b pbi/<id>-<short-kebab-slug> <target_branch>`
7. Write the plan to `plans/pbi-<id>-<slug>.md` with a bash quoted heredoc (a large Write
   can truncate silently on this runtime). Structure:

```markdown
---
work_item: <id>
parent_feature: <feature id>
branch: pbi/<id>-<slug>
target_branch: feature/<feature id>-<slug>
status: draft
gates:
  security: no
  third-party: no
  contracts: no
  docs: no
  multi-version: no
  new-repo: no
---

# <PBI title> — Implementation Plan

## Overview
<1–2 sentences: what and why, tied to the parent Feature>

## Acceptance expectations
<quoted from the work item — proposed additions marked "(proposal)">

## Current State
<what exists now, with `file:line` refs>

## What we're NOT doing
<explicit out-of-scope items — scope growth means a new PBI, not a bigger plan>

## Phase 1: <name>
- [ ] <step — file, change>
### Success criteria
- Automated: <exact commands, e.g. `dotnet test --filter "Category=Unit"`>
- Manual: <what a human verifies>

## Phase 2: <name>
<same shape — each phase small, independently checkable, ends in a runnable state>

## Open decisions
<genuinely undecidable items only — must be empty before /implement_plan will run>

## Release note
<one user-facing paragraph, British English — drafted now, finalised at validation>

## Gate overrides
<empty — only /implement_plan --force appends here>
```

8. Self-check with the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`): the only
   expected failure is `status: draft`; anything else (branch/id mismatch, malformed
   frontmatter) must be fixed now.
9. Commit the plan on the PBI branch: stage only the plan file, message
   `#<id> Add implementation plan for <PBI title>`.

End by printing the plan path and: "Review the plan, resolve every Open decision, then set
`status: approved` to unlock /implement_plan."
````

### 3.5 `opencode/commands/implement_plan.md` — replaced (full content)

**Reason:** target F5/F6 — the enforced human gate (audit Q2: "I would enforce it, but with an explicit override … requiring a written justification and recording the bypass"), the branch check, and the mismatch rule with a mechanical consequence. Resume-from-first-unchecked, phase-at-a-time, and run-checks-before-ticking are retained from the original.
**Related standards:** Git Development Standard (push continuously on PBI branches → commit per phase); coverage/test rules via the plan's own criteria.
**Impact:** refuses to run on unapproved plans — that is the point; `--force` is the escape hatch and leaves a record.

````markdown
---
description: Implement an approved plan phase by phase; refuses while the plan gate fails.
---

# Implement Plan

`$ARGUMENTS` is the plan path, optionally followed by `--force "<written justification>"`.
If the path is empty, use the unique plan in `plans/` whose `branch:` matches the current
branch; none or several → stop and ask.

Branch — !`git branch --show-current`

Gate — before touching any code:
1. Run the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`). It verifies: the
   frontmatter parses; `status` is `approved` (or `in-progress` when resuming); the
   "## Open decisions" section is empty; the current branch equals `branch:`; the
   work-item id is consistent across frontmatter, branch, and filename.
2. FAIL without `--force` → stop, print the failing checks, do not implement.
   FAIL with `--force "<justification>"` → append to the plan's `## Gate overrides`:
   `- <date> — bypassed: <failed checks> — justification: <text>` — then proceed. The
   override is for exceptional cases and stays permanently in the committed plan.
3. On first start, set `status: approved` → `in-progress` with Edit.

Steps:
1. Read the plan fully, plus every file it references (no limit/offset). Resume from the
   first unchecked item.
2. Implement one phase at a time, inside the approved scope. When reality contradicts the
   plan, stop the phase and state the mismatch (Expected / Found / Why it matters):
   - Small in-scope correction → update the phase's steps in the plan, continue.
   - Material change (different approach, new functional scope, new dependency) → set
     `status` back to `draft`, add the issue to "## Open decisions", and stop — the plan
     returns to human review. New functional scope is a new PBI, never a bigger phase. A
     new dependency also flips `gates: third-party` to `yes`.
   Silent deviation is prohibited.
3. After each phase, run that phase's Automated success criteria. Tick items with Edit only
   when they pass; fix failures before moving on. Never claim a result you did not run.
4. Commit as phases complete, following /commit's rules (`#<id>` prefix, atomic, specific
   files) — the PBI branch should be pushable several times a day.
5. Use `@investigator` sparingly — targeted debugging of unfamiliar code only.

When all phases are checked: print a short summary, the plan's Manual criteria, and the
next step — `/validate_plan <plan-path>`. Do not pause mid-run waiting for confirmation.
````

### 3.6 `opencode/commands/validate_plan.md` — replaced (full content)

**Reason:** target F7. The verdict becomes PASS/FAIL with evidence, appended to the plan itself (so validation travels with the PBI into the PR); coverage is measured, not asserted; the fragile infer-from-commits fallback is removed (audit contradiction 5); the Manual list becomes an explicit tester handoff. The honesty rule is retained verbatim in spirit.
**Related standards:** Quality gate for code coverage (BR-COV — including the author's answer on mirroring what the pipeline actually measures, target §12 Q6); Application/Unit Testing Governance (BR-TEST); Documentation Standard (release note, British English).
**Impact:** plans without frontmatter can still be validated by explicit path, but get no `status` transition.

````markdown
---
description: Verify an implemented plan with evidence; appends a Validation section with a PASS/FAIL verdict.
---

# Validate Plan

`$ARGUMENTS` is the plan path. If empty, use the unique plan in `plans/` with
`status: in-progress` whose `branch:` matches the current branch; none or several → stop
and ask. Do not infer the plan from commits.

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. Read the plan fully. List what should have changed: files, phases, success criteria,
   acceptance expectations.
2. Delegate to `@investigator`: confirm the planned code/test changes exist, compare actual
   vs planned, capture deviations — with `file:line` refs.
3. Run every phase's Automated criteria, then the repo's full test and coverage commands
   (from the repo `AGENTS.md`). If a command is unknown, report that as a gap — never
   invent results or numbers.
4. Coverage: report the actual figures against the 80% line AND branch thresholds
   (BR-COV). If the tooling measures whole-repository coverage rather than new-code
   coverage, say so explicitly — the standard gates *new code*; do not claim a new-code
   figure you did not measure.
5. For each frontmatter gate answered *yes*, confirm the plan's checklist item by item:
   confirmed / not applicable (why) / FAILED.
6. Map every Acceptance expectation to evidence: a test name, a `file:line`, or a Manual
   verification item. An expectation with no evidence fails the validation.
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

8. Finalise the plan's "## Release note" paragraph to match what was actually built
   (British English).
9. On PASS set `status: done`; on FAIL leave `status: in-progress` and list exactly what
   `/implement_plan` must finish.

Be honest about gaps — a FAIL with evidence beats a hollow PASS. Next: `/commit`, then
`/prepare_pr`.
````

### 3.7 `opencode/commands/commit.md` — updated (full content; changes are the id derivation and the prefix rule)

**Reason:** audit contradiction 1 — the sharpest daily misalignment. Every commit must start with `#00000` for ADO auto-linking. The id is derived, never invented; all original hygiene rules are retained.
**Related standard:** Git Development Standard — "always include a descriptive commit message that starts with `#00000`" (BR-GIT-5).
**Impact:** commits on branches without a derivable work-item id are refused. That is the standard working as intended; ad-hoc work needs a work item first.

```markdown
---
description: Stage and commit this session's changes as focused commits prefixed with the work-item id.
---

# Commit

Session state:
- Status — !`git status`
- Diffstat — !`git diff --stat`
- Branch — !`git branch --show-current`

`$ARGUMENTS` may give a message hint or scope; otherwise infer intent from the diff.

Steps:
1. Derive the work-item id: from the plan on this branch (`work_item:` frontmatter), else
   from the branch name (`pbi/00000-`, `bugfix/00000-`, `feature/00000-`). Neither yields
   an id → stop and ask for one; never invent an id and never commit without one.
2. Read the diff (`git diff`, plus `git diff --staged` for anything already staged) to
   understand what changed and why.
3. Group related files into one or more logical, atomic commits. Plan and research files
   are committed like any other change.
4. Stage each group with `git add <specific files>` — never `git add -A` or `git add .`.
5. Each message: `#<id> <clear imperative summary that explains why>`. Check it with the
   `workcheck` tool (`check: "commit-msg"`, `message: <msg>`) before committing.
6. Show the result: `git log --oneline -5`.

Rules:
- Every message starts with `#<id> ` — this auto-links the commit to the Azure DevOps
  work item.
- Never add Claude/AI attribution, "Generated with…", or `Co-Authored-By` lines. The user
  is the sole author.
- Write each message as the user would.
- Don't ask for confirmation — the user ran `/commit` to commit.
```

### 3.8 `opencode/commands/debug.md` — updated (full content)

**Reason:** target B1/B2 — the report becomes paste-ready for the Bug work item, adds the git-derived branch-impact list (which maintenance branches contain the defect) and a proportionality tier suggestion, bridging `/debug` to the fix workflow the audit found missing. Read-only nature and honesty rules retained.
**Related standards:** title guidelines (one Bug per affected version); Git Development Standard (maintenance branches, merge-through).
**Impact:** none negative; the old free-form problem description still works, the command just asks for expected/actual/version when missing.

````markdown
---
description: Investigate a bug read-only; produce a report shaped for the Azure DevOps Bug work item.
---

# Debug

`$ARGUMENTS` describes the problem — ideally the Bug id plus expected vs actual behaviour
and affected version(s), pasted from the work item. Expected behaviour or affected version
missing → ask before investigating; never invent either.

State:
- Status — !`git status`
- Branch — !`git branch --show-current`
- Recent commits — !`git log --oneline -10`

Steps:
1. If a file path is given, read it fully. Restate Expected vs Actual precisely — the pair
   must be falsifiable (a test could assert it).
2. Delegate to `@investigator` in one brief: find the relevant logs and error/stack traces,
   check recent changes (`git diff`) against the symptom, and inspect the code path and
   data/config state involved. Findings with `file:line` refs.
3. Branch impact: if a culprit commit is identifiable, `git branch -a --contains <sha>`;
   otherwise check whether the defective code exists on `main` and each `maintenance/*`
   (e.g. `git grep <pattern> <branch>`). Derived from git, never assumed.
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

Read-only — do not edit files. Flag anything outside reach (browser console, hardware,
external services) for the user to check. The report is shaped to paste into the Bug work
item; one Bug per affected product version (or one maintenance cycle, per team decision).
Findings worth keeping beyond this bug go to `research/` as usual.

Next: the developer records the tier and picks the target branch — the oldest affected
branch that gets the fix; fixes flow forward via merge-through, never backward.
````

### 3.9 `README.md` — updated (targeted section replacements)

**Reason:** the command table, loop description, and the model-pinning caveat are stale after this change set.
**Impact:** documentation only.

Replace the command table and the "Typical loop" line at the end of the README with:

```markdown
| Command | What it does |
| --- | --- |
| `/research_codebase [id] <question>` | Maps how the code works *today* via read-only subagents; writes findings to `research/<date>[-feature-<id>]-<slug>.md`. Proposes no changes. |
| `/plan_feature <id> <pasted description>` | Verticality-checks a Feature and proposes its PBI breakdown as session output for Azure DevOps; creates `feature/<id>-<slug>`. |
| `/create_plan <pbi-id> <pasted PBI>` | Researches, then writes a phased, gated plan to `plans/pbi-<id>-<slug>.md` on `pbi/<id>-<slug>`. Phases are the PBI's Tasks. |
| `/implement_plan [plan] [--force "…"]` | Executes an **approved** plan phase by phase; refuses while `status ≠ approved` or Open decisions remain (override is recorded in the plan). |
| `/validate_plan [plan]` | Evidence-based PASS/FAIL appended to the plan: tests, coverage vs 80/80, gate checklists, acceptance→evidence map, tester handoff. |
| `/commit [hint]` | Atomic commits, each `#<id>`-prefixed (id from plan/branch), written as you, no AI attribution. |
| `/prepare_pr [feature <id>]` | Paste-ready Azure DevOps PR content (title, description, evidence, release note, policy + merge-through reminders). Refuses without a validation PASS. |
| `/debug <problem>` | Read-only root-cause investigation; Bug-work-item-shaped report with branch impact and a fix-tier suggestion. |
| `/plan_bugfix <bug-id> <target> <report>` | Tier B mini-plan (fix approach, regression test, release note) on `bugfix/<id>-<slug>`. Same approval gate as `/create_plan`. |
| `/review_pr <branch> [target]` | Checks a PR branch out in a worktree and reviews it read-only — scope vs plan, C# Coding Standard rule ids, secure-coding checklist, tests. |
| `/bootstrap_repo` | Scaffolds a new C# application repo to the team standard: solution, `Directory.Build.props`, test projects, pipeline, docs, repo `AGENTS.md`. |

Three delivery paths, one loop:

- **New Feature (existing app):** `/research_codebase` → `/plan_feature` → *(create PBIs in ADO)* → per PBI: `/create_plan` → *(review; set `status: approved`)* → `/implement_plan` → `/validate_plan` → `/commit` → `/prepare_pr` → *(PR in ADO)* → feature-level `/prepare_pr feature <id>`.
- **Bug fix:** `/debug` → *(tier + target branch)* → `/plan_bugfix` (Tier B) or direct fix with a regression test (Tier A) → `/validate_plan` → `/commit` → `/prepare_pr`.
- **Greenfield:** `/bootstrap_repo` → walking-skeleton Feature via `/plan_feature` → converge on the Feature path.
```

Replace the paragraph "The subagents (`agents/*.md`) pin their own model in frontmatter …" under "The two local models" with:

```markdown
The subagents (`agents/*.md`) do not pin a model — they inherit the session's model, so
switching the Spark between the 35B and 27B needs no agent edits. The model id still
appears in two places in `opencode.json` (the provider's `models` key and the top-level
`model`/`small_model`).
```

Add `standards/` and `tools/workcheck.ts` to the tree diagram near the top, and one line: `standards/binding-rules.md — agent-readable digest of the team's binding rules (wiki stays the human source of truth)`.

### 3.10 `CLAUDE.md` — updated (targeted diff)

**Reason:** the "three places per provider" gotcha becomes two once the agents inherit; the tools convention gains `workcheck.ts`; the standards digest is inert data like the rest of `opencode/`.
**Impact:** Claude Code instances editing this repo; no OpenCode runtime effect.

```diff
-The served model's name appears in **three places per provider**, and all must match what the vllm server actually serves — for an OpenAI-compatible provider, everything after the provider id (`localllm/`) is passed through to the server verbatim:
+The served model's name appears in **two places per provider**, and both must match what the vllm server actually serves — for an OpenAI-compatible provider, everything after the provider id (`localllm/`) is passed through to the server verbatim:

 1. the model key in the provider's `models` block in `opencode.json` (`nvidia/Qwen3.6-35B-A3B-NVFP4`),
-2. the top-level `model`/`small_model` (`localllm/nvidia/Qwen3.6-35B-A3B-NVFP4`),
-3. each `agents/*.md` frontmatter (`model: localllm/nvidia/Qwen3.6-35B-A3B-NVFP4`).
+2. the top-level `model`/`small_model` (`localllm/nvidia/Qwen3.6-35B-A3B-NVFP4`).
+
+The `agents/*.md` files deliberately omit `model:` so they inherit the session's model —
+do not reintroduce a pin when editing them.
```

Plus one sentence appended to architecture point 3 (custom tools): "`tools/workcheck.ts` follows the same convention and provides deterministic work-item checks (branch, commit message, plan gate)."

---

## 4. Files retained unchanged

| File | Why unchanged |
| --- | --- |
| `opencode/opencode.json` | The two-provider local setup, permissions (`edit: allow`, `bash: allow`, `webfetch: deny`), and limits are exactly what the target workflow assumes. Custom tools load automatically from `tools/`; no config change needed. |
| `opencode/tui.json` | Cosmetic; out of scope. |
| `opencode/tools/list.ts` | Works as designed; the fix for its contradiction lives in `AGENTS.md`, not here. |
| `spark_model_installation_instructions.md` | Server-side manual; unaffected. |
| The three subagents' bodies and permissions | The read-only remits are precisely what target principle 2 preserves (only the `model:` line changes, §3.2). |

---

## 5. Files merged or removed

| File | Disposition | Detail |
| --- | --- | --- |
| `opencode/commands/local_review.md` | **Removed; worktree mechanic merged into `/review_pr`** | Confirmed GitHub-era leftover (audit §9 Q3): fork remotes, `git@github.com:USER/REPO`, Linear-style ticket slugs — none apply to single-repo on-prem Azure DevOps. The one useful idea (check the branch out in a worktree so current work is untouched) survives as `/review_pr` step 1. Nothing else is worth keeping. |

No other file is merged or removed. Notably, **no existing command is renamed** — the team's muscle memory (`/create_plan`, `/implement_plan`, `/validate_plan`, `/commit`, `/debug`, `/research_codebase`) is preserved.

---

## 6. New files

For each: why no existing file can reasonably hold the content.

### 6.1 `opencode/commands/plan_feature.md`

**Why new:** `/create_plan` plans exactly one PBI on a `pbi/` branch; Feature breakdown is a different altitude (produces ADO session output and a `feature/` branch, no plan file). Folding both into one command would force mode-switching logic on a weak model — the audit's routing lesson (narrow, specific descriptions) says keep them separate.
**Related standards:** EPIC/Feature/PBI title guidelines; Git Development Standard (feature branches); target §7.2 verticality test.

````markdown
---
description: Break a Feature into vertical, testable PBIs — session output for Azure DevOps; creates the feature branch.
---

# Plan Feature

`$ARGUMENTS` is the Feature id followed by its pasted description (plus Epic context if
useful). The output is a proposal the developer transcribes into Azure DevOps — ADO is the
source of truth; this command creates no work items and no plan files.

Branch — !`git branch --show-current`

Steps:
1. Find the Feature id and description in `$ARGUMENTS`; either missing → stop and ask.
   Never invent requirements, priorities, or acceptance criteria — mark any proposed
   addition "(proposal)".
2. Read `research/*feature-<id>*` if it exists; otherwise investigate via `@investigator`
   (>3 reads / >2 greps rule) and write findings to
   `research/<date>-feature-<id>-<slug>.md` first.
3. Verticality test — all three must be YES; any NO means the Feature is horizontal:
   stop, say so, and propose a vertical re-cut instead of a PBI breakdown:
   1. Can a tester observe the behaviour through the application's public interface?
   2. If every other Feature were cancelled, would this one still demonstrate something
      meaningful about the Epic?
   3. Does it include every layer needed for that demonstration?
   Also check this is not a project / vessel / repository / release grouping in disguise —
   those are tags or queries, never Features.
4. Propose the PBI decomposition. Every PBI must: contribute recognisably to the Feature
   (state how, one line); fit one repository and ≈1 week; be independently reviewable;
   carry acceptance/verification expectations. Technical enablers become PBIs of this
   Feature with a one-line justification tying them to the Feature's observable behaviour
   — never standalone "infrastructure" Features. No PBI may be "only
   frontend/backend/database/testing". Too big or two repos → split, or challenge the
   Feature.
5. Propose Feature-level acceptance criteria as observable behaviour (Given/When/Then
   where natural — these seed Reqnroll scenarios at feature verification).
6. Check every proposed title against the three title checks: product scope, work scope,
   recognisable end.
7. Create the feature branch if missing:
   `git checkout -b feature/<id>-<short-kebab-slug> <main, or maintenance/x.y — ask if unclear>`
   then confirm with the `workcheck` tool (`check: "branch"`).

Output (session output — write no file):

```markdown
## Feature <id>: <title> — PBI breakdown proposal
### Verticality
1. <YES/NO — one line>  2. <…>  3. <…>
### Acceptance criteria (proposal)
- Given … When … Then …
### PBIs
1. <title passing the three title checks>
   - contributes: <one line> — scope: <bounded> — acceptance: <expectations> — depends on: <# or —>
### Flags
- <anything horizontal, >1 week, >1 repo, or unclear — with the suggested split>
```

Done when the developer has created the PBIs in ADO and reports the ids back (needed by
`/create_plan`).
````

### 6.2 `opencode/commands/plan_bugfix.md`

**Why new:** target B4/tiering. Reusing `/create_plan` would either drag full Feature-plan ceremony into small fixes (violating proportionality) or riddle `create_plan` with bug-only branches of logic. A separate light template keeps both commands short.
**Related standards:** Git Development Standard (bugfix branches, oldest-affected-first); Unit/Application Testing Governance (regression test placement).

````markdown
---
description: Mini-plan for a Tier B bug fix on a bugfix/ branch — same approval gate as /create_plan, lighter template.
---

# Plan Bugfix

`$ARGUMENTS` is the Bug id, the target branch the developer chose (the **oldest affected**
branch that receives the fix — fixes flow forward via merge-through, never backward), and
the accepted `/debug` report (pasted or a path). Missing id, target branch, or report →
stop and ask. Tier A bugs skip this command entirely: fix directly with a regression test.

Today — !`date +%F`

Steps:
1. Create the branch if needed: `git checkout -b bugfix/<id>-<short-kebab-slug> <target>`;
   confirm with the `workcheck` tool (`check: "branch"`).
2. Decide the smallest correct fix from the report's root cause. If the fix touches shared
   code, weigh at least one alternative and record why the chosen one wins.
3. Answer the six gate questions (identical to `/create_plan`; `multi-version` is *yes*
   when the debug report lists more than one branch containing the defect). For each
   *yes*, copy that checklist from the binding-rules digest into the plan.
4. Write `plans/bug-<id>-<slug>.md` via bash quoted heredoc:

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

## Fix approach
<smallest correct fix; alternative weighed if shared code is touched>

## Regression test
- name/location: <test project + test name>
- asserts: <the expected behaviour from the Bug work item>
- written to FAIL before the fix (red), pass after (green)
- if impractical: <why> + <the manual re-test that replaces it>

## What we're NOT doing
<adjacent cleanups deferred — a bug fix does not smuggle refactoring>

## Open decisions

## Release note
<one paragraph, British English>

## Gate overrides
```

5. Commit the plan: `#<id> Add fix plan for <symptom>`.

The same gate applies: `/implement_plan` refuses until `status: approved` and Open
decisions is empty. Implementation order: regression test first, committed red
(`#<id> Add failing regression test for <symptom>`), then the fix (green) — separate
commits by default because red-then-green *proves* the test detects the defect; collapse
only if a red commit would break unrelated CI usage. Then `/validate_plan`, `/commit`,
`/prepare_pr`.
````

### 6.3 `opencode/commands/prepare_pr.md`

**Why new:** the loop's endpoint moves from local commit to PR (target principle 8); `/commit` should stay the small, sharp tool it is. PR preparation needs the plan's validation evidence, release-note plumbing, policy reminders, and a feature-level aggregation mode — a distinct responsibility.
**Related standards:** Git Development Standard (PR policies, review ladder, conflict rule, merge-through); Documentation Standard (release notes/changelog: `documentation/release-notes/<version>/pbi-00000.md` per target §12 Q3); target §12 Q1 (board summary as reporting convenience) and Q4 (feature report attached to the work item).

````markdown
---
description: Emit paste-ready Azure DevOps PR content for the current branch; refuses without a validation PASS.
---

# Prepare PR

`$ARGUMENTS` is empty for a PBI/bugfix PR from the current branch's plan, or
`feature <feature-id>` for a feature→main/maintenance PR. There is no ADO access —
everything below is session output; the developer creates and completes the PR in ADO.

Branch — !`git branch --show-current`

## PBI / bugfix PR (default)

1. Read the plan for the current branch. Run the `workcheck` tool
   (`check: "pr-gate"`, `plan: <path>`): the Validation section must exist with
   `Verdict: PASS` — or the developer explicitly accepted a documented gap, which is then
   quoted in the output. Otherwise refuse and point to `/validate_plan`.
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
- Policy: PBI→feature = 1 developer reviewer (**the code review happens here**);
  bugfix→main/maintenance = 1 developer first, **then** the tester.
- <if gates.multi-version is yes> Merge-through checklist — paste into the work item and
  name an owner (may be someone else; the obligation must stay visible):
  - [ ] maintenance/<x.y> → <next> → … → main — one PR per merge, build validation runs;
        forced completion allowed by those with permissions (code already reviewed);
        manual retest recommended for complex merges.
### Board update (reporting convenience — the committed plan stays the Task record)
- <one line per phase: name — done>
```

## Feature PR (`feature <id>`)

1. Collect every `plans/pbi-*.md` with `parent_feature: <id>`. All must be `status: done`
   — list any that are not, and stop.
2. Compile release notes: copy each plan's Release note paragraph to
   `documentation/release-notes/<version>/pbi-<pbi-id>.md` (create the directory; ask for
   `<version>` if it cannot be read from the repo).
3. Run the application-test suite and coverage on the feature branch (commands from the
   repo `AGENTS.md`); note Doxygen status if the pipeline enforces it. Report actual
   results — never assumed ones.
4. Emit the feature verification report:
   - each Feature acceptance criterion → Reqnroll scenario / test name / listed user test;
   - aggregated Manual verification list from all child plans (the tester's handoff);
   - full suite + coverage status;
   - MadCap topics updated under `documentation/manual/` — list which, or flag as missing;
   - title `#<id> <feature title>`;
   - policy reminder: 1 developer (sanity check of the diff — **no code review here**,
     that happened at the PBI PRs) + 1 tester (user tests, or informed sign-off when none
     apply); resolve merge conflicts with main **before** involving the tester (fresh PBI
     branch pulling main into the feature branch);
   - instruction: paste the report into the PR **and attach it to the Feature work item**
     (audit trail); delete the feature branch manually after completion.
````

### 6.4 `opencode/commands/review_pr.md`

**Why new (rather than editing `local_review.md`):** every mechanism in `local_review` except the worktree is wrong for this environment (fork remotes, GitHub SSH, ticket-slug parsing), and the new responsibility — reviewing, not just checking out — is different in kind. Requested for now, not deferred (target §12 Q5).
**Related standards:** C# Coding Standard (rule ids designed for citation in PR comments); Secure Coding Standard; Git Development Standard review guidelines (small test, comment etiquette).

````markdown
---
description: Review a checked-out Azure DevOps PR branch against its target — read-only; comments cite coding-standard rule ids.
---

# Review PR

`$ARGUMENTS` is the PR's source branch, optionally followed by the target branch (default:
the branch plan's `target_branch`; neither available → ask). Single-repo Azure DevOps
model — branches live on `origin`; there are no forks.

Steps:
1. `git fetch origin`, then check the branch out in a worktree so current work stays
   untouched: `git worktree add ~/wt/<repo>/<branch-slug> origin/<branch>` (reuse the
   worktree if it already exists).
2. Read the branch's plan (`plans/*.md` whose `branch:` matches) for intent and scope.
   Diff against the merge base: `git diff <target>...<branch>`.
3. Review — delegate bulk exploration to `@investigator`:
   - **Scope:** does the diff stay inside the plan's phases? Content beyond them or
     inside "What we're NOT doing" → flag; new functional scope belongs in a new PBI.
   - **C# Coding Standard:** cite rule ids (e.g. `NC.D.4`) per finding. A comment without
     a rule id or a reasoned argument does not land.
   - **Secure coding:** when the plan's `security` gate is yes — or the diff plainly
     touches input handling, authn/authz, crypto, logging, or DB access — check the
     digest's BR-SEC checklist.
   - **Tests:** the regression/unit/application tests the plan promised are present and
     assert behaviour, not implementation detail.
   - **Validation honesty:** the plan's Validation section exists and its claims match
     the diff (evidence, not "should work").
4. Report as paste-ready ADO comments:

```markdown
## Review: <branch> → <target>
### Verdict: approve | approve with comments | needs work
### Comments
- `file:line` — [<rule id | scope | security | tests>] <comment>
### Reviewer to-do
- [ ] Run a small test: <how, from the PR description>
```

Read-only — never edit files in the worktree. The human reviewer decides what to post and
votes in ADO.
````

### 6.5 `opencode/commands/bootstrap_repo.md`

**Why new:** greenfield scaffolding (target G4) has no home today; it is the most standards-dense, highest-friction moment and deliberately mechanical. It cannot live in `create_plan` (different altitude, different output) and inlining it in `AGENTS.md` would tax every session.
**Related standards:** Git Repository Naming Standard; C# Getting Started / solution structure; Unit + Application Testing Governance; coverage gate; Documentation Standard; SBOM standard.

````markdown
---
description: Scaffold a new C# application repo to the team standard — solution, tests, pipeline, docs, repo AGENTS.md.
---

# Bootstrap Repo

Run inside the freshly cloned, empty repository — the developer creates and names the repo
in ADO first. `$ARGUMENTS` may give the subdomain / content descriptor if the repo name
does not carry them. Deliberately mechanical: no creative decisions here. Direct pushes to
`main` are acceptable until the first pipeline exists.

Repo — !`basename "$(git rev-parse --show-toplevel)"`
Branch — !`git branch --show-current`

Steps:
1. Validate the repo name: `domain.subdomain.content-descriptor` — each segment lower-case
   hyphenated words, ≤64 chars total, optional `P<digits>.` project prefix (e.g.
   `apps.safety-and-security.eib`, `P1006243.apps.training.simulation`). Wrong name →
   stop; renaming comes before scaffolding.
2. Derive: ContentDescriptor → PascalCase; `RootNamespace` =
   `Rhodium.<Subdomain>.<ContentDescriptor>`.
3. Create the layout — **all XML/YAML via bash quoted heredocs**, never large Writes:
   - `sources/<Descriptor>.sln` and `sources/Directory.Build.props`: `Company`/`Product`,
     the RootNamespace above, current LTS `TargetFramework`, `Nullable` and
     `ImplicitUsings` enabled, `Deterministic`.
   - Project stubs per the architecture baseline under the `Server.Services` /
     `Server.ClientSdk.*` conventions; solution folders `AutomatedTests` and
     `DeploymentUnits`; each `.csproj` minimal, `AssemblyName`/`RootNamespace` derived
     from the shared props.
   - Test projects: `<Project>.Tests` — xUnit + Shouldly + NSubstitute +
     `coverlet.collector`, `[Trait("Category","Unit")]` convention — and
     `ApplicationTests` — Reqnroll, folders `Features/`, `StepDefinitions/`, `Support/`.
   - `pipelines/build.yml` referencing `apps.dev-tools.pipeline-templates`: build, unit
     tests (TRX), application tests, Cobertura coverage with the **80% line-and-branch
     failing gate**, Doxygen fail-on-warning. Template names/parameters unknown → emit
     the file with `# TODO` markers and add the item to the human to-do list; never
     invent template parameters.
   - `documentation/manual/` (MadCap skeleton), `documentation/release-notes/`, and
     `research/` + `plans/` each with a one-line README.
   - Repo `AGENTS.md`: solution path, exact test and coverage commands, target branch,
     deviations from standards (initially "none").
4. Verify: `dotnet build` and `dotnet test` are green on the skeleton. Report the actual
   output.
5. Commit on `main` in small logical groups (`#<id>` prefix if a work item exists — ask
   if unknown).
6. End with the human to-do list (ADO-side; the agent cannot do these):
   - Create the pipeline from `pipelines/build.yml`.
   - Branch policies — `main`/`maintenance`: 2 reviewers (developer + tester), build
     validation Required, check for linked work items, comment resolution On, squash
     merge; `feature/*`: same but 1 reviewer, basic merge; `pbi/*`, `bugfix/*`: none
     (push continuously).
   - Once the pipeline runs: prove the coverage gate by making a deliberate
     sub-threshold check fail it once.
   - Register DDS topics with the Atlas team when messaging lands; SBOM (CycloneDX) via
     the pipeline templates per release.

Next: `/plan_feature` for the **walking skeleton** — the thinnest end-to-end slice through
every layer (a message in, a persisted state change, an observable result out). Technical
enablers are PBIs of that Feature with a one-line justification each — never standalone
Features. When the skeleton is merged with all gates active, the repo is an "existing
application" and the normal Feature path applies.
````

### 6.6 `opencode/standards/binding-rules.md`

**Why new:** audit §9 Q6 — "maintain a concise, version-controlled agent-readable standards file containing the rules, exceptions, and examples the agent actually needs". No existing file can hold it: `AGENTS.md` is loaded into every session (too costly), command files should carry only what they enforce, and the wiki/`STANDARDS_DIR` exports are too long and too ambiguous to enforce directly. This file is inert to OpenCode (not auto-loaded); commands read it on demand via the documented `cat` line, which works across all three install methods.
**Duplication note:** the deterministic one-liners (branch regex, `#00000`, 80/80) also appear inline in commands and in `workcheck.ts` — deliberate, because runtime reliability beats DRY for a weak model. **This digest is the master**; a header rule says command inlines must be updated together with it.

```markdown
# Binding rules digest

Baseline: wiki standards as exported to STANDARDS_DIR on 2026-07-10. The Enterprise
Architecture wiki remains the human source of truth; this digest is the agent-readable,
enforceable subset. No drift detection yet (accepted limitation — ownership and
versioning to be defined in a future iteration). Rules marked [MECH] are also enforced
mechanically (tools/workcheck.ts or command steps); if you edit one here, update those
inlines in the same change.

Cite rules by id (e.g. BR-GIT-5) in plans, reviews, and reports.

## BR-WI — Work items (source: "EPIC/Feature/PBI title guidelines")
- BR-WI-1: Epic = customer-facing product scope. Never a project, vessel, repository,
  team, or release grouping — those are tags (PACE configuration project number) or
  queries, never tree structure.
- BR-WI-2: Feature = independently testable vertical part of an Epic: observable
  behaviour, proves a meaningful part of the Epic, includes all technical areas needed,
  testable as an integrated result, not only a frontend/backend/database/infrastructure/
  testing layer.
- BR-WI-3: Verticality test (all three must be yes): (1) tester-observable through the
  public interface? (2) still meaningful if every other Feature were cancelled?
  (3) includes every layer needed for the demonstration?
- BR-WI-4: PBI = technical breakdown of a Feature: clear contribution to the parent,
  bounded scope, independently reviewable, acceptance expectations present, ≈1 week, one
  repository.
- BR-WI-5: Task = developer-owned implementation step, defined after picking up the PBI.
  In this workflow, Tasks are the phases of the PBI's plan file. Tasks never introduce
  new functional scope — scope growth means a new PBI.
- BR-WI-6: Titles carry product scope + work scope + a recognisable end.
- BR-WI-7: Bug = pinned expected vs actual behaviour + affected version, falsifiable.
  One Bug per affected product version (or one maintenance cycle covering all lines, per
  team decision). Bugs planned for release are parented under a maintenance Feature
  (e.g. "Rhodium INS maintenance release 3.0.0.11"); unparented bugs are implicitly
  deprioritised.

## BR-GIT — Branches, commits, PRs (source: "Git Development Standard")
- BR-GIT-1: Branch types: `main`, `maintenance/x.y` (release versions only),
  `feature/00000-name`, `pbi/00000-name`, `bugfix/00000-name`. [MECH]
- BR-GIT-2: Branch regex: `^(feature|pbi|bugfix)/\d+-[a-z0-9][a-z0-9-]*$`. [MECH]
- BR-GIT-3: PBI branches fork off their feature branch; bugfix branches off the oldest
  affected main/maintenance branch (fixes flow forward via merge-through, never
  backward); bugs found while testing a feature → bugfix branch into the feature branch.
- BR-GIT-4: Push PBI/bugfix branches continuously (several times per day); they carry no
  policies.
- BR-GIT-5: Every commit message starts with `#00000 ` (the work-item id) —
  regex `^#\d+ \S`. [MECH]
- BR-GIT-6: Review ladder: PBI→feature PR = 1 developer reviewer — the code review
  happens HERE. Feature→main/maintenance PR = 1 developer (sanity check, no code review)
  + 1 tester (user tests, or informed sign-off). Bugfix PR = 1 developer first, then the
  tester. Build validation required on all policied branches; link the work item
  (manual); comment resolution on.
- BR-GIT-7: Resolve feature-branch merge conflicts with main before involving the tester
  (fresh PBI branch pulling main into the feature branch).
- BR-GIT-8: Maintenance fixes merge through to all newer maintenance branches and main
  immediately, one PR per merge; forced completion allowed with permissions (already
  reviewed); manual retest recommended for complex merges.
- BR-GIT-9: Merge types: squash for main/maintenance; basic (no fast-forward) for
  feature/PBI. Delete source branches after merging (feature branches manually).

## BR-COV — Coverage gate (source: "Quality gate for code coverage", RFC 2119)
- BR-COV-1: ≥80% line AND ≥80% branch coverage. [MECH — pipeline]
- BR-COV-2: MUST for new applications and for new code of existing applications; SHOULD
  for existing code.
- BR-COV-3: Measured in the CI pipeline; below threshold → the pipeline fails and blocks
  the PR.
- BR-COV-4: Waivers: temporary only, by technical product manager / team management,
  recorded in the Decision Log.

## BR-TEST — Testing (sources: "Application Testing Governance", "Unit Testing Governance")
- BR-TEST-1: Test diamond — application tests above unit tests carry most functional
  coverage; unit tests cover the remaining detail.
- BR-TEST-2: Application tests drive the app through its PUBLIC interface (API, UI,
  messages) using BDD/Gherkin via Reqnroll, in an `ApplicationTests` project with
  `Features/`, `StepDefinitions/`, `Support/`.
- BR-TEST-3: Unit tooling: xUnit + Shouldly + NSubstitute + `coverlet.collector`;
  `[Trait("Category","Unit")]`; local filtered runs
  `dotnet test --filter "Category=Unit"`.
- BR-TEST-4: CI publishes machine-readable results (TRX / JUnit-XML style) and Cobertura
  coverage; slow suites split into a PR smoke subset + nightly full run.
- BR-TEST-5: Flaky tests are quarantined (`[Trait("Category","Quarantined")]`) only with
  an owner and a tracked work item.
- BR-TEST-6: A bug fix carries a regression test proving red→green; if impractical,
  record why and list the manual re-test instead.

## BR-SEC — Secure coding checklist (source: "Secure Coding Standard", OWASP-derived)
Copy into any plan whose security gate is yes; confirm item-by-item at validation:
- [ ] All data validation happens server-side; validation failures reject the input.
- [ ] Passing and failing tests exist for input validation.
- [ ] Authentication uses the central service, enforced server-side, fails securely;
      tests prove unauthenticated users have no access.
- [ ] Authorisation uses the central service and trusted server-side objects; enforced
      on every request; tests prove unauthorised users have no access.
- [ ] Sensitive transmissions encrypted; crypto failures fail securely and are handled
      (warn, log).
- [ ] Error responses disclose no sensitive data, no stack traces; generic messages.
- [ ] Logs go to the central logging service; contain user id, device id, timestamp,
      event data; contain NO sensitive information; tests prove expected events log.
- [ ] Database access uses parameterised queries.

## BR-3P — Third-party library checklist (source: "Third-Party Library Standard")
Fill in for any plan whose third-party gate is yes; adoption stays an Open decision until
the developer approves:
- [ ] Alternatives: standard library insufficient; buy beats build; no better library.
- [ ] Reputation: well-known package manager; active community; popular.
- [ ] Maintenance: recent updates at a reasonable interval; issues addressed; reasonable
      bus factor.
- [ ] Quality: high code quality; documented; we could take over maintenance.
- [ ] Security: vulnerabilities addressed quickly; no unfixed old CVEs.
- [ ] Dependencies: few, and themselves healthy.
- [ ] Purpose/scope: functionality matches need and size; lightweight.
- [ ] Testing: high test coverage, especially of the functionality we use.
- [ ] Licence: compatible with the product.

## BR-CON — Contracts (sources: "Message Topic", "Proto", "Data Storage" standards)
- BR-CON-1: No silent contract changes — every plan touching messages, protos, storage
  schemas, or public APIs declares each contract surface explicitly CHANGED or UNCHANGED.
- BR-CON-2: New/changed DDS message topics are registered with the Atlas team; follow
  the topic naming standard.
- BR-CON-3: Storage technology is prescribed per data type — Redis / EventStoreDB /
  Neo4j / PostgreSQL; deviations go to the Architecture Board, not into a plan.
- BR-CON-4: Protobuf changes follow the proto style standard.

## BR-DOC — Documentation (source: "Documentation Standard")
- BR-DOC-1: ALL documentation in British English (RH Marine Brandbook).
- BR-DOC-2: User docs are MadCap topics under `documentation\manual\` in the application
  repo; developers write, the documentation expert edits.
- BR-DOC-3: Every completed PBI has a release note, in BOTH the work item and the repo:
  `documentation/release-notes/<version>/pbi-00000.md`. The changelog is compiled from
  these when the Feature completes.
- BR-DOC-4: Back-end code is Doxygen-documented; the pipeline fails on Doxygen warnings.

## BR-REPO — Repositories and solutions (sources: "Git Repository Naming Standard",
## "C# Getting Started")
- BR-REPO-1: Repo names: `domain.subdomain.content-descriptor`, lower-case hyphenated
  words per segment, ≤64 chars; project-specific repos prefixed with the PACE
  configuration project number (e.g. `P1006243.apps.training.simulation`).
- BR-REPO-2: One solution per repo under `sources\`; `Directory.Build.props` sets
  `RootNamespace` = `Rhodium.<Subdomain>.<ContentDescriptor>`; solution folders
  `AutomatedTests` and `DeploymentUnits`; project folders per the `Server.Services` /
  `Server.ClientSdk.*` conventions.
- BR-REPO-3: Pipelines come from `apps.dev-tools.pipeline-templates`; Helm chart names
  derive from the repo name; SBOM (CycloneDX) per release via the templates.
```

### 6.7 `opencode/tools/workcheck.ts`

**Why new:** target principle 6 and §12 Q9, decided here in favour of a tool: "a weak model follows a failing check more reliably than a paragraph of instructions", and a single tool call returning a structured verdict beats having the model compose regex bash correctly every time. Follows the existing `tools/list.ts` conventions exactly: default export with `description` + `args` + `execute`, Node built-ins only, filename = tool id, paths resolved against `ctx.directory`.

```typescript
import { readFileSync } from "node:fs"
import { execSync } from "node:child_process"
import path from "node:path"

/**
 * `workcheck` — deterministic work-item discipline checks, dependency-free.
 *
 * The team's binding rules (branch names, `#00000` commit prefixes, the plan-approval
 * gate) are enforced here as code because the local model follows a failing check more
 * reliably than prose. Same conventions as list.ts: default export with
 * description/args/execute, Node built-ins only, filename = tool id, relative paths
 * resolve against ctx.directory.
 *
 * Master copies of these rules: standards/binding-rules.md (BR-GIT-2, BR-GIT-5, BR-WI-5).
 * Update this file and the digest together.
 */

const BRANCH_RE = /^(feature|pbi|bugfix)\/(\d+)-[a-z0-9][a-z0-9-]*$/
const BASE_RE = /^(main|maintenance\/\d+\.\d+)$/
const MSG_RE = /^#\d+ \S/

function git(cwd: string, cmd: string): string {
  try {
    return execSync(`git ${cmd}`, { cwd, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim()
  } catch {
    return ""
  }
}

/** Body of a `## <heading>` section, up to the next `## ` heading (or EOF). */
function section(text: string, heading: string): string | null {
  const re = new RegExp(`^##\\s+${heading}\\s*$`, "mi")
  const m = re.exec(text)
  if (!m) return null
  const rest = text.slice(m.index + m[0].length)
  const next = rest.search(/^##\s/m)
  return (next === -1 ? rest : rest.slice(0, next)).trim()
}

/** Flat frontmatter parser; nested one-level keys become `parent.child`. */
function frontmatter(text: string): Record<string, string> | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!m) return null
  const out: Record<string, string> = {}
  let parent = ""
  for (const raw of m[1].split(/\r?\n/)) {
    if (!raw.trim()) continue
    const indented = /^\s/.test(raw)
    const idx = raw.indexOf(":")
    if (idx === -1) continue
    const key = raw.slice(0, idx).trim()
    const val = raw.slice(idx + 1).trim()
    if (!indented) {
      parent = val === "" ? key : ""
      if (val !== "") out[key] = val
    } else if (parent) {
      out[`${parent}.${key}`] = val
    }
  }
  return out
}

export default {
  description:
    "Deterministic work-item checks; trust its verdict over manual parsing. " +
    "check='branch': current branch matches (feature|pbi|bugfix)/<id>-<slug> (and the plan's `branch:` if a plan is given). " +
    "check='commit-msg': message matches '#<id> ...' (pass message). " +
    "check='plan-gate': plan is implementable — frontmatter parses, status approved/in-progress, Open decisions empty, branch and ids consistent (pass plan). " +
    "check='pr-gate': plan's Validation section exists with 'Verdict: PASS' (pass plan). " +
    "Returns PASS/FAIL lines and a final VERDICT.",
  args: {
    check: { type: "string", description: "One of: branch | commit-msg | plan-gate | pr-gate" },
    plan: { type: "string", description: "Plan file path (plan-gate, pr-gate; optional for branch)" },
    message: { type: "string", description: "Commit message to validate (commit-msg)" },
  },
  async execute(
    args: { check?: string; plan?: string; message?: string },
    ctx: { directory: string },
  ) {
    const out: string[] = []
    const pass = (s: string) => out.push(`PASS: ${s}`)
    const fail = (s: string) => out.push(`FAIL: ${s}`)
    const check = (args.check ?? "").trim()

    let plan: { file: string; text: string; fm: Record<string, string> | null } | null = null
    if (args.plan) {
      const file = path.resolve(ctx.directory, args.plan)
      try {
        const text = readFileSync(file, "utf8")
        plan = { file, text, fm: frontmatter(text) }
      } catch (e: any) {
        fail(`cannot read plan ${file}: ${e?.message ?? e}`)
      }
    }

    const branch = git(ctx.directory, "branch --show-current")

    if (check === "branch") {
      if (!branch) fail("could not determine the current branch (not a git repo?)")
      else if (BRANCH_RE.test(branch) || BASE_RE.test(branch)) pass(`branch '${branch}' matches the naming standard (BR-GIT-2)`)
      else fail(`branch '${branch}' does not match (feature|pbi|bugfix)/<id>-<slug>, main, or maintenance/x.y (BR-GIT-2)`)
      if (plan?.fm) {
        if (plan.fm["branch"] === branch) pass("current branch equals the plan's `branch:`")
        else fail(`current branch '${branch}' != plan branch '${plan.fm["branch"] ?? "<missing>"}'`)
      }
    } else if (check === "commit-msg") {
      const msg = args.message ?? ""
      if (!msg) fail("no message given — pass the proposed commit message")
      else if (MSG_RE.test(msg)) pass("message starts with '#<id> ' (BR-GIT-5)")
      else fail(`message must start with '#<work-item id> ' (BR-GIT-5); got: '${msg.slice(0, 60)}'`)
    } else if (check === "plan-gate" || check === "pr-gate") {
      if (!plan) {
        fail("plan-gate/pr-gate needs a plan path")
      } else if (check === "plan-gate") {
        const fm = plan.fm
        if (!fm) fail("plan has no parseable frontmatter (--- block)")
        else {
          const status = fm["status"] ?? "<missing>"
          if (status === "approved" || status === "in-progress") pass(`status: ${status}`)
          else fail(`status is '${status}' — the human must set 'approved' after review`)
          const od = section(plan.text, "Open decisions")
          if (od === null) fail("no '## Open decisions' section found")
          else if (od === "" || /^(none\.?|<none>|-)$/i.test(od)) pass("Open decisions is empty")
          else fail(`Open decisions is not empty:\n${od}`)
          const wi = fm["work_item"] ?? ""
          if (!/^\d+$/.test(wi)) fail(`work_item '${wi}' is not a numeric id`)
          else {
            const bm = BRANCH_RE.exec(fm["branch"] ?? "")
            if (bm && bm[2] === wi) pass("work_item matches the id in `branch:`")
            else fail(`work_item ${wi} not found in branch '${fm["branch"] ?? "<missing>"}'`)
            if (path.basename(plan.file).includes(wi)) pass("work_item appears in the plan filename")
            else fail(`work_item ${wi} not in filename '${path.basename(plan.file)}'`)
          }
          if (branch && fm["branch"] === branch) pass("current branch equals the plan's `branch:`")
          else fail(`current branch '${branch}' != plan branch '${fm["branch"] ?? "<missing>"}'`)
          const target = fm["target_branch"] ?? ""
          if (BRANCH_RE.test(target) || BASE_RE.test(target)) pass(`target_branch '${target}' is well-formed`)
          else fail(`target_branch '${target}' is not a feature/main/maintenance branch`)
        }
      } else {
        const val = section(plan.text, "Validation.*")
        if (val === null) fail("no '## Validation' section — run /validate_plan first")
        else if (/Verdict:\s*PASS/i.test(val)) pass("Validation verdict is PASS")
        else fail("Validation verdict is not PASS — fix or explicitly accept the documented gap")
      }
    } else {
      fail(`unknown check '${check}' — use branch | commit-msg | plan-gate | pr-gate`)
    }

    out.push(out.some((l) => l.startsWith("FAIL")) ? "VERDICT: FAIL" : "VERDICT: PASS")
    return out.join("\n")
  },
}
```

---

## 7. Examples

### 7.1 Epic → vertical Features → PBIs

> Epic (ADO): **"Rhodium INS should be able to import and present S-100 charts"**

`/plan_feature` on the first Feature candidate produces:

- **Feature 10230: "Rhodium INS imports S-100 chart cells from USB media"** — verticality: (1) yes, a tester inserts a USB stick and sees the cell appear in the chart catalogue; (2) yes, import alone demonstrates S-100 handling; (3) yes — UI flow, parsing, persistence, catalogue listing all included.
- **Feature 10231: "Rhodium INS presents imported S-100 charts on the ECDIS display"** — the second vertical.
- **Rejected as horizontal:** ~~"S-100 data layer"~~ — fails questions 1 and 2 (no tester-observable behaviour on its own) → its content is distributed into the two Features above.

PBIs under Feature 10230 (each ≈1 week, one repo, with a "contributes" line):

1. **PBI 10232 "S-100 cell parsing and validation in the chart service"** — contributes: makes any import possible; acceptance: valid cell parsed, corrupt cell rejected with a diagnostic.
2. **PBI 10233 "USB import flow calling the chart-service import API"** — contributes: the tester-visible entry point; acceptance: inserting media lists candidate cells; import shows progress and errors.
3. **PBI 10234 "Imported-cell catalogue persistence and listing"** — contributes: makes the imported cell visible and durable; acceptance: catalogue lists the cell after restart.
4. **Enabler PBI 10235 "S-100 test-cell fixtures and Reqnroll import scenarios"** — justification: Feature acceptance criteria are Given/When/Then over the public interface; these fixtures make them executable. (An enabler PBI of this Feature — not an infrastructure Feature.)

### 7.2 One PBI → developer Tasks (plan phases)

`/create_plan 10233 <pasted PBI>` on branch `pbi/10233-usb-import-flow` (off `feature/10230-s100-import`) writes `plans/pbi-10233-usb-import-flow.md`, gates `docs: yes` (user-visible), all others no:

- **Phase 1 (Task): media detection and candidate-cell listing** — Automated: `dotnet test --filter "Category=Unit"` over the new `MediaScanner` tests; Manual: none.
- **Phase 2 (Task): import invocation with progress and error surfaces** — Automated: unit tests incl. the corrupt-cell rejection path; Manual: none.
- **Phase 3 (Task): Reqnroll scenario "importing a valid cell shows it in the catalogue"** — Automated: application-test run; Manual: visual check of the progress dialog.
- **Phase 4 (Task): MadCap operator topic + release note** (docs gate) — Automated: Doxygen clean; Manual: documentation expert review queued.

The human resolves the one Open decision ("progress granularity: per-cell or per-file?"), sets `status: approved`; `/implement_plan` now runs; commits read `#10233 Add media scanner with cell candidate filtering`, etc.

### 7.3 One bug through the maintenance workflow

> Bug 11421 (pasted): *"ECDIS4500: chart cannot be loaded when the radar overlay is enabled"* — expected: chart loads with overlay active; actual: load fails with a null-reference; affected: 3.0 and 3.1.

1. `/debug 11421 …` → report: root cause traced to `OverlayCompositor.cs:214` (`file:line` cited); branches containing the defect: `maintenance/3.0`, `maintenance/3.1`, `main` (from `git branch -a --contains`); **one Bug per affected version** → developer creates 11422 for the 3.1 line; suggested tier: **B**.
2. Developer decides: Tier B, target `maintenance/3.0` (oldest affected). Agent creates `bugfix/11421-overlay-chart-load`.
3. `/plan_bugfix 11421 maintenance/3.0 <report>` → `plans/bug-11421-overlay-chart-load.md`; gates: `multi-version: yes` (three branches). Human approves.
4. `/implement_plan`: regression test committed red (`#11421 Add failing regression test for chart load with radar overlay`), then the smallest fix (green) — no smuggled refactoring; "What we're NOT doing" defers an adjacent cleanup.
5. `/validate_plan`: red→green proven, full suite green, coverage unchanged → PASS.
6. `/commit` + `/prepare_pr`: PR into `maintenance/3.0` — one developer reviews first, then the tester; the **merge-through checklist** (`maintenance/3.1` → `main`, one PR each, build validation, forced completion allowed) is pasted into the work item with a named owner (may be a delegate).
7. Release note lands in the work item and `documentation/release-notes/3.0.0.12/pbi-11421.md`; Bug 11421 parented under Feature *"Rhodium INS maintenance release 3.0.0.12"*; closed when released. Bug 11422 tracks the 3.1 line.

### 7.4 Greenfield Feature: requirement → integrated verification

> New application `apps.navigation.route-monitor`; requirement: *"The bridge team shall see the currently active route plan received from the ECDIS."*

1. Developer creates the repo (name validated) → `/bootstrap_repo` scaffolds `sources/RouteMonitor.sln`, `Directory.Build.props` (`Rhodium.Navigation.RouteMonitor`), test projects (xUnit/Shouldly/NSubstitute + Reqnroll `ApplicationTests`), `pipelines/build.yml` with the 80/80 failing gate and Doxygen fail-on-warning, `documentation/manual/`, repo `AGENTS.md`. Human to-do: pipeline + branch policies in ADO.
2. `/plan_feature 12010 "Route Monitor displays the received active route plan"` — the **walking skeleton**: message in (route-plan topic) → persisted state → observable result (route visible via the public interface). Enabler PBIs (message-bus subscription plumbing, deployment chart) each carry a one-line justification tying them to that behaviour.
3. Per PBI: `/create_plan` (contracts gate **yes** → the plan declares the route-plan topic as a consumed contract, notes Atlas registration) → approve → `/implement_plan` → `/validate_plan` → `/commit` → `/prepare_pr` → PBI→feature PRs (1 dev reviewer).
4. `/prepare_pr feature 12010`: all child plans `done`; one Reqnroll scenario drives message-in → route-on-display through every layer in CI; coverage and Doxygen gates green; criterion→evidence map + tester handoff attached to the PR **and** the Feature work item. Feature merges to `main`; the repo is now an "existing application" and Path 1 applies from here on.

---

## 8. Migration approach

Ordered so that nothing breaks between steps; each step is independently committable to this config repo. OpenCode must be restarted after each applied step (config loads at startup).

1. **Add the inert pieces first** — `standards/binding-rules.md`, `tools/workcheck.ts`, the `AGENTS.md` update. No behaviour changes for existing commands; `workcheck` becomes available and can be smoke-tested by hand (`check: "branch"` on a scratch repo).
2. **Unpin the subagent models** (three one-line edits) and **verify on the Spark**: with the 27B served and selected via `/models`, invoke `@investigator` and confirm delegation works. If OpenCode's inheritance falls back to the config-default `model` instead of the session model, keep the unpinned frontmatter but document that switching default models means editing `opencode.json` only (still two sites instead of five). If inheritance fails outright, revert and adopt the switch-script fallback (§10 Q1).
3. **Apply the evolved commands** (`create_plan`, `implement_plan`, `validate_plan`, `commit`, `debug`, `research_codebase`) in one commit — they reference `workcheck` and the digest, which now exist.
4. **Add the new commands** (`plan_feature`, `plan_bugfix`, `prepare_pr`, `review_pr`, `bootstrap_repo`) and **delete `local_review.md`** in one commit.
5. **Update the docs** (`README.md`, `CLAUDE.md`).
6. **In-flight work:** legacy `plans/<date>-<slug>.md` files predate frontmatter. Two options per plan: finish them under the old discipline before migrating (nothing enforces retroactively), or retrofit the frontmatter block (5 lines + gates) so the gate applies. Recommend retrofitting only plans still being implemented. `research/` files need nothing.
7. **First live run:** take one small real PBI end-to-end (F4→F8) with the new commands before trusting the loop on bigger work; specifically watch whether the weak model uses `workcheck` unprompted (the commands instruct it at each gate) and whether the digest `cat` line resolves on the deployed install method.

Rollback is trivial at every step: `git revert` in this repo + restart OpenCode; no product repo is touched by the migration itself.

---

## 9. Validation results

| Check (from the brief) | Result | Evidence |
| --- | --- | --- |
| Does not create a second backlog | **Pass** | Feature/PBI breakdowns and bug reports are session output transcribed into ADO; the only committed planning artifacts are per-PBI plans (Task-level notes the developer owns — target §7.4) and factual research docs. `/prepare_pr`'s board summary is explicitly labelled "reporting convenience — the committed plan stays the Task record". |
| Does not treat a project, vessel, repository, or release as functionality | **Pass** | BR-WI-1 in the digest; `/plan_feature` step 3 checks "not a project/vessel/repository/release grouping in disguise"; maintenance releases use the sanctioned maintenance-Feature pattern (example 7.3). |
| Does not force small bugs through an excessive process | **Pass** | Tier A: `/debug` report + regression test + `/commit` + `/prepare_pr` — no plan, no gate ceremony. Tier B adds only a one-page mini-plan. A plan answering *no* to all six gate questions carries zero extra checklist ceremony. |
| Does not copy the reference Architecture Toolkit | **Pass** | Adopted as principles only: enforced gates, verticality-as-questions, citation rule, explicit I/O per command. Explicitly not adopted: repo-file backlog, persona roster, ADR pipeline, per-part compliance reports, toolkit terminology (audit §8 respected item-by-item). |
| Preserves the original workflow authors' intent | **Pass** | All command names except the confirmed-leftover `local_review` survive; *research/plan/phase/"What we're NOT doing"/Open decisions* terminology kept; describe-never-propose, honesty rules, delegation thresholds, read-only subagents, Edit-over-Write, heredocs, atomic commits, and no-AI-attribution all retained verbatim or strengthened. |
| Aligns with internal standards | **Pass** | Every enforced rule traces to a digest id with wiki provenance; the sharpest conflict (commit messages) is resolved in the standard's favour; branch policies, review ladder, coverage gate, testing tooling, release notes, and British English are encoded exactly as the exports state (verified against `STANDARDS_DIR` during this pass). |
| Understandable by a weaker local model | **Pass, by design** | Deterministic checks moved into one tool call with a structured PASS/FAIL verdict; commands stay short, imperative, and single-purpose; heavy checklist text is read on demand (conditional `cat`) instead of loaded every session; critical regexes are inlined where they are enforced; templates are copy-shaped, matching the existing house style the model already handles. |
| Smallest practical number of workflow files | **Pass** | 11 commands (was 7), 1 digest, 1 tool; one file removed. No template directory, no per-gate files, no per-path duplicated commands — the three delivery paths share the same inner loop. Each new file's necessity is argued individually in §6. |

Residual known duplication: branch/commit regexes exist in three places (digest, command text, `workcheck.ts`) — deliberate and documented in both the digest header and the tool header, with the digest named as master.

---

## 10. Open questions

1. **Subagent model inheritance (blocking for §3.2).** Does an agent without `model:` frontmatter follow the *session's* selected model or the config-default `model`? Decides whether switching to the 27B is zero-touch or a one-file (`opencode.json`) edit. Verify at migration step 2; fallback: keep pins plus a small switch script that rewrites all sites.
   → **Decided:** unpinned (applied). Verify on the Spark at first 27B use; if inheritance falls back to the config-default `model`, accept it (one-file switch in `opencode.json`); only if delegation fails outright, revert to pins plus a switch script.
2. **Pipeline coverage scope.** Whether `apps.dev-tools.pipeline-templates` measures whole-repo or diff coverage is still unconfirmed. `/validate_plan` §3.6 is written to mirror whichever it is and to *warn* when the measured scope differs from the standard's "new code" wording — but the long-term diff-coverage tooling decision (target §12 Q6) remains open.
   → **Decided:** assume whole-repo coverage until confirmed; `/validate_plan` reports the measured figure with an explicit scope statement and warns when the scope differs from the standard's "new code"; diff-based 80% coverage stays the long-term target, owned by the pipeline templates.
3. **`bootstrap_repo` template fidelity.** The agent cannot see `apps.dev-tools.pipeline-templates`; first greenfield use will produce a `build.yml` with TODO markers. Worth exporting one known-good `build.yml` into the digest (or a `standards/examples/` file) after the first real bootstrap.
   → **Decided:** first bootstrap runs semi-manually (TODO markers + human to-do); afterwards the proven `build.yml` is captured as `standards/examples/build.yml` in this repo — `/bootstrap_repo` already looks for that file and its to-do list carries the capture reminder.
4. **`<version>` for release notes.** `documentation/release-notes/<version>/pbi-00000.md` needs the version number — from `Directory.Build.props`, the pipeline, or the developer? `/prepare_pr` currently asks when it cannot read it; a per-repo convention in the repo `AGENTS.md` would remove the question.
   → **Decided:** `<version>` is a `version:` line in each product repo's `AGENTS.md`, seeded by `/bootstrap_repo` and maintained by the developer; `/prepare_pr` reads it and asks only when missing. Parsing `Directory.Build.props` was rejected — the assembly version is often not the release line the changelog uses.
5. **Digest ownership and drift** — accepted as deferred (target §12 Q7): current wiki content is the agreed baseline; ownership, version references, and drift detection come in a future iteration.
   → **Decided:** stays deferred; this repo's git history is the digest's version reference, and the digest header prescribes a quarterly manual re-check against the wiki.
6. **ADO integration** — when REST/MCP access to `tfs.rhmarine.com` lands, only input acquisition changes (`plan_feature`/`create_plan`/`debug` stop being paste-driven; `prepare_pr` can create PRs). The command contracts above were written to hold under that change; re-validate when the integration is scoped.
   → **Decided:** no changes now; when the integration is scoped, add an input-acquisition tool only (e.g. `tools/ado.ts`) and re-validate that the command contracts hold.
7. **Research docs on bugfix branches.** The target text places research commits on feature branches; for bugs, this proposal assumes bug-related research commits ride the bugfix branch. Confirm or adjust at first use.
   → **Decided:** yes — bug-related research commits ride the bugfix branch (noted in `/debug`); the knowledge merges forward with the fix. The minor cost (research files entering release-branch history via the squash) is accepted.

---

*Applied 2026-07-11 in the §8 order (steps 1–5 in one working-tree pass; `workcheck.ts` smoke-tested against fixture plans under Node type-stripping — all nine cases behaved as designed). Remaining for the user: §8 step 2's Spark inheritance verification at first 27B use, legacy-plan frontmatter retrofit where still in flight, and step 7's first live PBI.*
