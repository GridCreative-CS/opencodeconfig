---
description: Implement an approved plan phase by phase; refuses while the plan gate fails.
---

# Implement Plan

`$ARGUMENTS` is the plan path, optionally followed by `--force "<written justification>"`. If the path is empty, use the unique plan in `plans/` whose `branch:` matches the current branch; none or several → stop and ask.

Branch — !`git branch --show-current`

Gate — before touching any code:
1. Run the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`). It verifies: the frontmatter parses; `status` is `approved` (or `in-progress` when resuming); the "## Open decisions" section is empty; the current branch equals `branch:`; the work-item id is consistent across frontmatter, branch, and filename.
2. FAIL without `--force` → stop, print the failing checks, do not implement.
   FAIL with `--force "<justification>"` → append to the plan's `## Gate overrides`:
   `- <date> — bypassed: <failed checks> — justification: <text>` — then proceed. The override is for exceptional cases and stays permanently in the committed plan.
3. On first start, set `status: approved` → `in-progress` with Edit.

Steps:
1. Read the plan fully, plus every file it references (no limit/offset). Resume from the first unchecked item.
2. Implement one phase at a time, inside the approved scope. When reality contradicts the plan, stop the phase and state the mismatch (Expected / Found / Why it matters):
   - Small in-scope correction → update the phase's steps in the plan, continue.
   - Material change (different approach, new functional scope, new dependency) → set `status` back to `draft`, add the issue to "## Open decisions", and stop — the plan returns to human review. New functional scope is a new PBI, never a bigger phase. A new dependency also flips `gates: third-party` to `yes`.
   Silent deviation is prohibited.
3. After each phase, run that phase's Automated success criteria. Tick items with Edit only when they pass; fix failures before moving on. Never claim a result you did not run.
4. Commit as phases complete, following /commit's rules (`#<id>` prefix, atomic, specific files) — the PBI branch should be pushable several times a day.
5. Use `@investigator` sparingly — targeted debugging of unfamiliar code only.

When all phases are checked: print a short summary, the plan's Manual criteria, and the next step — `/validate_plan <plan-path>`. Do not pause mid-run waiting for confirmation.
