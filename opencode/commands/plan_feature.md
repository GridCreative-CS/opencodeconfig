---
description: Break a Feature into vertical, testable PBIs — session output for Azure DevOps; creates the feature branch.
---

# Plan Feature

`$ARGUMENTS` is the Feature id followed by its pasted description (plus Epic context if useful). The output is a proposal the developer transcribes into Azure DevOps — ADO is the source of truth; this command creates no work items and no plan files.

Branch — !`git branch --show-current`

Steps:
1. Find the Feature id and description in `$ARGUMENTS`; either missing → stop and ask. Never invent requirements, priorities, or acceptance criteria — mark any proposed addition "(proposal)".
2. Read `research/*feature-<id>*` if it exists; otherwise investigate via `@investigator` (>3 reads / >2 greps rule) and write findings to `research/<date>-feature-<id>-<slug>.md` first.
3. Verticality test — all three must be YES; any NO means the Feature is horizontal: stop, say so, and propose a vertical re-cut instead of a PBI breakdown:
   1. Can a tester observe the behaviour through the application's public interface?
   2. If every other Feature were cancelled, would this one still demonstrate something meaningful about the Epic?
   3. Does it include every layer needed for that demonstration?
   Also check this is not a project / vessel / repository / release grouping in disguise — those are tags or queries, never Features.
4. Propose the PBI decomposition. Every PBI must: contribute recognisably to the Feature (state how, one line); fit one repository and ≈1 week; be independently reviewable; carry acceptance/verification expectations. Technical enablers become PBIs of this Feature with a one-line justification tying them to the Feature's observable behaviour — never standalone "infrastructure" Features. No PBI may be "only frontend/backend/database/testing". Too big or two repos → split, or challenge the Feature.
5. Propose Feature-level acceptance criteria as observable behaviour (Given/When/Then where natural — these seed Reqnroll scenarios at feature verification).
6. Check every proposed title against the three title checks: product scope, work scope, recognisable end.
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

Done when the developer has created the PBIs in ADO and reports the ids back (needed by `/create_plan`).
