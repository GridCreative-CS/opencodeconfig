---
description: Plan one PBI — research, then a phased plan with work-item frontmatter on a pbi/ branch.
---

# Create Plan (one PBI)

`$ARGUMENTS` is the PBI id followed by its pasted description and acceptance expectations (or a path to a file containing them). A plan covers exactly one PBI; the plan's phases are the PBI's Tasks.

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. Find the PBI id (digits) in `$ARGUMENTS`. No id or no description → stop and ask; never invent work-item ids or content.
2. Read the repo's `AGENTS.md` if present (test/coverage commands, target branch, deviations) and the Feature research doc (`research/*feature-*`) if one exists. If `$ARGUMENTS` names a file, read it fully plus files it references.
3. Explore before planning. Delegate anything needing >3 reads or >2 greps to `@investigator`; use `@architect` across services/languages. Then read the key files cited.
4. Decide the approach from the evidence. Genuinely undecidable items — including unknown test/coverage commands (never guess commands) — go under "Open decisions"; everything else is resolved by research, not by asking.
5. Answer the six gate questions (yes/no) for the frontmatter:
   - security — input handling, authn/authz, crypto, logging of user data, error responses, or DB access touched?
   - third-party — dependency added or upgraded?
   - contracts — message topics, protobufs, storage schemas, or public APIs touched?
   - docs — user-visible behaviour changed?
   - multi-version — does the behaviour/defect exist on maintenance branches?
   - new-repo — new repository or component? (then `/bootstrap_repo` applies)
   For each *yes*, copy that gate's checklist from the binding-rules digest into the plan as its own section:
   `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
   A new dependency is additionally an Open decision until the developer approves it.
6. Determine `target_branch`: the current branch if it matches `feature/\d+-...`, otherwise ask. Create the PBI branch if needed:
   `git checkout -b pbi/<id>-<short-kebab-slug> <target_branch>`
7. Write the plan to `plans/pbi-<id>-<slug>.md` with a bash quoted heredoc (a large Write can truncate silently on this runtime). Structure:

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

8. Self-check with the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`): the only expected failure is `status: draft`; anything else (branch/id mismatch, malformed frontmatter) must be fixed now.
9. Commit the plan on the PBI branch: stage only the plan file, message `#<id> Add implementation plan for <PBI title>`.

End by printing the plan path and: "Review the plan, resolve every Open decision, then set `status: approved` to unlock /implement_plan."
