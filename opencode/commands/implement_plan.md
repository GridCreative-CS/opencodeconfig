---
description: Implement an approved plan phase by phase; refuses while the plan gate fails.
---

# Implement Plan

`$ARGUMENTS` is the plan path, optionally followed by `--force "<written justification>"`. If the path is empty, use the unique plan in `plans/` whose `branch:` matches the current branch; none or several → stop and ask.

Branch — !`git branch --show-current`

Gate — before touching any code:
1. Run the `workcheck` tool (`check: "plan-gate"`, `plan: <path>`). It verifies: frontmatter parses; `status` is `approved` (or `in-progress` when resuming); Open decisions empty; branch and ids consistent; phases carry Success criteria with an `Automated:` line; Gate answers match the frontmatter; each yes-gate has its checklist section; no unfilled placeholders.
2. FAIL without `--force` → stop, print the failing checks, do not implement.
   FAIL with `--force "<justification>"` → append to the plan's `## Gate overrides`:
   `- <date> — bypassed: <failed checks> — justification: <text>` — then proceed. The override is for exceptional cases and stays permanently in the committed plan.
3. On first start, set `status: approved` → `in-progress` with Edit.
4. Baseline: run the repo's build and narrow test command (from the repo `AGENTS.md`) on the untouched branch. Red baseline → stop and report Expected/Found — unless the plan documents the known-red. Never start a phase on an unexplained red.

Steps:
1. Read the plan fully, plus every file it references (no limit/offset). Resume from the first unchecked item.
2. Read the digest's execution-discipline rules once per session and follow them while coding:
   `bash -c 'sed -n "/^## BR-CODE/,/^## BR-/p" "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
   Before editing any file: read it fully plus its nearest tests and one similar sibling; match their patterns (BR-CODE-1/2).
3. Implement one phase at a time, touching only what the phase's steps name. Incidental cleanup (reformatting, renames, "improvements") is a flag in `## Deviation log`, never an edit (BR-CODE-8). When reality contradicts the plan, stop the phase and state the mismatch (Expected / Found / Why it matters):
   - Small in-scope correction → update the phase's steps, log it in `## Deviation log`, continue.
   - Material change (different approach, new functional scope, new dependency) → set `status` back to `draft`, add the issue to "## Open decisions", and stop — the plan returns to human review. New functional scope is a new PBI, never a bigger phase. A new dependency also flips `gates: third-party` to `yes`.
   Silent deviation is prohibited.
4. After each phase, run that phase's Automated success criteria: narrow, directly relevant tests in-session with quiet flags; full suites, integration tests, or verbose failure analysis via `@investigator` with a run-brief (AGENTS.md). Tick items with Edit only when they pass and replace the phase's `Evidence: (pending)` with the quoted final summary line. Fix failures before moving on. Never claim a result you did not run and read.
5. Commit as phases complete, following /commit's rules (`#<id>` prefix, atomic, specific files) and respecting `commit_mode` from the repo `AGENTS.md` (default `human` when the key is absent) — in `human` mode, stage the files and print the ready `git commit -m` commands for the human to run; in `model` mode, execute the commits. The PBI branch should be pushable several times a day.
6. Session hygiene: after 1–2 phases, prefer ending the session and resuming fresh — the plan's checkboxes, Evidence lines, and Deviation log carry the state, and the gate re-runs on every start. Single-session runs stay allowed for small plans.

Resume: plan path + first unchecked box + Deviation log = the complete state; re-run the gate, re-check the baseline, continue.
Done when: all phases are ticked with Evidence filled, criteria green, and work committed — or a mismatch/demotion is honestly reported. Then print a short summary, the plan's Manual criteria, and: "next — `/validate_plan <plan-path>`, in a fresh session."
