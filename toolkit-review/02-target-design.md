# Target Design — Closing the Gap Between the Toolkit's Intent and What the Local Qwen Model Produces

**Date:** 2026-07-11
**Scope:** Design only. No toolkit files modified in this pass.
**Inputs:** `README.md`, `toolkit-review/01-quality-audit.md` (including the author's recorded answers in its §11), all files under `opencode/`, `workflow-review/01–03`.
**Constraints honoured:** existing command set preserved (11 commands, none added, none removed); smallest coherent improvement set; everything stays inside the existing architecture (same artifacts, same gates, same read-only subagents, ADO as the only backlog); no other Architecture Toolkit copied.

Every change below is traceable to an audit finding (cited as `audit §n`) or to an author decision (cited as `answer n`). Changes are marked **(new)** or **(changed)**; unmarked contract items restate today's behaviour so each contract is complete on its own.

---

## 1. Target principles

- **P1 — Judgment must leave evidence.** Every yes/no the model answers (verticality, gates, title checks, sizing) carries a one-line written rationale, so the human gate reviews demonstrated-YES, not asserted-YES. (audit §4.2, §3.3)
- **P2 — Gates are mechanical or human, never model-discretionary.** A FAIL from `workcheck` is bypassed only by a recorded marker (`--force`, `--accept-gap`) that lands permanently in the committed plan. No conversational escapes. (audit §3.7, answer 3)
- **P3 — No dead ends.** Every path the README documents either executes through the commands or explicitly says "manual, here is the checklist". Tier A is manual by design, and the commands say so instead of stalling. (audit §3.9, answer 1)
- **P4 — Calibrate with examples and anchors, not adjectives.** "≈1 week" becomes "2–5 plan phases, one reviewable diff"; every decomposition command points at a worked example file it can read on demand. (audit §4.1, §4.3, answer 7)
- **P5 — Context is budgeted.** Load a rule at the step that needs it; extract the digest *section*, not the file; push noisy output through `@investigator` with a structured-result brief; recommend fresh sessions at the loop's natural seams. (answer 5, answer 8)
- **P6 — The model never invents.** Ids, work-item content, acceptance criteria, commands, coverage figures, coding-standard rule ids, project structure — each has a defined authoritative source or a refusal. The two remaining invention traps (review rule ids, feature acceptance criteria) are closed. (audit §3.8, §3.10)
- **P7 — Discover problems at the cheap end.** Acceptance-expectation coverage is mapped at *plan* time; gate answers are re-examined against the *actual diff* at validation; the baseline is checked *before* phase 1. (audit §3.3, §6.2, §3.4)
- **P8 — Validation is adversarial.** The validator hunts for what is missing or weak; a missing check is not a PASS; a test that would survive reverting the change is not evidence. Verdicts come from a closed set: `PASS` / `PASS WITH FOLLOW-UP` / `FAIL`. (audit §3.5, §6.1)
- **P9 — Only humans approve.** No command ever writes `status: approved`. Commands write `draft`, `in-progress`, `done` — the approval edit is the human's signature on the plan.
- **P10 — Mechanise only the objective.** `workcheck` grows only deterministic checks (§10); subjective quality keeps human judgment, assisted by P1's forced evidence — never a text heuristic that pretends to judge. (audit §8.6)

---

## 2. Improved command contracts

### 2.0 Shared contract rules (apply to every command; stated once)

- **Standard prohibitions:** never modify anything under the OpenCode config directory at runtime; never modify files outside the current product repository; never invent work-item ids or content; never write `status: approved` (P9); never add AI attribution to commits.
- **Standard refusal:** required work-item content missing from `$ARGUMENTS` → stop and ask (the sanctioned exception to "resolve by research, not by asking").
- **Standard tool trust:** a `workcheck` VERDICT overrides the model's own parsing, in both directions.
- **Standard delegation:** any exploration >3 reads / >2 greps goes to a subagent with a structured brief (schema S11, §8) **(new — brief shape)**.
- **Plan status machine:** `draft` →(human edit)→ `approved` →(`/implement_plan`)→ `in-progress` →(`/validate_plan` PASS or PASS WITH FOLLOW-UP)→ `done`. FAIL keeps `in-progress`; a material mismatch demotes to `draft`.

Output schemas S1–S15 are defined once in §8 and referenced here.

---

### 2.1 `/research_codebase`

| Field | Contract |
| --- | --- |
| Purpose | Factual map of how the code works *today*; proposes nothing. |
| Inputs | Research question; optional Feature/work-item id. |
| Authoritative sources | The codebase; the repo `AGENTS.md`; git history. |
| Files to read | Files named in the question (fully); files cited by subagent reports (the cited hunks). |
| May modify | `research/<date>[-feature-<id>]-<slug>.md` (create/extend) only. |
| Must not modify | Source code, tests, plans, `documentation/`. |
| Ordered steps | 1. Parse id/question. 2. Read named files fully. 3. Delegate angles in parallel using S11 briefs **(new)**. 4. **Spot-check (new):** for each subagent report, read 2 of its cited `file:line` claims; a mismatch discredits that report — re-brief or correct before use (audit §3.1). 5. Synthesize the factual map. 6. Write the doc (heredoc). 7. **Commit (new):** on a `feature/pbi/bugfix` branch, commit the doc (`#<id> Add research: <topic>`); on `main`/`maintenance`, leave uncommitted and print "commit this after the work branch exists" (audit §3.1). 8. Print path + summary. |
| Persisted output | `research/<date>[-feature-<id>]-<slug>.md`. |
| Output schema | S1. |
| Preconditions | Inside a git repo; question present. |
| Refusal conditions | Standard refusal; asked to critique/propose → decline, point to `/plan_feature` or `/create_plan`. |
| Approval points | None (read-only on product code). |
| Verification | Spot-check step 4; every Finding carries ≥1 `file:line`; no unfilled `<placeholders>` in the doc. |
| Next-command handoff | `/plan_feature` (Feature research) or `/create_plan` (PBI research); doc path printed. |
| Fresh-context resume | The doc is self-contained; a new session re-reads it and **spot-checks 2 citations before relying on it** — mandatory when the doc's `date:` is >30 days old or the branch has moved (**new**, reconciles `AGENTS.md:30`; audit §3.1). |
| Definition of Done | Doc written with citations, spot-checked, committed (or commit instruction printed), path reported. |

### 2.2 `/plan_feature`

| Field | Contract |
| --- | --- |
| Purpose | Verticality-check a Feature and propose its PBI breakdown for transcription into ADO; create the feature branch; **persist the adopted decomposition as a factual record (new — answer 4)**. |
| Inputs | Feature id + pasted description (+ Epic context); later in the same session: the ADO PBI ids the developer reports back. |
| Authoritative sources | The pasted work-item content (ADO); the Feature research doc; the digest (BR-WI); `standards/examples/feature-breakdown.md` **(new)**. |
| Files to read | `research/*feature-<id>*` (spot-check 2 citations on reuse **(new)**); the worked example at the decomposition step **(new)**. |
| May modify | The Feature research doc (append the S13 record) **(new)**; git branches (create `feature/<id>-<slug>`). |
| Must not modify | Source code, plans, other research docs. |
| Ordered steps | 1. Parse id + description; either missing → stop. 2. Read or create the Feature research doc (via `/research_codebase` behaviour); spot-check on reuse. 3. **Read `standards/examples/feature-breakdown.md` (new)** — one worked breakdown incl. a rejected horizontal Feature. 4. Verticality test — three questions, **each answer with one line of evidence** (name the observable behaviour; name the layers) **(new — audit §3.2)**; any NO → stop, propose a vertical re-cut, no PBI breakdown. Also check: not a project/vessel/repository/release grouping (BR-WI-1). 5. Propose the S2 breakdown (all nine Feature elements, §3): PBIs each with contributes/scope/acceptance (Given/When/Then where natural **(new)**, "(proposal)" marker)/dependencies; sizing per the §3 anchors **(new)**. 6. Title checks with one-line evidence each **(new)**. 7. Create the feature branch if missing; `workcheck check:"branch"`. 8. Emit the S2 proposal. 9. **When the developer adopts it (new):** append the S13 decomposition record (verticality evidence, adopted criteria, PBI list, rejected alternatives, assumptions) to the Feature research doc and commit it on the feature branch. 10. **When PBI ids are reported back (new):** fill them into the S13 record's PBI list and commit. |
| Persisted output | S13 record inside the Feature research doc **(new)**; the branch. Proposal itself remains session output — ADO stays the only backlog. |
| Output schema | S2 (proposal, session output); S13 (persisted record). |
| Preconditions | Feature research doc exists or is created in step 2; repo is a git repo on `main`/`maintenance` or the feature branch. |
| Refusal conditions | Standard refusal; verticality NO → refuse to decompose, propose the re-cut. |
| Approval points | Developer adopts the breakdown (step 9); developer transcribes to ADO and reports ids (step 10). |
| Verification | `workcheck branch`; every checklist answer carries evidence (P1); every PBI line names its contribution and acceptance. |
| Next-command handoff | `/create_plan <pbi-id> <pasted PBI>` per PBI, on the feature branch. |
| Fresh-context resume | The S13 record carries the adopted decomposition and criteria; a new session (including `/prepare_pr feature` weeks later) reads it instead of reconstructing from memory **(new — closes audit §3.8's invention trap at the source)**. |
| Definition of Done | Proposal emitted; branch exists and passes `workcheck`; S13 record committed; ids recorded when reported. |

### 2.3 `/create_plan`

| Field | Contract |
| --- | --- |
| Purpose | Research and write the phased, gated implementation plan for exactly one PBI; the phases are the PBI's Tasks. |
| Inputs | PBI id + pasted description and acceptance expectations (or a file path to them). |
| Authoritative sources | Pasted PBI content (ADO); repo `AGENTS.md` (commands, target branch, version); Feature research doc (spot-checked); the digest — only the triggered sections **(changed)**; `standards/examples/pbi-plan-phases.md` **(new)**. |
| Files to read | Repo `AGENTS.md`; `research/*feature-*` (spot-check 2 citations, refresh if stale **(new)**); files `$ARGUMENTS` names; key files subagents cite; the worked example at the phasing step **(new)**. |
| May modify | `plans/pbi-<id>-<slug>.md` (create); git branches (create `pbi/<id>-<slug>`). |
| Must not modify | Source code, tests, other plans. |
| Ordered steps | 1. Parse id; id or description missing → stop. 2. Read repo `AGENTS.md` + research doc (with spot-check). 3. Explore via S11 briefs; read cited key files. 4. Decide the approach from evidence; genuinely undecidable items (incl. unknown test/coverage commands — never guess commands) → Open decisions. 5. Answer the six gate questions **with one line of evidence each into `## Gate answers` (new — audit §3.3)**; frontmatter carries the bare yes/no; for each *yes*, extract **only that gate's digest section** (§9 extraction snippet) into the plan as `## Gate checklist — <gate>` **(changed)**. A new dependency is additionally an Open decision. 6. Determine `target_branch`; create the PBI branch if needed. 7. **Read the worked phase example (new)**, then write the S3 plan: all sections of §5's model, including `## Affected areas and standards`, `## Risks`, `## Acceptance coverage` (every expectation → phase → planned test) **(new)**, and phases in the v2 Task shape (Why / Depends on / steps naming files / test steps / Success criteria with an Evidence line) **(new)**. Behaviour phases include their tests (§5 rule T3) **(new)**. Phase count outside 2–5 → propose a PBI split or merge and stop for the developer's call **(new)**. 8. Self-check `workcheck plan-gate` — only expected failure `status: draft`; fix anything else now. 9. Commit the plan on the PBI branch (`#<id> Add implementation plan for <title>`). |
| Persisted output | `plans/pbi-<id>-<slug>.md`, committed on `pbi/<id>-<slug>`. |
| Output schema | S3. |
| Preconditions | On (or able to create) the PBI branch off a well-formed `target_branch`. |
| Refusal conditions | Standard refusal; current branch unusable and target unclear → ask. |
| Approval points | Ends by instructing the human: review, resolve Open decisions, set `status: approved`. The command never sets it (P9). |
| Verification | `workcheck plan-gate` v2 (§10): structure, ids, gate-yes⇒checklist-section, acceptance-coverage presence, gate-answer consistency, no placeholders. |
| Next-command handoff | Human approval → `/implement_plan <plan-path>`. |
| Fresh-context resume | The committed plan is the complete state; any session resumes from it alone. |
| Definition of Done | Plan committed; `workcheck` fails only on `status: draft`; closing human instruction printed. |

### 2.4 `/implement_plan`

| Field | Contract |
| --- | --- |
| Purpose | Execute an approved plan Task by Task (phase by phase), recording deviations, committing as it goes. |
| Inputs | Plan path (or unique plan matching the branch); optional `--force "<justification>"`. |
| Authoritative sources | The plan; repo `AGENTS.md` (commands); the code being changed; digest BR-CODE/BR-CS on demand **(new)**. |
| Files to read | The plan fully + every file it references (no limit/offset); **before editing any file: its neighbours and nearest tests (BR-CODE-1, new)**. |
| May modify | Source and test files named by the current phase's steps; the plan itself (tick boxes, Evidence lines, Deviation log, status `approved→in-progress`, demotion to `draft`). |
| Must not modify | Files outside the phase's named scope — incidental cleanup is a flag in the Deviation log, not an edit **(new — audit §3.4/§5.4)**; `## Validation` sections; `status: approved` (write) — only `in-progress`/`draft`. |
| Ordered steps | 0. **Gate:** `workcheck plan-gate`; FAIL without `--force` → stop and print failing checks; FAIL with `--force` → append to `## Gate overrides`, proceed. First start flips status to `in-progress`. 1. **Baseline (new — audit §3.4):** run the repo's build + narrow test command from `AGENTS.md` on the untouched branch; red baseline → stop, report Expected/Found (unless the plan documents the known-red). 2. Read the plan + referenced files; resume from the first unchecked item. 3. Per phase: inspect nearby code/tests first (BR-CODE-1); implement inside the phase's named scope following BR-CODE (§6); mismatch → Expected/Found/Why; small in-scope correction → update the phase steps **and log it in `## Deviation log` (new)**; material change → demote to `draft`, add to Open decisions, stop. 4. Run the phase's Automated criteria — narrow tests in-session with quiet flags; full/noisy suites via `@investigator` with an S11 run-brief **(new — answer 8)**. Tick boxes with Edit only on pass and **fill the phase's `Evidence:` line with the quoted summary line (new)**. 5. Commit per `/commit` rules as phases complete. 6. **Session hygiene (new — answer 5):** after 1–2 phases, prefer ending the session and resuming fresh — the checkboxes carry the state; single-session runs stay allowed for small plans. |
| Persisted output | Code/test changes committed on the branch; updated plan (ticks, evidence, deviation log). |
| Output schema | Plan mutations follow S3/S4; commits follow S6. |
| Preconditions | `workcheck plan-gate` PASS (or recorded `--force`); green baseline. |
| Refusal conditions | Gate FAIL without `--force`; red baseline not documented in the plan; material mismatch (demote + stop). |
| Approval points | The plan-gate itself; re-approval after any demotion to `draft`. |
| Verification | Phase criteria run and quoted; baseline recorded; `workcheck commit-msg` per commit. |
| Next-command handoff | All boxes ticked → print summary + the plan's Manual criteria + "next: `/validate_plan <plan>` — run it in a fresh session" **(new)**. |
| Fresh-context resume | Plan path + first unchecked box + Deviation log = complete state; the gate re-runs on every start. |
| Definition of Done | All phases ticked with evidence, criteria green, work committed — or a mismatch/demotion honestly reported. |

### 2.5 `/validate_plan`

| Field | Contract |
| --- | --- |
| Purpose | Adversarial, evidence-based verification of an implemented plan; appends a Validation section with a closed-set verdict. |
| Inputs | Plan path (or unique `in-progress` plan matching the branch). Never inferred from commits. |
| Authoritative sources | The plan; the actual diff; test/coverage output from commands in the repo `AGENTS.md`; the digest for triggered gates. |
| Files to read | The plan fully; changed files as needed to verify claims. |
| May modify | The plan only: append `## Validation — <date>`, finalise `## Release note`, set `status: done` (PASS/PWFU) or leave `in-progress` (FAIL). |
| Must not modify | Source or test files — validation never fixes; it reports. |
| Ordered steps | 1. Read the plan; list expected changes, criteria, expectations. **Framing (new — audit §6.1): your job is to find what is missing or weak; a FAIL with evidence beats a hollow PASS.** 2. Delegate existence/deviation checking to `@investigator` (S11). 3. **Delegate the full suite + coverage run to `@investigator` with a run-brief (changed — answer 8)** requiring: command, exit code, totals, failing test names, artifact paths, final summary line verbatim; narrow re-runs may stay in-session with quiet flags. Unknown command → that check is *missing* → verdict cannot be PASS **(new)**. 4. Coverage: actual figures vs 80/80 (BR-COV); state whole-repo vs new-code scope explicitly. 5. **Re-examine all six gate answers against the actual diff (new — audit §6.2)** — one line each; a wrongly-`no` gate → FAIL, flip the gate, add the checklist. 6. For each *yes* gate: confirm the checklist item by item. 7. Map every Acceptance expectation to evidence; **for each cited test, answer the revert question: "would this test fail if the change were reverted — what behaviour does it assert?" (new — audit §3.5)**; a no/unclear answer means the expectation is unevidenced. 8. Append the S5 section (single verdict token; Checks run with quoted summary lines; Follow-ups only under PWFU, each with owner + work item or "(to create)"). Prior Validation sections stay; the tool reads the **last** (§10). 9. Finalise the Release note (British English). 10. Set status per verdict; on FAIL list exactly what `/implement_plan` must finish. |
| Persisted output | `## Validation — <date>` appended to the plan; status update; both committed. |
| Output schema | S5. Verdicts: `PASS` — every required check run and green, every expectation evidenced, gates confirmed. `PASS WITH FOLLOW-UP` — acceptance behaviour proven; only non-blocking gaps remain, each recorded as a Follow-up with an owner. `FAIL` — any required check failed **or was not run**, any expectation unevidenced, any material deviation. |
| Preconditions | Plan `in-progress` on the matching branch. |
| Refusal conditions | No/ambiguous plan → stop and ask; asked to "just mark it done" → refuse (verdicts come only from evidence). |
| Approval points | None — but the verdict feeds the pr-gate, and only `--accept-gap` (§2.7) can bypass a FAIL there. |
| Verification | The section itself is checked by `workcheck pr-gate` v2 downstream (anchored verdict, no placeholders, follow-up integrity). |
| Next-command handoff | PASS/PWFU → `/commit` then `/prepare_pr`. FAIL → `/implement_plan` with the printed finish-list. |
| Fresh-context resume | **Run in a fresh session by design (new — answer 5)**; everything needed is the plan + repo. |
| Definition of Done | S5 section appended with a single-token verdict and quoted evidence; status set accordingly. |

### 2.6 `/commit`

| Field | Contract |
| --- | --- |
| Purpose | Stage and commit the session's changes as focused, atomic, `#<id>`-prefixed commits written as the user. |
| Inputs | Optional message hint/scope. |
| Authoritative sources | The plan's `work_item:` (first), else the branch name; the diff itself. |
| Files to read | `git status` / `git diff` / `git diff --staged` output. |
| May modify | Git index and history (commits). |
| Must not modify | File contents. |
| Ordered steps | 1. Derive the id (plan → branch); neither → stop and ask. 2. Read the diff. 3. Group into logical atomic commits (plans/research committed like any change). 4. Stage with `git add <specific files>` — never `-A`/`.`. 5. Check each message with `workcheck commit-msg` **v2, which now cross-checks the message id against the branch id and the plan's `work_item` (changed — audit §3.6)**; on `main`/`maintenance` (no branch id) the shape check + a notice apply. 6. Commit; show `git log --oneline -5`. |
| Persisted output | Commits on the current branch. |
| Output schema | S6. |
| Preconditions | Something to commit; derivable id. |
| Refusal conditions | No id derivable; `workcheck` FAIL on the message. |
| Approval points | None — running `/commit` is the instruction. |
| Verification | `workcheck commit-msg` v2 per message. |
| Next-command handoff | `/prepare_pr` when validation has passed; otherwise back to the loop. |
| Fresh-context resume | Stateless — derivation re-runs from plan/branch every time. |
| Definition of Done | All intended changes committed atomically, ids verified, log shown. |

### 2.7 `/prepare_pr` (PBI/bugfix mode)

| Field | Contract |
| --- | --- |
| Purpose | Emit paste-ready ADO PR content for the current branch's plan; the hard gate on validation evidence. |
| Inputs | None — or `--accept-gap "<justification>"` **(new — answer 3)**. |
| Authoritative sources | The branch's plan (incl. its last Validation section); `git status`; repo `AGENTS.md` (target/version). |
| Files to read | The plan; nothing else beyond git state. |
| May modify | The plan, only via `--accept-gap`: append an S12 entry to `## Accepted gaps` and commit it **(new)**. |
| Must not modify | Anything else. |
| Ordered steps | 1. Locate the plan for the branch. **No plan and branch is `bugfix/*` → refuse with the Tier A pointer: "Tier A has no plan by design; prepare the PR manually with the Tier A evidence note (S15) — see README" (new — audit §3.9, answer 1).** 2. Run `workcheck pr-gate` v2: **last** Validation section; anchored verdict; PWFU requires complete Follow-ups; FAIL passes only if a dated S12 accepted-gap entry exists **(changed — the conversational "developer explicitly accepted" escape is removed; audit §3.7)**. With `--accept-gap`: write the S12 entry first, then re-run the tool and proceed only on its PASS. 3. `git status` — pushed, clean; else say exactly what is missing. 4. Emit the S7 PR content (title `#<id> <work-item title>`, what & why, how to test, validation evidence quoting the verdict + summary lines, release note, policy + merge-through reminders, board update lines). |
| Persisted output | None (session output), except the S12 entry when `--accept-gap` is used. |
| Output schema | S7 (+S12). |
| Preconditions | Plan exists; pr-gate PASS (directly or via recorded accepted gap). |
| Refusal conditions | No plan (→ Tier A pointer); pr-gate FAIL without `--accept-gap`; empty justification with it. |
| Approval points | The accepted-gap justification is a human decision recorded permanently. |
| Verification | `workcheck pr-gate` v2 (§10). |
| Next-command handoff | Developer creates/completes the PR in ADO; later `/review_pr` by a reviewer; eventually `/prepare_pr feature <id>`. |
| Fresh-context resume | Stateless — plan + git carry everything. |
| Definition of Done | S7 content emitted after a genuine (or explicitly gap-accepted) gate PASS. |

### 2.8 `/prepare_pr feature <id>` (feature mode)

| Field | Contract |
| --- | --- |
| Purpose | Feature→main/maintenance PR content: verify all child PBIs done, compile release notes, map Feature acceptance criteria to evidence, hand off to the tester. |
| Inputs | `feature <id>`; **Feature acceptance criteria and child PBI ids — read from the S13 record in the Feature research doc, with paste-on-demand as the fallback when the record is missing or stale (new — audit §3.8, answers 4/6)**. Neither available → stop and ask for a paste. |
| Authoritative sources | S13 record / pasted ADO content; child plans; repo `AGENTS.md` (`version:`); test/coverage runs on the feature branch. |
| Files to read | Feature research doc; every `plans/pbi-*.md` with `parent_feature: <id>`; child plans' Release note and Manual verification sections. |
| May modify | `documentation/release-notes/<version>/pbi-<pbi-id>.md` (create, from each plan's Release note). |
| Must not modify | The plans; source code. |
| Ordered steps | 1. Load criteria + child ids (S13 or paste). 2. **Run `workcheck feature-gate` (new — audit §3.8/§8.5)** with the child-id list: per id — plan exists, `status: done`, last verdict PASS/PWFU, release-note file present; ids with no plan and plans with no id are both loud FAILs (closes the silent `parent_feature` typo hole). 3. Compile release notes into `documentation/release-notes/<version>/`. 4. Run the application-test suite + coverage on the feature branch via an S11 run-brief; report actual results. 5. Emit the S8 feature verification report: each criterion → Reqnroll scenario / test name / listed user test (criteria from step 1, never reconstructed); aggregated tester handoff; suite/coverage/Doxygen status; MadCap topics updated or flagged; policy reminders (1 dev sanity + 1 tester; conflicts resolved before the tester); attach-to-work-item instruction. |
| Persisted output | Release-note files; report is session output pasted into the PR **and** the Feature work item. |
| Output schema | S8. |
| Preconditions | All child plans done per `feature-gate`. |
| Refusal conditions | `feature-gate` FAIL (missing/undone/unvalidated child, missing release note); criteria unavailable and not pasted. |
| Approval points | Developer confirms the child-id list matches ADO. |
| Verification | `workcheck feature-gate` (§10); suite results quoted, never assumed. |
| Next-command handoff | Developer creates the feature PR; tester executes the handoff list. |
| Fresh-context resume | S13 record + plans + release-note files reconstruct everything in a fresh session. |
| Definition of Done | Gate PASS, release notes in place, S8 report emitted with a complete criterion→evidence map. |

### 2.9 `/debug`

| Field | Contract |
| --- | --- |
| Purpose | Read-only root-cause investigation; Bug-work-item-shaped report with branch impact and a fix-tier suggestion. |
| Inputs | Problem description — ideally Bug id + expected vs actual + affected version(s), pasted. Expected behaviour or affected version missing → ask first. |
| Authoritative sources | The code; logs/stack traces; git history and **freshly fetched** refs **(new)**; the pasted Bug content. |
| Files to read | Named files fully; investigator-cited hunks. |
| May modify | `research/` (durable findings, committed on the bugfix branch once it exists). Nothing else — read-only. |
| Must not modify | Source, tests, plans. |
| Ordered steps | 1. Restate Expected vs Actual falsifiably. 2. One S11 brief to `@investigator`: logs/traces, recent-change diff vs symptom, code path + data/config state; `file:line` cited. 3. **`git fetch origin` (new — audit §3.9)**, then branch impact: `git branch -a --contains <sha>` or per-branch `git grep` — derived, never assumed. 4. Emit the S9 report (root cause "traced or *not established*", affected code, branches, blast radius, suggested tier). 5. **When suggesting Tier A (new — answer 1): print the S15 Tier A evidence-note skeleton and state the manual path — regression test red→green, suite green, evidence note pasted into the Bug and the manually created PR; `/validate_plan` and `/prepare_pr` do not apply (no plan). `/commit` still applies (id from the branch).** |
| Persisted output | Optional `research/` doc; report is session output for the Bug work item. |
| Output schema | S9 (+S15 skeleton when Tier A). |
| Preconditions | Falsifiable Expected/Actual available. |
| Refusal conditions | Missing expected behaviour or affected version; asked to fix during `/debug` → decline, stay read-only. |
| Approval points | Developer records the tier and picks the target branch (oldest affected). |
| Verification | Branch impact from fetched git only; root cause backed by cited code or marked "not established"; out-of-reach items flagged for the user. |
| Next-command handoff | Tier B → `/plan_bugfix <id> <target> <report>`. Tier A → direct fix + S15 manual path. |
| Fresh-context resume | The report (in the work item) + any research doc; both self-contained. |
| Definition of Done | S9 report emitted; tier suggested; Tier A skeleton printed when applicable. |

### 2.10 `/plan_bugfix`

| Field | Contract |
| --- | --- |
| Purpose | Tier B mini-plan on a `bugfix/` branch — same approval gate as `/create_plan`, lighter template, **now structurally compatible with `/implement_plan` and `/validate_plan` (changed — audit §3.9)**. |
| Inputs | Bug id, target branch (oldest affected), accepted `/debug` report (pasted or path). Any missing → stop. |
| Authoritative sources | The debug report; the digest (triggered gate sections); repo `AGENTS.md`; `standards/examples/bugfix-walkthrough.md` **(new)**. |
| Files to read | The report; files it cites; the worked example. |
| May modify | `plans/bug-<id>-<slug>.md` (create); git branches. |
| Must not modify | Source, tests. |
| Ordered steps | 1. **`git fetch origin` (new — audit §3.9)**; create `git checkout -b bugfix/<id>-<slug> origin/<target>` so the fix forks off the *current* target; `workcheck branch`. 2. Decide the smallest correct fix; shared code touched → weigh one alternative and record why the choice wins. 3. Six gate questions with one-line evidence each (`multi-version: yes` when the report lists >1 branch); extract triggered digest sections only. 4. Write the **S4 v2 plan (changed)**: `## Acceptance expectations` = the Bug's Expected behaviour, quoted; **`## Phase 1: Failing regression test (red)`** — checkbox steps naming test project/name, Success criteria `Automated:` = the test command *showing the new test fail*, `Evidence:` line; **`## Phase 2: Fix (green)`** — checkbox steps naming files, criteria = test + suite green; plus Gate answers / Open decisions / Release note / Deviation log / Accepted gaps / Gate overrides. The red→green order the prose always required is now the structure itself. 5. Self-check `workcheck plan-gate`. 6. Commit the plan (`#<id> Add fix plan for <symptom>`). |
| Persisted output | `plans/bug-<id>-<slug>.md` committed on the bugfix branch. |
| Output schema | S4. |
| Preconditions | Tier B decided; target branch chosen by the developer. |
| Refusal conditions | Missing id/target/report; Tier A (skips this command entirely). |
| Approval points | Human sets `status: approved` — identical gate to `/create_plan`. |
| Verification | `workcheck plan-gate` v2 — the bug template now genuinely satisfies it (phases, criteria, checkable sections). |
| Next-command handoff | `/implement_plan` (red commit, then green commit — separate by default) → `/validate_plan` → `/commit` → `/prepare_pr`. |
| Fresh-context resume | The plan's two phases + checkboxes are the complete state. |
| Definition of Done | Structured mini-plan committed; gate fails only on `status: draft`. |

### 2.11 `/review_pr`

| Field | Contract |
| --- | --- |
| Purpose | Independent, read-only review of a PR branch in a worktree; paste-ready ADO comments with severity and remediation. |
| Inputs | Source branch; optional target (default: the plan's `target_branch`). |
| Authoritative sources | The diff vs merge base; the branch's plan; the digest — **including the new BR-CS curated coding-standard section (new — answer 2)**; BR-CODE for execution-discipline findings. |
| Files to read | The plan; diff hunks; surrounding code via `@investigator`. |
| May modify | Git worktrees (create, **and remove after the report — new; audit §3.10**). |
| Must not modify | Any file in the worktree or the main checkout. |
| Ordered steps | 1. `git fetch origin`; `git worktree add ~/wt/<repo>/<branch-slug> origin/<branch>` (reuse if present). 2. Read the plan; diff `git diff <target>...<branch>`. 3. Review (bulk exploration via S11 briefs): **Scope** — inside the plan's phases? incidental rewrites in touched files are findings too **(new)**; **Coding standard** — cite **digest ids only (BR-CS, BR-CODE)**; a suspected issue with no digest id lands as a *reasoned argument* for the human to attach the wiki rule id — **never fabricate `NC.*`-style ids (changed — audit §3.10)**; **Gates** — re-derive all six from the diff, one line each, not just security **(new — audit §6.2)**; **Tests** — promised tests present, assert behaviour, would fail on revert; **Validation honesty** — last Validation section's claims match the diff and quote real output. 4. Emit the S10 report: verdict from the severity map (§7); every finding = `file:line — [severity] [BR-id | reasoned] problem → concrete remediation` **(new — severity + remediation mandatory)**; reviewer to-do incl. the small test from the PR description. 5. **Remove the worktree** unless asked to keep it. |
| Persisted output | None — session output; the human decides what to post and votes in ADO. |
| Output schema | S10. |
| Preconditions | Branch exists on `origin`. **Run in a fresh session, never the implementing session (new — independence).** |
| Refusal conditions | No plan and no target derivable → ask; asked to fix the code → decline (read-only). |
| Approval points | None — advisory to the human reviewer. |
| Verification | Every finding has severity + remediation; every standard citation is a real digest id. |
| Next-command handoff | Human posts comments/votes; author loops back via `/implement_plan`+`/validate_plan` on `needs work`. |
| Fresh-context resume | Stateless — branch + plan + diff. |
| Definition of Done | S10 report emitted; worktree cleaned up. |

### 2.12 `/bootstrap_repo`

| Field | Contract |
| --- | --- |
| Purpose | Scaffold a new C# application repo to the team standard — deliberately mechanical, **and now honestly so (changed — audit §3.11)**. |
| Inputs | Optional subdomain/content descriptor; **optionally a pasted architecture baseline (component/project list) — the only sanctioned source for project stubs (new)**. |
| Authoritative sources | The repo name; the digest (BR-REPO incl. the **pinned `TargetFramework` value (new)**, BR-TEST); `standards/examples/build.yml` when it exists (else TODO markers, unchanged policy). |
| Files to read | The digest's BR-REPO/BR-TEST sections; the example pipeline if present. |
| May modify | The fresh repo: solution, props, projects, tests, pipeline, docs skeleton, repo `AGENTS.md`; commits on `main` (acceptable pre-pipeline). |
| Must not modify | Anything outside the repo. |
| Ordered steps | 1. Validate the repo name — `workcheck repo-name` **(new — mechanised)**; wrong → stop. 2. Derive descriptor/`RootNamespace`. 3. Scaffold the **invariant shell**: solution, `Directory.Build.props` (TFM from the digest pin, never "current LTS" from model memory **(changed)**), test projects (BR-TEST tooling), `pipelines/build.yml` (example or TODO markers), `documentation/`, `research/`+`plans/`, repo `AGENTS.md` (commands, target branch, `version:`, deviations "none"). 4. **Project stubs only from the pasted baseline; no baseline → skip stubs, add "define components with the architect" to the human to-do — never guess a project structure (new — audit §3.11)**. 5. Verify: `dotnet build` + `dotnet test` green on the skeleton; report actual output. 6. Commit in small groups (`#<id>` if a work item exists — ask if unknown). 7. Emit the human to-do list (pipeline, branch policies, coverage-gate proof, capture `build.yml` back into the config repo, Atlas/DDS, SBOM — plus stubs if skipped). |
| Persisted output | The scaffolded repo, committed. |
| Output schema | Repo layout per BR-REPO-2; to-do list as session output. |
| Preconditions | Freshly cloned, empty, correctly named repo. |
| Refusal conditions | Name FAIL; asked to invent components without a baseline. |
| Approval points | Baseline supply is the developer's decision point. |
| Verification | `workcheck repo-name`; green build/test quoted. |
| Next-command handoff | `/plan_feature` for the walking-skeleton Feature; converge on the Feature path once merged with gates active. |
| Fresh-context resume | The scaffold itself + to-do list; idempotent to re-run on the remainder. |
| Definition of Done | Shell green and committed; to-dos listed; nothing invented. |

---

## 3. Feature quality model

**Definition (unchanged, BR-WI-2/3):** a Feature is an independently testable vertical part of an Epic.

**Rejection rules** — `/plan_feature` refuses to decompose and proposes a re-cut when the Feature is:

- R1: a horizontal technical layer (fails verticality Q1/Q2);
- R2: only backend, frontend, database, infrastructure, or testing;
- R3: not traceable to functional requirements in the pasted description/Epic;
- R4: not independently testable through the public interface;
- R5: too large to verify coherently (anchor: more than ~6 PBIs, or its acceptance criteria cannot be demonstrated in one integrated test session — challenge the Epic slicing);
- R6: a project, vessel, repository, team, or release grouping in disguise (BR-WI-1; the maintenance-release Feature per BR-WI-7 is the sanctioned exception).

**Evidence rule (P1, new):** each verticality answer and each title check carries one line of evidence — Q1 names the observable behaviour *and the interface it is observed through*; Q3 lists the layers included. Bare YES/NO is rejected at the human gate.

**Required proposal elements** — every S2 Feature proposal contains all nine (new fields marked):

| # | Element | S2 field |
| --- | --- | --- |
| E1 | Customer or operational outcome | `Outcome:` line **(new)** |
| E2 | Observable behaviour | Verticality Q1 evidence + acceptance criteria |
| E3 | Requirements traceability | each acceptance criterion cites the description/Epic line it traces to, or is marked "(proposal)" **(new)** |
| E4 | Boundaries and exclusions | `Not in this Feature:` list **(new)** |
| E5 | Affected system areas | from the research doc, with refs **(new)** |
| E6 | Dependencies and risks | `Depends on / Risks:` lines **(new)** |
| E7 | Integrated verification method | how the Feature is verified end-to-end (Reqnroll over the public interface, user test) **(new)** |
| E8 | Reason it is vertical | the three evidenced verticality answers |
| E9 | Proposed PBIs | the PBI list (§4) |

**Sizing anchors (new — audit §4.3):** a Feature is typically 2–6 PBIs; a PBI is one repo and roughly 2–5 plan phases producing one reviewable diff. Recorded in the digest next to BR-WI-4 so it updates with the standard, not the commands.

**Calibration (new — answer 7):** `/plan_feature` reads `standards/examples/feature-breakdown.md` (the S-100 example: two accepted vertical Features, the rejected horizontal "data layer", the justified enabler PBI) before decomposing. Enabler PBIs remain PBIs of the Feature with a one-line justification tying them to observable behaviour — never standalone infrastructure Features.

---

## 4. PBI quality model

Every PBI must carry ten elements. They are split between proposal time (`/plan_feature`, one line each) and plan time (`/create_plan`, a section each) so nothing is stated twice:

| # | Element | Where it lives | Enforced by |
| --- | --- | --- | --- |
| 1 | Contribution to the parent Feature | proposal `contributes:` line → plan `## Overview` | human gate (P1 evidence) |
| 2 | Bounded scope | proposal `scope:` → plan `## What we're NOT doing` | plan-gate (section present) |
| 3 | Acceptance criteria | plan `## Acceptance expectations` — quoted from ADO; proposals marked "(proposal)", Given/When/Then or measurable **(new)** | plan-gate + acceptance-coverage check |
| 4 | Relevant architecture and standards | plan `## Affected areas and standards` **(new)** — triggered BR ids + key architectural constraints with `file:line` | plan-gate (section present) |
| 5 | Affected components and contracts | same section — every contract surface declared CHANGED / UNCHANGED / none (generalises BR-CON-1 to every plan) **(new)** | plan-gate; validation gate re-exam |
| 6 | Test expectations | per-phase test steps + `## Acceptance coverage` map **(new)** | plan-gate (map present, every expectation names a Phase) |
| 7 | Integration considerations | `## Affected areas and standards` + phase ordering (`Depends on:`) | human gate |
| 8 | Exclusions | `## What we're NOT doing` | plan-gate |
| 9 | Unknowns and risks | `## Open decisions` (blocking) + `## Risks` (accepted, with mitigation) **(new)** | plan-gate (Open decisions empty before approval) |
| 10 | Completion evidence | `## Validation — <date>` (S5) | pr-gate v2 |

Sizing: ≈1 week ⇒ 2–5 phases, one reviewable diff (digest anchor). Outside the range, `/create_plan` proposes a split/merge and stops for the developer — scope growth is a new PBI, never a bigger plan (BR-WI-5).

---

## 5. Task and plan quality model

**Tasks are the plan's phases** (unchanged bridge rule). Phase shape v2 — every phase states the eight Task facts:

```markdown
## Phase N: <verb + object naming the behaviour, not the layer>
Why: <one line — which acceptance expectation or plan goal this serves>
Depends on: <phase # or —>
- [ ] <change step — file/component, what changes>
- [ ] <test step — test project + name, behaviour asserted>
### Success criteria
- Automated: <exact command>
- Evidence: <filled when run — quoted final summary line>
- Manual: <what a human verifies, or —>
```

Mapping: *what changes* = the steps; *why* = the `Why:` line; *affected files/components* = named in every step; *tests* = the test steps; *verification* = `Automated:`; *expected evidence* = `Evidence:`; *dependencies* = `Depends on:`; *completion condition* = all boxes ticked and criteria green.

**Rejection rules (new — audit §4.5):**

- T1: a phase title that is a bare layer or activity — "implement backend", "update frontend", "add tests", "refactor code", "fix issues" — is rejected; titles name behaviour ("media detection and candidate-cell listing").
- T2: every step names at least a file, component, or test; `<step>` bullets naming none are rejected.
- T3: **a phase that adds behaviour includes that behaviour's tests** (audit §5.2). A deliberate separate test phase (e.g. a Reqnroll scenario phase) is allowed only with a stated reason on the phase's `Why:` line — the default is tests-with-behaviour, killing the back-load habit.
- T4: phase count anchor 2–5 (bug plans: exactly the red/green pair unless justified).

**Plan-level additions (S3):** `## Affected areas and standards`, `## Risks`, `## Acceptance coverage` (every expectation → phase → planned test — built at plan time, where a hole is cheap; audit §3.3), `## Gate answers` (six answers, one line of evidence each, consistent with frontmatter), `## Deviation log` (filled during implementation), `## Accepted gaps` (filled only by `--accept-gap`).

**Bugfix plan (S4) restructure (audit §3.9):** the mini-plan gains exactly the structure downstream commands dereference — quoted `## Acceptance expectations` (the Bug's Expected behaviour), two checkbox phases (red regression test, then fix) each with Success criteria and Evidence lines, plus the same Gate answers / Open decisions / Release note / Deviation log / Accepted gaps / Gate overrides sections. It stays one page; the red→green discipline is now structural, not prose.

---

## 6. Coding and testing rules

Two new digest sections give the model a coding standard it can actually see (audit §5.1, answer 2):

**BR-CS — curated C# coding standard subset (new).** Content curated by the toolkit maintainer from the wiki export during setup (answer 2): only rules that are clear, stable, and mechanically statable — naming, nullability, error handling, logging shape, DI registration conventions, async/cancellation conventions, Doxygen requirements. Same provenance model as the rest of the digest; the wiki stays the human source of truth; quarterly manual re-check; `/review_pr` cites BR-CS ids and explicitly states that broader coding-standard review may still require human judgment.

**BR-CODE — execution discipline (new; toolkit-native, marked as such in the digest header).** Consumed by `/implement_plan` (as a pre-edit checklist) and citable by `/review_pr`:

- BR-CODE-1: before editing a file, read it fully plus its nearest tests and at least one sibling doing something similar; match their patterns.
- BR-CODE-2: follow repository patterns over personal defaults — validation, error handling, logging, configuration, DI, async, and cancellation are done the way the surrounding code does them.
- BR-CODE-3: respect architecture and dependency boundaries (`## Affected areas and standards` names them); a boundary crossing is a mismatch, not an edit.
- BR-CODE-4: prefer the smallest correct implementation; no speculative abstractions, no configurability nobody asked for.
- BR-CODE-5: no new dependency without the third-party gate + Open-decision approval (existing rule, restated where the model codes).
- BR-CODE-6: public contracts (APIs, messages, schemas) are preserved unless the plan explicitly declares them CHANGED.
- BR-CODE-7: no placeholders, `TODO`s, fake/stub implementations, commented-out code, or dead code in committed work.
- BR-CODE-8: no unrelated cleanup — incidental reformatting/renames in touched files go to the Deviation log as flags, not edits.
- BR-CODE-9: tests assert behaviour a user or caller can observe; construct-and-assert-not-null or call-and-assert-no-throw tests are not tests.
- BR-CODE-10: mock-only tests that verify the mock was called, with no behavioural assertion, are rejected; prefer the test diamond (BR-TEST-1).
- BR-CODE-11: run the narrowest relevant check after each change; never claim a result you did not run and read.
- BR-CODE-12: ambiguity (unclear convention, two plausible patterns) is reported as a mismatch or Open decision — never resolved by inventing a convention.

**Test-quality checkpoint moved to where `status: done` is set (audit §5.3):** `/validate_plan` step 7 asks the revert question per acceptance-mapped test; `/review_pr` keeps its behaviour-not-implementation check as the independent second look.

---

## 7. Validation and review gates

**Validation verdicts (closed set, new):**

| Verdict | Meaning | pr-gate treatment |
| --- | --- | --- |
| `PASS` | Every required check run and green; every acceptance expectation evidenced (incl. revert answers); all six gate answers re-confirmed against the diff; gate checklists confirmed. | passes |
| `PASS WITH FOLLOW-UP` | Acceptance behaviour proven; only non-blocking gaps remain, each recorded in `### Follow-ups` with description + owner + work-item id or "(to create in ADO)". Examples: coverage tooling measures whole-repo only; quarantined flaky test with owner (BR-TEST-5); doc-expert review queued. | passes if every follow-up line is complete and placeholder-free |
| `FAIL` | Any required check failed **or was not run**; any expectation unevidenced; any material deviation. **A missing check is never a PASS.** | blocks; only a recorded S12 accepted-gap entry (via `--accept-gap`) proceeds |

**Adversarial protocol (audit §6.1):** the validator's framing is "find what is missing or weak"; every automated check quotes its final summary line verbatim (self-reported prose without a quoted line is a missing check); all six gate answers are re-examined against the actual diff — the wrongly-`no` contracts gate can no longer sail through (audit §6.2).

**Review gates:** every `/review_pr` finding carries **severity** and **concrete remediation**:

| Severity | Meaning | Verdict effect |
| --- | --- | --- |
| `blocking` | Must be fixed before merge (defect, contract break, security, missing promised test) | any → `needs work` |
| `important` | Should be fixed; may merge with a tracked follow-up | any (no blocking) → `approve with comments` |
| `minor` | Nit; author's discretion | only minors → `approve` |

Citations are digest ids (BR-CS/BR-CODE/BR-SEC/…) or explicitly `reasoned` — fabricated wiki ids are eliminated by construction (audit §3.10). Independence: review runs in a fresh session, read-only, in a disposable worktree.

---

## 8. Handoff schemas

Compact, copy-shaped (the idiom the model already handles). New/changed elements marked.

**S1 — research doc** (as today) + rule: reuse requires a 2-citation spot-check; frontmatter `date:` drives the staleness check **(new)**.

**S2 — Feature proposal (session output, changed):**

```markdown
## Feature <id>: <title> — proposal
Outcome: <customer/operational outcome, one line>
### Verticality (evidence per answer)
1. YES — observable via <interface>: <behaviour>   2. YES — <…>   3. YES — layers: <list>
### Acceptance criteria
- Given … When … Then … (traces to: <description line | "(proposal)">)
### Affected areas
- <area — file/service refs from research>
### Not in this Feature
- <exclusion>
### Depends on / Risks
- <dependency or risk — mitigation>
### Integrated verification
<how the Feature is verified end-to-end through the public interface>
### PBIs
1. <title passing the three title checks — evidence one line>
   contributes: <…> — scope: <…> — acceptance: <G/W/T or measurable> — depends on: <# or —>
### Flags
- <anything horizontal, >1 week, >1 repo, or unclear — with the suggested split>
```

**S3 — PBI plan (changed):** frontmatter (`work_item`, `parent_feature`, `branch`, `target_branch`, `status`, `gates`) + sections in order: Overview · Acceptance expectations · **Affected areas and standards** · Current State · What we're NOT doing · **Risks** · **Acceptance coverage** (`- <expectation> → Phase <n> → <planned test>`) · Phases (§5 v2 shape) · **Gate answers** (`- security: no — <evidence>` ×6) · Gate checklist — \<gate\> (per yes) · Open decisions · Release note · **Deviation log** · **Accepted gaps** · Gate overrides · Validation (appended).

**S4 — bugfix plan (changed):** §5's restructure — Acceptance expectations (Bug's Expected, quoted) · Fix approach · What we're NOT doing · Phase 1 red / Phase 2 green (checkboxes + criteria + Evidence) · Gate answers · Open decisions · Release note · Deviation log · Accepted gaps · Gate overrides.

**S5 — Validation section (changed):**

```markdown
## Validation — <today>
### Verdict: <one of: PASS / PASS WITH FOLLOW-UP / FAIL>
### Checks run
- <command> — exit <n> — "<final summary line, quoted verbatim>"
### Phases
- Phase 1: PASS | FAIL — <evidence>
### Coverage
- line <n>% / branch <n>% (scope: whole-repo | new code) vs 80/80 — met | not met | not measurable: <why>
### Gate re-examination
- security: no — confirmed against diff: <one line>   (×6)
### Gate checklists
- <gate> — <item>: confirmed | n/a (<why>) | FAILED
### Acceptance expectations → evidence
- <expectation>: <test name | file:line | manual item> — reverts red because it asserts <behaviour>
### Deviations
- <planned vs actual, refs>
### Follow-ups        <!-- PASS WITH FOLLOW-UP only -->
- <gap> — owner: <who> — work item: <id | (to create)>
### Manual verification (tester handoff)
- [ ] <step — expected observation>
```

The template's verdict line is a placeholder, so an unfilled copy can no longer satisfy the gate (audit §6.3).

**S6 — commit message:** `#<id> <imperative summary explaining why>`; id must equal the branch id and the plan's `work_item` **(changed)**; no AI attribution.

**S7 — PBI/bugfix PR content:** as today (title, what & why, how to test, validation evidence, release note, policy + merge-through reminders, board update) — validation evidence now quotes the verdict token and summary lines **(changed)**.

**S8 — feature verification report:** criteria (from S13/paste, never memory) → scenario/test/user-test map; child-PBI table (id — plan — status — last verdict); aggregated tester handoff; suite/coverage/Doxygen actuals; MadCap topics updated/missing; title; policy reminders; attach instruction.

**S9 — bug report:** unchanged (Expected/Actual/Reproduction/Root cause/Affected code/Branches/Blast radius/Suggested tier).

**S10 — review report (changed):**

```markdown
## Review: <branch> → <target>
### Verdict: approve | approve with comments | needs work
### Findings
- `file:line` — [blocking|important|minor] [BR-… | reasoned] <problem> → fix: <concrete remediation>
### Gate re-derivation
- <gate>: <matches plan? one line>   (×6)
### Reviewer to-do
- [ ] Run a small test: <how, from the PR description>
```

**S11 — subagent brief (new):**

```text
Question: <one focused question>
Scope: <paths / keywords / branch to search>
Return: <the exact fields the report must contain>
Limits: ≤15 reads; snippets ≤10 lines.
```

Run-brief variant (suite/coverage runs): `Run: <command>` → Return: command, exit code, totals (passed/failed/skipped), failing test names, artifact paths, final summary line verbatim.

**S12 — accepted-gap entry (new — answer 3),** written only by `/prepare_pr --accept-gap` into `## Accepted gaps`:

```markdown
- date: <YYYY-MM-DD> — check: <failing workcheck line> — justification: <non-empty text>
  — accepted-by: <name/role or "developer in session"> — follow-up: <work item | (none)>
```

**S13 — adopted decomposition record (new — answers 4/6),** appended to the Feature research doc:

```markdown
## Adopted Feature decomposition — <date>
<!-- factual design record; the ADO board remains the source of truth for status -->
### Feature <id>: <title>
### Verticality evidence
### Acceptance criteria (adopted; trace per line)
### PBIs
- <title> — contributes: <…> — acceptance: <…> — ADO id: <filled when reported>
### Rejected alternatives / Assumptions
```

**S14 — tester handoff:** the `Manual verification` list of S5/S8 — each item is one observable step with its expected observation.

**S15 — Tier A evidence note (new — answer 1),** session output printed as a skeleton by `/debug`, filled by the developer after the direct fix, pasted into the Bug and the manually created PR:

```markdown
## Tier A fix evidence — Bug <id>
- Fix: <file:line — one-line summary>
- Regression test: <name> — red at <pre-fix sha>: "<quoted failure>" → green: "<quoted pass>"
- Full suite: <command> — "<final summary line>"
- Coverage: <figures | not measured — <why>>
- Release note: <one paragraph, British English>
```

---

## 9. Qwen context strategy

**What loads when (the budget):**

| Moment | Loaded | Deliberately not loaded |
| --- | --- | --- |
| Every session | `AGENTS.md` (~75 lines) + the invoked command file | the digest, examples, other commands |
| A gate answers *yes* | that gate's digest **section only**, via extraction **(changed)** | the other digest sections |
| Decomposition/phasing step | the one relevant `standards/examples/*.md` file | the other examples |
| Suite/coverage runs | the S11 run-brief *result* | raw TRX/console output (stays in the subagent) |

**Digest section extraction (new):** commands replace the whole-file `cat` with a section extract, e.g.
`bash -c 'sed -n "/^## BR-SEC/,/^## BR-/p" "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
— the pattern is documented once in `AGENTS.md`; each command inlines its concrete line (Qwen copies better than it adapts).

**Worked examples on demand (answer 7):** three files under `standards/examples/`, each ≤60 lines, read at exactly one step of one command (`feature-breakdown.md` ← `/plan_feature` step 3; `pbi-plan-phases.md` ← `/create_plan` step 7; `bugfix-walkthrough.md` ← `/plan_bugfix` step 4). Commands keep only micro-examples inline (one good/bad phase title pair; one evidenced verticality answer).

**Subagent briefs (S11):** every delegation names the question, scope, required report fields, and caps — vague briefs are the root cause of vague research (audit §3.1). Reports feeding a persisted artifact get the 2-citation spot-check; `AGENTS.md`'s "do not re-read what it read" is amended to "…after the spot-check".

**Session seams (answer 5):** recommended workflow documented in `/implement_plan` and the README — one session to plan; one session per 1–2 implementation phases; a fresh session for validation; a fresh session (ideally a different person's) for review. The committed plan is the only state carrier, which the checkbox/status machinery already guarantees.

**Determinism:** subagents stay at `temperature: 0.2`; every verdict vocabulary is a closed set; every persisted artifact is copy-shaped; ordered steps stay short and imperative; heredoc/Edit-over-Write runtime rules unchanged.

**Output budget anchors:** research ≤150 lines; plan ≤250; Validation section ≤60 — anchors, not hard rules, stated where each artifact is written.

---

## 10. Automated checks (`workcheck` v2 + friends)

All deterministic; nothing here pretends to judge quality (P10). `[+]` = new, `[~]` = changed.

| Check | Semantics |
| --- | --- |
| `branch` | Unchanged: branch matches BR-GIT-2 / base regex; plan's `branch:` cross-check when given. |
| `commit-msg` `[~]` | Shape `^#\d+ \S` **plus**: message id == branch id when the branch carries one; == plan `work_item` when a plan is passed (audit §8.3). Branch without id → shape check + NOTE line. |
| `plan-gate` `[~]` | Today's checks **plus**: `parent_feature` present and numeric for `pbi-*` files; every `## Phase` has `### Success criteria` with an `Automated:` line; for each `gates.X: yes` a `## Gate checklist — X` section exists; `## Acceptance coverage` present with every bullet containing `Phase \d` (`pbi-*` only); `## Gate answers` present with six lines whose yes/no match the frontmatter; placeholder scan (below) over the plan body (audit §8.5). |
| `pr-gate` `[~]` | Reads the **last** `## Validation` section (audit §8.2); verdict line must match `^###\s*Verdict:\s*(PASS|PASS WITH FOLLOW-UP|FAIL)\s*$` — the unfilled template no longer passes; `PASS` → PASS; `PASS WITH FOLLOW-UP` → PASS only if `### Follow-ups` is non-empty and placeholder-free; `FAIL` → PASS only if an S12 entry in `## Accepted gaps` is dated on/after the last Validation date with a non-empty justification (then `VERDICT: PASS (accepted gap)`); placeholder scan over the last Validation section; `## Release note` non-empty. |
| `feature-gate` `[+]` | Args: feature id, expected child-PBI ids, `<version>`. Per id: a `plans/pbi-<id>-*.md` with matching `work_item` and `parent_feature` exists; `status: done`; last Validation verdict PASS/PWFU; `documentation/release-notes/<version>/pbi-<id>.md` exists (BR-DOC-3). Ids without plans **and** plans (with this `parent_feature`) not in the list are both FAILs — silent omission becomes loud (audit §3.8). |
| `repo-name` `[+]` | Repo directory name vs BR-REPO-1: `^(P\d+\.)?[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*){1,}$`, ≤64 chars. Used by `/bootstrap_repo`. |

**Placeholder scan `[+]`:** angle-bracket template tokens (`<lower-case phrase>`) outside fenced code blocks and inline code spans. Known residual risk: exotic prose containing literal `<…>`; acceptable — a false FAIL is visible and cheap, a false PASS is not (see Open question 5).

**Fixture tests `[+]` (audit §8.4):** `tests/workcheck/` at the repo root — fixture plans (valid, stub-verdict, stale-PASS-then-FAIL, gate-yes-no-checklist, placeholder-laden, bug plan, feature-gate sets) plus a runner. Placed **outside `opencode/`** so OpenCode never loads it as a tool. Run manually (`bun test tests/` — Bun ships with OpenCode; fallback `node --experimental-strip-types`). The §8.2 defects are exactly what this suite would have caught.

**`list.ts` cap `[+]` (audit §8.7):** cap output at 200 entries with a `… +N more (narrow with the glob tool)` tail.

**Stays human/model judgment (unchanged — audit §8.6):** verticality and title quality; sizing; whether phases cover expectations *well*; code quality against BR-CS; test meaningfulness; architecture conformance. The mechanical assist for each is P1's forced evidence — never a text heuristic.

---

## 11. Proposed files to change

| File | Change (audit ref) |
| --- | --- |
| `opencode/commands/research_codebase.md` | S11 briefs; spot-check step; commit step + branch guidance; reuse/staleness rule (§3.1) |
| `opencode/commands/plan_feature.md` | Example read; evidenced verticality/title checks; S2 nine-element proposal; sizing anchors; G/W/T PBI acceptance; S13 record + id capture (§3.2, §4, answers 4/6/7) |
| `opencode/commands/create_plan.md` | Gate answers with evidence; acceptance-coverage map; phase shape v2 + per-phase tests + count anchor; section-extract digest reads; example read; spot-check on research reuse (§3.3, §4, §5) |
| `opencode/commands/implement_plan.md` | Baseline step; BR-CODE pre-edit checklist; no-incidental-cleanup rule; Deviation log; Evidence lines; quiet-narrow vs delegated-suite split; session-per-phase guidance (§3.4, §5.4–5.5, answers 5/8) |
| `opencode/commands/validate_plan.md` | Adversarial framing; three-outcome verdict; missing-check-is-FAIL; revert question; gate re-examination; delegated run-brief; quoted summary lines; last-section rule (§3.5, §6, answer 8) |
| `opencode/commands/commit.md` | Point at `workcheck commit-msg` v2 (id cross-check) (§3.6) |
| `opencode/commands/prepare_pr.md` | Remove conversational escape; `--accept-gap` + S12; Tier A refusal pointer; feature mode: S13/paste inputs + `feature-gate` (§3.7–3.9, answers 1/3/6) |
| `opencode/commands/debug.md` | `git fetch origin` before branch impact; S15 skeleton on Tier A; corrected Tier A next-steps (§3.9, answer 1) |
| `opencode/commands/plan_bugfix.md` | Fetch + branch off `origin/<target>`; S4 v2 structured template; evidenced gate answers; example read (§3.9) |
| `opencode/commands/review_pr.md` | BR-CS/BR-CODE citations or reasoned arguments (no wiki-id fabrication); severity + remediation per finding; all-six gate re-derivation; fresh-session independence; worktree cleanup (§3.10, §6, answer 2) |
| `opencode/commands/bootstrap_repo.md` | Baseline-or-refuse for project stubs; TFM from digest pin; `workcheck repo-name` (§3.11) |
| `opencode/AGENTS.md` | Amend line 30 (spot-check before trusting reports that feed persisted artifacts); S11 brief rule; session-hygiene note; digest section-extraction pattern |
| `opencode/standards/binding-rules.md` | New BR-CS (curated) + BR-CODE (toolkit-native, header note) sections; sizing anchors at BR-WI-4; pinned TFM at BR-REPO; new `[MECH]` markers for v2 checks |
| `opencode/tools/workcheck.ts` | v2 checks per §10 |
| `opencode/tools/list.ts` | 200-entry cap |
| `README.md` | Tier A manual path (S15) replacing the unexecutable route; "each writing to disk" clause softened; workcheck description incl. pr/feature gates; session-per-phase workflow note (§9) |
| `CLAUDE.md` | One line: workcheck's documented rule set grew (keep digest/tool master-copy note in sync) |

Migration note: plan-gate v2's structural checks apply to new plans; in-flight plans are retrofitted (the sections are additive) or proceed under a recorded `--force` — the existing escape, used as designed.

## 12. Proposed files to add, merge, or remove

**Add:**

| File | Content | Consumer |
| --- | --- | --- |
| `opencode/standards/examples/feature-breakdown.md` | The S-100 worked example (adapted from `workflow-review/03` §7.1): two vertical Features, the rejected horizontal cut, the justified enabler PBI | `/plan_feature` step 3 |
| `opencode/standards/examples/pbi-plan-phases.md` | §7.2 adapted to phase shape v2, plus one rejected phase ("Implement the service") rewritten correctly | `/create_plan` step 7 |
| `opencode/standards/examples/bugfix-walkthrough.md` | §7.3 adapted to the S4 v2 template (red/green phases) | `/plan_bugfix` step 4 |
| `tests/workcheck/` (repo root, outside `opencode/`) | Fixture plans + runner per §10 | maintainer, run manually |

`standards/examples/build.yml` remains deferred until the first proven pipeline run (existing policy, unchanged).

**Merge:** none. **Remove:** none — the command set, agents, and tools all survive.

## 13. Open questions

1. **BR-CS initial content.** The structure is designed here; the actual curated rule list must come from the wiki export (maintainer, during the change pass — answer 2 assigns this). Which rule families make the first cut?
2. **Pinned `TargetFramework` value** for BR-REPO — the maintainer supplies the current team LTS; the design only removes "current LTS" from model memory.
3. **Severity vocabulary** — `blocking / important / minor` is proposed; confirm it matches (or should map onto) the team's ADO review conventions before it lands in paste-ready comments.
4. **Follow-up work-item timing** — PASS WITH FOLLOW-UP allows "(to create in ADO)" at validation time; should the pr-gate additionally require real ids (strict) or is the PR description reminder enough (proposed)?
5. **Placeholder-scan tolerance** — the fence/inline-code exclusion handles generics; is a rare false FAIL on literal `<…>` prose acceptable (proposed: yes), or should the scan be limited to the Validation section and frontmatter-adjacent sections only?
6. **Research staleness window** — spot-check always on reuse; forced refresh proposed at >30 days or a failed spot-check. Confirm the number.
7. **Test runner for `tests/workcheck/`** — `bun test` (proposed; Bun ships with OpenCode) vs `node --experimental-strip-types`. Depends on what the dev boxes reliably have.
8. **`/prepare_tier_a_pr`** — deferred per answer 1 (manual path + S15 now). Revisit after a few real Tier A bugs show whether the manual path is followed in practice.
9. **Sizing anchor numbers** — 2–6 PBIs per Feature, 2–5 phases per PBI are proposed calibrations; confirm against the team's actual history before they anchor Qwen's output.

You're right. Here is the complete answer as raw Markdown:

````md
## Recommended Decisions

### 1. BR-CS Initial Content

The first BR-CS version should include only rules that are clear, broadly applicable, and actionable by the agent.

Include these rule families in the first cut:

- Naming and code organization
- Nullability and defensive coding
- Async/await and cancellation-token usage
- Dependency injection and service lifetimes
- Exception handling and logging
- API contracts and backward compatibility
- Persistence, transactions, and data-access boundaries
- Testing expectations
- Security-sensitive coding practices
- Explicitly prohibited patterns and known team-specific pitfalls

Do not attempt to mirror the complete coding-standard wiki.

The maintainer should curate the actual rules from the current wiki export during the change pass.

---

### 2. Pinned `TargetFramework` for BR-REPO

The maintainer should supply the exact team-approved `TargetFramework` during the change pass.

The digest must use a concrete value rather than wording such as:

```text
current LTS
```

This prevents the model from relying on potentially outdated model knowledge.

Existing applications should retain their current target framework unless:

- upgrading is explicitly part of the requested work;
- the repository standards require an upgrade;
- an approved ADR specifies another target framework.

For new applications, use the exact team-approved target framework recorded in BR-REPO.

---

### 3. Severity Vocabulary

Use the following severity levels:

- `blocking`
- `important`
- `minor`

Definitions:

#### Blocking

Must be resolved before merge.

Use this for findings such as:

- correctness defects;
- security issues;
- broken acceptance criteria;
- architectural violations;
- missing required tests;
- failed mandatory gates.

#### Important

Should normally be resolved before merge unless explicitly accepted with justification.

Use this for findings such as:

- maintainability risks;
- incomplete error handling;
- unclear ownership boundaries;
- significant duplication;
- weak but not immediately breaking test coverage.

#### Minor

A non-blocking improvement or suggestion.

Use this for findings such as:

- naming improvements;
- readability suggestions;
- small simplifications;
- optional cleanup.

Before these labels are exposed in paste-ready ADO comments, confirm whether the team already uses another review vocabulary.

If the team has existing terminology, map:

| Toolkit severity | Team review term |
|---|---|
| `blocking` | Team equivalent |
| `important` | Team equivalent |
| `minor` | Team equivalent |

If no established convention exists, adopt `blocking`, `important`, and `minor`.

---

### 4. Follow-Up Work-Item Timing

`/validate_plan` may temporarily record a follow-up as:

```text
ADO work item: to create
```

This is acceptable during validation because the follow-up may only become clear after implementation or testing.

However, `/prepare_pr` should require a real ADO work-item ID before returning:

```text
PASS WITH FOLLOW-UP
```

A PR-description reminder alone is not sufficient because the follow-up can easily be forgotten after merge.

The expected flow is:

1. `/validate_plan` identifies the accepted follow-up.
2. The developer creates the ADO work item.
3. The real work-item ID is added to the plan.
4. `/prepare_pr` verifies that the ID exists.
5. The PR may then receive `PASS WITH FOLLOW-UP`.

An exception should only be possible through the accepted-gap mechanism, with an explicit justification recorded in the plan.

Example:

```text
Accepted gap:
- Gate: Missing follow-up work-item ID
- Justification: ADO is temporarily unavailable
- Owner: Developer
- Required action: Create and link the work item before merge
```

---

### 5. Placeholder-Scan Tolerance

Keep placeholder scanning across the complete plan.

Do not limit scanning only to:

- the Validation section;
- frontmatter;
- sections adjacent to frontmatter.

Unresolved placeholders may exist anywhere in the plan and can affect implementation quality.

Exclude the following from scanning where practical:

- fenced code blocks;
- inline code;
- recognized XML;
- recognized HTML;
- generic type syntax;
- command examples;
- literal examples that are clearly not template placeholders.

The scan should report:

- the exact matched text;
- the file;
- the line number;
- the surrounding context.

Example failure:

```text
Placeholder detected:
File: plans/feature-123.md
Line: 84
Match: <owner>
Context: Follow-up owner: <owner>
```

A rare false failure on literal `<...>` prose is acceptable.

It is preferable to have an occasional explainable false failure rather than allow unresolved placeholders to pass silently.

Where possible, prioritize recognizable placeholder forms such as:

```text
<TODO>
<owner>
<insert value>
<decision required>
TBD
TODO
FIXME
REPLACE_ME
```

Do not treat every arbitrary angle-bracket expression as invalid when it can be recognized as:

- a generic type;
- XML;
- HTML;
- a valid code fragment.

---

### 6. Research Staleness Window

Always perform a lightweight spot-check when reusing existing research.

A full refresh is required when:

- the research is older than 30 days;
- the spot-check finds a mismatch;
- relevant source files have materially changed;
- repository architecture has changed;
- dependencies have changed;
- team standards have changed;
- requirements or acceptance criteria have changed;
- an ADR supersedes the research;
- the research references obsolete branches, APIs, or components.

Use 30 days as the default staleness threshold.

Recommended rule:

```text
Research age <= 30 days:
- Perform a spot-check.
- Reuse when the spot-check passes.

Research age > 30 days:
- Force a refresh.

Spot-check failure at any age:
- Force a refresh.
```

The 30-day threshold should be configurable for repositories or domains that change faster.

Examples of subjects that may need a shorter window:

- dependency versions;
- external APIs;
- security guidance;
- CI/CD templates;
- rapidly changing platform services;
- active migrations.

---

### 7. Test Runner for `tests/workcheck/`

Do not select Bun solely because it ships with OpenCode.

The test runner must be reliably available on:

- developer machines;
- CI agents;
- supported local environments;
- the environments used by Qwen and OpenCode workflows.

Recommended priority:

1. Use the repository's existing standard test runtime.
2. Use Bun only if Bun is an explicit team prerequisite.
3. Otherwise, use a pinned and supported Node.js version.
4. Prefer plain JavaScript tests when this avoids reliance on experimental TypeScript execution.

Avoid depending on:

```bash
node --experimental-strip-types
```

unless the team pins a Node.js version that supports it consistently across local development and CI.

Recommended decision:

```text
Use Node.js as the default runtime for tests/workcheck/.

Write the workcheck tests in plain JavaScript unless the repository already has a stable TypeScript test setup.

Use Bun only when it is formally added to the supported development and CI toolchain.
```

This prevents the toolkit from depending implicitly on OpenCode's bundled runtime.

---

### 8. `/prepare_tier_a_pr`

Keep `/prepare_tier_a_pr` deferred.

For now:

- Tier A bugs do not require a plan.
- Tier A bugs should not create a plan-like stub.
- The README must document the lightweight manual PR path.
- The required Tier A checks must be included in S15.
- The team should observe whether the manual path is followed consistently.

The manual Tier A flow should include:

1. Confirm that the bug qualifies as Tier A.
2. Implement the smallest safe correction.
3. Run focused tests.
4. Confirm that no architecture or public-contract change was introduced.
5. Record validation evidence in the PR description.
6. Link the relevant ADO item.
7. Prepare the PR manually.

Do not add a dedicated command before there is evidence that one is needed.

Revisit `/prepare_tier_a_pr` after several real Tier A bugs.

Add the command only when one or more of the following are observed:

- developers frequently skip required checks;
- PR descriptions are inconsistent;
- validation evidence is repeatedly missing;
- manual preparation causes unnecessary repetition;
- Tier A classification is frequently misused.

---

### 9. Sizing Anchors

Use the following provisional sizing anchors:

```text
Feature:
- Normally 2–6 PBIs

PBI:
- Normally 2–5 implementation phases
```

Treat these as heuristics, not validation gates.

The agent must not split or combine work merely to satisfy these numbers.

Work outside these ranges is acceptable when justified by:

- vertical slicing;
- deployability;
- domain boundaries;
- implementation risk;
- independent validation points;
- context-size constraints;
- release boundaries;
- ownership boundaries;
- external dependencies;
- migration sequencing.

The more important rules are:

#### Feature decomposition

Each PBI should:

- deliver a coherent vertical outcome;
- have independently understandable acceptance criteria;
- be testable;
- be reviewable;
- avoid unnecessary dependency on unfinished sibling PBIs;
- provide demonstrable value or risk reduction.

#### PBI phase decomposition

Each phase should:

- have a clear purpose;
- have a bounded scope;
- end with a verification point;
- leave the repository in a coherent state;
- be resumable in a fresh session;
- avoid mixing unrelated concerns.

Before describing the sizing anchors as team-calibrated standards, review recent team history.

Recommended calibration sample:

- 5–10 recently completed Features;
- 10–20 recently completed PBIs;
- examples from both new applications and existing applications;
- examples covering bugs, features, architecture work, and migrations.

Until that review is complete, label the numbers as:

```text
Default guidance, not a team-enforced limit.
```
````

---

*This document designs; it does not modify. Every element stays inside the existing architecture — same 11 commands, same artifacts, same read-only subagents, same ADO-as-source-of-truth model — and every change traces to `toolkit-review/01-quality-audit.md` or its recorded author answers.*
