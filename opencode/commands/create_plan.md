---
description: Plan one PBI — research, then a phased, gated plan with work-item frontmatter on a pbi/ branch.
---

# Create Plan (one PBI)

`$ARGUMENTS` is the PBI id followed by its pasted description and acceptance expectations (or a path to a file containing them). A plan covers exactly one PBI; the plan's phases are the PBI's Tasks. This command only writes the plan — it never touches source code, and it never sets `status: approved` (that is the human's signature).

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. Find the PBI id (digits) in `$ARGUMENTS`. No id or no description → stop and ask; never invent work-item ids or content.
2. Read the repo's `AGENTS.md` if present (test/coverage commands, target branch, deviations) and the Feature research doc (`research/*feature-*`) if one exists — spot-check 2 of its citations first; >30 days old or a failed spot-check → refresh via `/research_codebase` behaviour. If `$ARGUMENTS` names a file, read it fully plus files it references.
3. Explore before planning. Delegate anything needing >3 reads or >2 greps to `@investigator` (AGENTS.md brief shape); use `@architect` across services/languages. Spot-check reports (2 citations), then read the key files cited.
4. Decide the approach from the evidence. Genuinely undecidable items — including unknown test/coverage commands (never guess commands) — go under "Open decisions"; everything else is resolved by research, not by asking.
5. Answer the six gate questions, each with one line of evidence (they land in `## Gate answers`; the bare yes/no goes in the frontmatter — the two must match, `workcheck` compares them):
   - security — input handling, authn/authz, crypto, logging of user data, error responses, or DB access touched?
   - third-party — dependency added or upgraded? (a new dependency is additionally an Open decision until the developer approves it)
   - contracts — message topics, protobufs, storage schemas, or public APIs touched?
   - docs — user-visible behaviour changed?
   - multi-version — does the behaviour/defect exist on maintenance branches?
   - new-repo — new repository or component? (then `/bootstrap_repo` applies)
   For each *yes*, extract only that gate's digest section and copy its checklist into the plan as `## Gate checklist — <gate>` (gate → section: security→BR-SEC, third-party→BR-3P, contracts→BR-CON, docs→BR-DOC, multi-version→BR-GIT, new-repo→BR-REPO):
   `bash -c 'sed -n "/^## BR-SEC/,/^## BR-/p" "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
6. Determine `target_branch`: the current branch if it matches `feature/\d+-...`, otherwise ask. Create the PBI branch if needed:
   `git checkout -b pbi/<id>-<short-kebab-slug> <target_branch>`
7. Read the worked phase example, then write the plan:
   `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/examples/pbi-plan-phases.md"'`
   Phase rules: titles name behaviour, never a bare layer or activity ("implement backend", "add tests" → rejected); every step names a file, component, or test; a phase that adds behaviour includes that behaviour's tests (a separate test phase needs a stated reason on its `Why:` line); 2–5 phases — outside that range, propose a PBI split or merge and stop for the developer's call. Map every acceptance expectation to a phase in `## Acceptance coverage` — an expectation no phase covers is a hole to fix now, not at validation. Aim for ≤250 lines. Write `plans/pbi-<id>-<slug>.md` with a bash quoted heredoc (a large Write can truncate silently on this runtime). Structure — leave no unfilled `<placeholders>`; write `(pending)` on Evidence lines and leave empty sections empty:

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

## Affected areas and standards
<key files/components with `file:line`; architectural constraints; triggered BR ids;
every contract surface declared CHANGED / UNCHANGED / none (BR-CON-1)>

## Current State
<what exists now, with `file:line` refs>

## What we're NOT doing
<explicit out-of-scope items — scope growth means a new PBI, not a bigger plan>

## Risks
<accepted risks, each with a mitigation — blocking unknowns go to Open decisions instead>

## Acceptance coverage
- <expectation> → Phase <n> → <planned test name>

## Phase 1: <verb + object naming the behaviour, not the layer>
Why: <one line — which acceptance expectation or plan goal this serves>
Depends on: —
- [ ] <change step — file/component, what changes>
- [ ] <test step — test project + name, behaviour asserted>
### Success criteria
- Automated: <exact command, e.g. `dotnet test --filter "Category=Unit"`>
- Evidence: (pending)
- Manual: <what a human verifies, or —>

## Phase 2: <same shape — each phase small, independently checkable, ends in a runnable state>

## Gate answers
- security: <yes|no> — <one line of evidence>
- third-party: <yes|no> — <one line of evidence>
- contracts: <yes|no> — <one line of evidence>
- docs: <yes|no> — <one line of evidence>
- multi-version: <yes|no> — <one line of evidence>
- new-repo: <yes|no> — <one line of evidence>

## Open decisions
<genuinely undecidable items only — must be empty before /implement_plan will run>

## Release note
<one user-facing paragraph, British English — drafted now, finalised at validation>

## Deviation log

## Accepted gaps

## Gate overrides
```

8. Self-check with the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`): the only expected failure is `status: draft`; anything else (branch/id mismatch, missing sections, placeholder findings, gate-answer mismatch) must be fixed now.
9. Commit the plan on the PBI branch: stage only the plan file, message `#<id> Add implementation plan for <PBI title>`.

Resume: the committed plan is the complete state — any fresh session continues from it alone.
Done when: the plan is committed, `workcheck` fails only on `status: draft`, and you have printed the plan path plus: "Review the plan, resolve every Open decision, then set `status: approved` to unlock /implement_plan."
