---
description: Break a Feature into vertical, testable PBIs — session output for Azure DevOps; creates the feature branch and records the adopted decomposition in the Feature research doc.
---

# Plan Feature

`$ARGUMENTS` is the Feature id followed by its pasted description (plus Epic context if useful). The breakdown proposal is session output the developer transcribes into Azure DevOps — ADO is the source of truth; this command creates no work items and no plan files. It does persist one factual record: the adopted decomposition, appended to the Feature research doc (a design record, never a backlog).

Branch — !`git branch --show-current`

Steps:
1. Find the Feature id and description in `$ARGUMENTS`; either missing → stop and ask. Never invent requirements, priorities, or acceptance criteria — mark any proposed addition "(proposal)".
2. Read `research/*feature-<id>*` if it exists (spot-check 2 of its citations first; >30 days old or spot-check fails → refresh); otherwise investigate via `@investigator` (AGENTS.md brief shape) and write findings to `research/<date>-feature-<id>-<slug>.md` first.
3. Read the worked example before decomposing:
   `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/examples/feature-breakdown.md"'`
4. Verticality test — all three must be YES, **each with one line of evidence** (bare YES/NO is rejected at the human gate):
   1. Can a tester observe the behaviour through the application's public interface? — name the behaviour AND the interface.
   2. If every other Feature were cancelled, would this one still demonstrate something meaningful about the Epic? — say what it demonstrates.
   3. Does it include every layer needed for that demonstration? — list the layers.
   Any NO, or only backend/frontend/database/infrastructure/testing, or not traceable to the description/Epic → stop, say so, and propose a vertical re-cut instead of a PBI breakdown. Also check this is not a project / vessel / repository / release grouping in disguise (BR-WI-1) — those are tags or queries, never Features. More than ~6 PBIs needed → challenge the Epic slicing.
5. Propose the PBI decomposition. Every PBI: contributes recognisably to the Feature (one line); one repository, sizing per BR-WI-4's anchors (≈1 week ⇒ 2–5 plan phases, one reviewable diff); independently reviewable; acceptance expectations as Given/When/Then or measurable, "(proposal)"-marked where drafted. Technical enablers become PBIs of this Feature with a one-line justification tying them to observable behaviour — never standalone "infrastructure" Features. Too big or two repos → split, or challenge the Feature.
6. Check every proposed title against the three title checks (product scope, work scope, recognisable end) — one line of evidence each.
7. Create the feature branch if missing:
   `git checkout -b feature/<id>-<short-kebab-slug> <origin/main, or maintenance/x.y — ask if unclear>`
   then confirm with the `workcheck` tool (`check: "branch"`).
8. Emit the proposal (session output — all nine elements):

```markdown
## Feature <id>: <title> — proposal
Outcome: <customer/operational outcome, one line>
### Verticality (evidence per answer)
1. YES — observable via <interface>: <behaviour>  2. YES — <what it demonstrates>  3. YES — layers: <list>
### Acceptance criteria
- Given … When … Then … (traces to: <description/Epic line, or "(proposal)">)
### Affected areas
- <area — file/service refs from the research doc>
### Not in this Feature
- <exclusion>
### Depends on / Risks
- <dependency or risk — mitigation>
### Integrated verification
<how the Feature is verified end-to-end through the public interface — Reqnroll scenario / user test>
### PBIs
1. <title — evidence for the three title checks, one line>
   contributes: <one line> — scope: <bounded> — acceptance: <G/W/T or measurable> — depends on: <# or —>
### Flags
- <anything horizontal, >1 week, >1 repo, or unclear — with the suggested split>
```

9. When the developer adopts the breakdown: append this record to the Feature research doc (Edit; British English) and, respecting `commit_mode` from the repo `AGENTS.md` (default `human` when absent), either execute the commit (`model`) or stage the file and print the ready command (`human`): `#<id> Record adopted decomposition for <title>`:

```markdown
## Adopted Feature decomposition — <date>
<!-- factual design record; the ADO board remains the source of truth for status -->
### Feature <id>: <title>
### Verticality evidence
### Acceptance criteria (adopted; trace per line)
### PBIs
- <title> — contributes: <…> — acceptance: <…> — ADO id: (pending)
### Rejected alternatives / Assumptions
```

10. When the developer reports the ADO PBI ids back: fill them into the record's PBI list and commit — respecting `commit_mode` as above.

Done when: the proposal is emitted, the branch exists and passes `workcheck`, the adopted-decomposition record is committed, and the reported ids are recorded. This record is what `/prepare_pr feature <id>` later reads for criteria and child ids — do not skip step 9. Next: per PBI, `/create_plan <pbi-id> <pasted PBI>` on the feature branch.
