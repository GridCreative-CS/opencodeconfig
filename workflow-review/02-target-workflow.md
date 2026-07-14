# Target Workflow — Work-Item-Driven Development with Qwen/OpenCode

**Date:** 2026-07-10
**Status:** Design only. No workflow files are modified by this document; file-level changes are the next pass.
**Builds on:** `workflow-review/01-current-state-audit.md` (including the author's answers recorded in its §9).

**Design constraints confirmed by the author:**

| # | Constraint |
| --- | --- |
| 1 | `research/` and `plans/` artifacts are committed to the product repo. |
| 2 | The plan-review gate is enforced: `/implement_plan` refuses while "Open decisions" is non-empty; a `--force` override requires written justification and records the bypass. |
| 3 | `/local_review` is a GitHub-era leftover; replace it around Azure DevOps PRs. |
| 4 | No Azure DevOps tooling is reachable from the agent yet; **work-item ids and work-item content are supplied by the developer as command arguments or pasted text**. Future ADO integration is planned. |
| 5 | The wiki stays the human source of truth; the agent gets a concise, version-controlled binding-rules digest, with deterministic rules encoded in validation logic. |
| 6 | The team uses PBI branches. |
| 7 | Primary stack is C#. |
| 8 | Maintenance-branch merge-through may be executed by someone else; the workflow must flag it, not own it. |
| 9 | Per-PBI release notes live in **both** the work item and the repo. |

---

## 1. Workflow principles

1. **Azure DevOps is the planning source of truth.** Epics, Features, PBIs, Tasks, and Bugs live on the board. The repo never hosts a parallel backlog. The only planning-adjacent artifacts committed to a repo are (a) *research documents* — factual, point-in-time maps of the codebase — and (b) *PBI plan documents* — the developer's Task-level working notes for exactly one PBI. Everything else the agent drafts (Feature definitions, PBI breakdowns, bug reports) is **session output that the developer transcribes into Azure DevOps**, which then becomes the canonical copy.

2. **Context is the scarce resource; the ACE-FCA core stays.** The local model (Qwen3.6 on the DGX Spark) is sequential and context-poor. The existing discipline is preserved unchanged: push exploration >3 reads / >2 greps into read-only subagents; write research and plans to disk; start each step from a clean, curated context; keep the three narrow read-only subagents (`investigator`, `architect`, `boundaries`) and do not grow a persona roster.

3. **Human review is front-loaded onto the highest-leverage artifacts.** "A bad line of code costs a few lines; a bad plan costs hundreds; bad research costs thousands." The human gates are: Feature/PBI breakdown (before items enter ADO), plan approval (before implementation), and PR review (per the Git Development Standard). Gates are *enforced by the commands*, not left to discipline (§10).

4. **The agent never invents facts it cannot verify.** Standing prohibitions at every step: never invent work-item ids, requirement details, acceptance criteria, affected versions, coverage numbers, or test results. If an input is missing, the step stops and asks the developer — this is the one sanctioned exception to "resolve questions through research, not by asking": *work-item and requirement content cannot be researched locally and must come from the human*.

5. **Ceremony scales with risk.** Conditional gates (security, third-party libraries, contracts, documentation, multi-version impact) are selected by explicit yes/no trigger questions in the plan template (§10.5), not applied wholesale. Bugs get a proportionate path with an explicit trivial-fix tier (§5).

6. **Deterministic rules are code, not prose.** Branch-name patterns, the `#00000` commit prefix, the 80% coverage thresholds, and plan-gate checks are validated mechanically inside commands (regex/exit-code checks in `bash` steps or a small custom tool), because a weak model follows a failing check more reliably than a paragraph of instructions.

7. **The team's vocabulary wins.** Epic / Feature / PBI / Task / Bug as defined by the team (§7); the workflow's own load-bearing terms — *research*, *plan*, *phase*, *"What we're NOT doing"* — are kept, with one explicit bridge: **a plan belongs to exactly one PBI, and the plan's phases are the PBI's Tasks** (§7.4).

8. **Work is done at PR completion, not at local commit.** Every path ends with a pull request into the correct target branch under the correct review policy. The workflow prepares the PR (description, evidence, release note); the developer creates and completes it in Azure DevOps.

9. **Runtime workarounds are preserved as-is.** Edit-over-Write, heredoc-for-config, the custom `list` tool, and read-only subagent permissions exist because of the local runtime, and remain untouched by this redesign (the stale "there is no `list` tool" paragraph in `AGENTS.md` gets reconciled — a documentation fix, not a behaviour change).

### Explicitly not adopted (from the reference toolkit and elsewhere)

- No repo-file backlog (`delivery-plan.md`, feature-spec folders).
- No multi-agent persona roster.
- No parallel ADR/architecture pipeline — architectural decisions go to the Enterprise Architecture wiki / Decision Log via the Architecture Board.
- No per-part compliance-report ceremony; gates are few and enforced.
- No toolkit terminology (slices, parts, modes).

---

## 2. Roles and responsibilities

| Role | Who | Responsibilities in this workflow |
| --- | --- | --- |
| **Developer (human)** | The person driving OpenCode | Supplies work-item ids and content; transcribes agent drafts into Azure DevOps; reviews and approves plans (flips `status: approved`); resolves "Open decisions"; creates/completes PRs; sets branch policies; owns all pushes. Final authority on every decision the agent surfaces. |
| **OpenCode agent (main session)** | Qwen3.6 via OpenCode | Executes commands; performs research, planning, implementation, validation; drafts Feature/PBI breakdowns, bug reports, PR descriptions, release notes; runs deterministic checks. May edit files and run bash; may not push to protected branches (policies prevent it anyway) and may not mark its own gates as passed. |
| **Read-only subagents** | `investigator`, `architect`, `boundaries` | Disposable exploration under `edit: deny, write: false`. Return compact factual reports. Unchanged from today. |
| **Reviewing developer** | Teammate | Reviews PBI→feature PRs (code review lives here) and bugfix PRs; cites C# Coding Standard rule ids in comments. |
| **Tester** | Team tester | User tests at feature→main/maintenance PRs and bugfix PRs (after dev approval); signs off even when no user tests apply. Receives the plan's "Manual verification" list as handoff input. |
| **Technical product manager / team lead** | — | Approves temporary coverage waivers (logged in the Decision Log); agrees short-term testing exceptions; decides maintenance merge-through ownership. |
| **Architecture Board** | — | Gate for greenfield architecture baselines and new subdomains; decisions recorded in the EA wiki, not in the repo. |
| **Documentation expert** | — | Edits developer-written MadCap topics for consistent style. |

The agent's remit boundary in one sentence: **the agent produces drafts, diffs, and evidence; humans produce decisions, work items, and approvals.**

---

## 3. Authoritative information sources

Precedence when sources conflict: **1 beats 2 beats 3 …** A lower source that contradicts a higher one is stale or wrong; the agent must flag the conflict, not pick silently.

| # | Source | Authoritative for | Agent access |
| --- | --- | --- | --- |
| 1 | **Azure DevOps work items** | Scope, acceptance criteria, priority, parent/child links, affected versions | None yet — content is pasted or summarised by the developer into command arguments; the id is always supplied by the developer |
| 2 | **The product repo (code + tests + pipeline)** | What the software actually does today | Full read; edits per plan |
| 3 | **Enterprise Architecture wiki** | Standards (human-readable), reference architecture, Decision Log | None assumed — represented to the agent by #4 |
| 4 | **Binding-rules digest** (version-controlled in the OpenCode config, sourced from `STANDARDS_DIR` exports) | The subset of standards the agent must enforce: branch names, `#00000`, coverage thresholds, test tooling defaults (xUnit/Shouldly/NSubstitute/Reqnroll), solution structure, British English, secure-coding checklist, third-party checklist | Full read; deterministic rules also hard-coded in command validation logic |
| 5 | **Per-repo `AGENTS.md`** (in each product repo) | Repo facts the model must not guess: solution path, test/coverage commands, current target branch, documented deviations from standards | Full read; OpenCode loads it natively |
| 6 | **`research/` documents** | Point-in-time facts about the codebase (dated; must be re-verified against #2 when older than the code they describe) | Full read/write |
| 7 | **`plans/` documents** | The developer's Task-level breakdown for one PBI; authoritative for *intended* implementation only until superseded by code | Full read/write |

Rules:

- Work-item **content is never invented**. A command that needs a Feature/PBI/Bug description and did not receive one stops and asks.
- Research documents are *facts about the past*; before relying on one, the agent spot-checks one or two of its claims against the code (cheap: the doc cites `file:line`).
- The binding-rules digest is deliberately small (target: a few hundred lines). It contains rules, exceptions, and examples — not the full standard texts. The wiki remains the human reference; the digest cites the wiki page per rule so humans can trace provenance.

---

## 4. Path 1 — Existing application, new Feature

**Shape:** Epic analysis → Feature definition → PBI breakdown *(all landing in ADO)* → per-PBI inner loop *(branch → plan → gate → implement → validate → commit → PR)* → feature-level integrated verification → feature→main PR.

Branching per the Git Development Standard: `feature/00000-name` off main (or a maintenance branch), `pbi/00000-name` off the feature branch, PBI→feature PRs reviewed by one developer (code review happens **here**), feature→main PR reviewed by one developer + one tester (sanity check + user tests, no code review).

### F1 — Epic and functional-requirement analysis

- **Inputs:** Epic title/description and the functional requirements, pasted by the developer; existing `research/` docs if the Epic touches known ground.
- **Decisions:** Which parts of the Epic are already satisfied by current behaviour; which candidate Features exist; whether the Epic is really an Epic (customer-facing product scope) and not a project/vessel/release grouping (that's a tag, not a tree — title guidelines).
- **Do not invent:** Requirements not present in the pasted material; customer intent; priorities.
- **Output → location:** A short candidate-Feature list with a one-line verticality rationale each — **session output**; the developer creates/edits the Epic and Features in ADO. If codebase investigation was needed, its factual findings go to `research/<date>-<epic-slug>.md`.
- **Verification:** Each candidate Feature passes the three title checks (product scope, work scope, recognisable end) and the verticality test (§7.2).
- **Human input required when:** Requirements are ambiguous or conflicting; the Epic fails the "is this really an Epic" check.
- **Done when:** The developer has Features in ADO with ids, or has explicitly parked the Epic.

### F2 — Feature-level codebase research (`/research_codebase`, kept as-is)

- **Inputs:** The Feature description (pasted), the research question, the repo.
- **Decisions:** What exists today that the Feature touches: entry points, affected components, current behaviour, test coverage of the area, contracts (messages/protos/storage) in play.
- **Do not invent:** Behaviour not observed in code; architectural intent not evidenced. Research documents **describe, never propose** (unchanged rule).
- **Output → location:** `research/<date>-feature-00000-<slug>.md`, committed on the feature branch (created in F3 — if research precedes the branch, commit it there once the branch exists).
- **Verification:** Every claim carries a `file:line` citation; delegation rule respected (>3 reads / >2 greps → subagent).
- **Human input required when:** The research question cannot be answered from the repo (e.g., behaviour lives in another team's service) — the doc records this as an explicit boundary, as `/debug` does today.
- **Done when:** The research doc answers the question well enough for F3 to run without re-exploring.

### F3 — Feature definition and PBI breakdown (`/plan_feature`, new command)

- **Inputs:** Feature work-item id + description (pasted); the F2 research doc; the binding-rules digest.
- **Decisions:** Confirm the Feature is a testable vertical (all technical areas needed for observable behaviour, not a layer); propose the PBI decomposition — each PBI bounded, single-repo, ≈1 week, independently reviewable, contributing recognisably to the Feature; identify technical enablers and attach them as PBIs of this Feature with a one-line justification (never standalone "infrastructure Features"); propose Feature-level acceptance criteria phrased as observable behaviour (Given/When/Then where natural — these later seed Reqnroll scenarios).
- **Do not invent:** Scope beyond the Feature description; effort estimates presented as facts; team capacity.
- **Output → location:** PBI breakdown proposal with titles per the title guidelines, per-PBI scope and acceptance expectations — **session output**; the developer creates the PBIs in ADO under the Feature and reports the ids back. The command also creates the local branch `feature/00000-<slug>` (deterministic: id from the argument, slug from the title) if it does not exist.
- **Verification:** Mechanical: branch name matches `feature/\d+-[a-z0-9-]+`. Judgement: each PBI passes the PBI checklist (§8.3); the union of PBIs covers the Feature; no PBI is "only frontend/backend/database/testing".
- **Human input required when:** Always — the breakdown is a proposal; the developer amends and transcribes it. Also when a candidate PBI can't fit one repo or one week (split, or challenge the Feature).
- **Done when:** PBIs exist in ADO with ids; the feature branch exists; the developer has picked the first PBI.

### F4 — Start a PBI: branch + implementation plan (`/create_plan <pbi-id>`, evolved)

- **Inputs:** PBI id + pasted PBI description/acceptance expectations; the feature research doc; per-repo `AGENTS.md` (test/coverage commands); the binding-rules digest; targeted re-research where the research doc is stale or silent (subagents).
- **Decisions:** The phased implementation approach — each **phase is a Task** (§7.4): small, independently checkable, ending in a runnable state; per-phase success criteria split into **Automated** (exact commands: `dotnet test …`, coverage check) and **Manual** (what a human verifies); what is out of scope ("What we're NOT doing"); which conditional gates trigger (the §10.5 questions, answered in the plan); the regression/test additions the PBI owes (new behaviour ⇒ new unit tests, and application-test scenarios if the PBI completes observable behaviour).
- **Do not invent:** Acceptance criteria beyond the PBI text (propose additions explicitly, marked as proposals); library choices that trip the third-party checklist without flagging it; commands not present in `AGENTS.md` or the repo (if the test command is unknown, that's an Open decision, not a guess).
- **Output → location:** `plans/pbi-00000-<slug>.md` on branch `pbi/00000-<slug>` (the command creates the branch off the feature branch). Plan frontmatter (machine-checkable):

  ```yaml
  work_item: 00000            # PBI id
  parent_feature: 00000       # Feature id
  branch: pbi/00000-slug
  target_branch: feature/00000-slug
  status: draft               # draft | approved | in-progress | done
  gates: [security: no, third-party: no, contracts: no, docs: yes, multi-version: no]
  ```

  Plan body: Overview, "What we're NOT doing", phases with checkboxes and success criteria, **Open decisions** (may be empty), **Release note** (one paragraph, drafted now, finalised in F7), **Gate overrides** (empty; populated only by `--force`).
- **Verification:** Mechanical: branch matches `pbi/\d+-[a-z0-9-]+`; frontmatter parses; ids in frontmatter, branch, and filename agree. Judgement: unresolved questions were researched first and only genuinely undecidable ones remain in Open decisions (unchanged rule).
- **Human input required when:** PBI content missing; Open decisions exist (they always require the human eventually — at the F5 gate); a conditional gate triggers `yes` (the plan must contain the corresponding checklist section).
- **Done when:** The plan file is committed on the PBI branch (`#00000 Add implementation plan for <PBI title>`), `status: draft`.

### F5 — Plan review gate (human; enforced by the next command)

- **Inputs:** The plan file.
- **Decisions (human):** Approve the approach; resolve every Open decision (edit the plan: move each resolved item into the relevant phase, delete it from Open decisions); flip `status: draft` → `approved`.
- **Do not invent:** The agent does nothing here except, on request, restate the plan's decisions and risks compactly.
- **Output → location:** The edited plan, `status: approved`, committed.
- **Verification:** This gate's teeth live in F6: `/implement_plan` **refuses to run** unless `status: approved` **and** Open decisions is empty. Override: `/implement_plan --force "<written justification>"` appends to the plan's *Gate overrides* section: timestamp, justification, what was bypassed — then proceeds. The override is for exceptional cases and leaves a permanent record in the committed plan.
- **Human input required when:** Always — this *is* the human gate, the workflow's highest-leverage review point.
- **Done when:** `status: approved` and Open decisions empty (or an override is recorded).

### F6 — Implementation (`/implement_plan`, evolved)

- **Inputs:** The plan (resumes from the first unchecked phase); the repo; per-repo `AGENTS.md`.
- **Decisions:** Only implementation-level choices inside the approved phase scope. When reality contradicts the plan (an assumption fails, a file doesn't exist as described), **stop the phase, state the mismatch, update the plan's Tasks** — and if the divergence changes the approach materially or adds functional scope, demote `status` to `draft`, add the issue to Open decisions, and return to F5. Silent deviation is prohibited (unchanged rule, now with a mechanical consequence).
- **Do not invent:** Passing test results (run the commands); new functional scope (that's a new PBI); library additions not in the plan (triggers the third-party gate → back to F5).
- **Output → location:** Code and tests in the repo; checked-off phases and updated Task notes in the plan; commits per F8's rules as phases complete (committing per phase keeps the PBI branch pushable "several times per day" as the Git standard wants).
- **Verification:** Before starting: mechanical gate check (F5) + current branch equals `branch:` in frontmatter (refuse otherwise — prevents implementing a PBI on main). Per phase: run that phase's Automated success criteria; do not check the box unless they pass.
- **Human input required when:** The gate blocks; a phase's Automated criteria fail for reasons outside the plan's scope; a mismatch demotes the plan to draft.
- **Done when:** All phases checked; `status: in-progress` → ready for F7.

### F7 — PBI validation (`/validate_plan`, evolved)

- **Inputs:** The plan (explicit path argument, or the unique plan with `status: in-progress` on the current branch — the "infer from recent commits" fallback is removed as unreliable); the diff against `target_branch`; per-repo `AGENTS.md` commands.
- **Decisions:** Verdict per phase and overall: **PASS / FAIL** with evidence. Honesty rule unchanged: report gaps as gaps.
- **Do not invent:** Coverage numbers (run the coverage command and read the actual figure); test outcomes; "should work" claims.
- **Output → location:** A *Validation* section appended to the plan: date, per-phase status, full-suite result, coverage figures for new code vs the 80% line-and-branch thresholds, the triggered conditional-gate checklists with per-item confirmation (e.g., secure-coding items for a `security: yes` plan), the finalised **Release note** paragraph, and the **Manual verification** list (the tester handoff). Sets `status: done` on PASS.
- **Verification:** Mechanical where possible: test exit codes, coverage percentages parsed from the report, Doxygen warnings absent if the pipeline enforces them. Judgement: acceptance expectations from the PBI text are each mapped to evidence (test name, file, or manual-verification item).
- **Human input required when:** FAIL verdict (decide: fix within scope, or accept and record why); a Manual item is the only evidence for an acceptance expectation.
- **Done when:** PASS recorded, or the developer explicitly accepts a documented gap.

### F8 — Commit and PBI pull request (`/commit` evolved + `/prepare_pr` new)

- **Inputs:** The session's changes; the plan frontmatter (`work_item`, `target_branch`); the validation section.
- **Decisions:** Commit grouping (atomic, per concern — unchanged); what belongs in the PR description.
- **Do not invent:** The work-item id — it comes from frontmatter or, if absent, the branch name; if neither yields an id, `/commit` refuses (mechanical check: message must match `^#\d+ `).
- **Output → location:** Commits on the PBI branch: `#00000 <imperative, why-focused message>` — the `#00000` prefix is mandatory and auto-derived; no AI attribution; never `git add -A`; plan and research files are committed like any other change (constraint 1). Then `/prepare_pr` emits **session output** for the developer to paste into the ADO PR: title (`#00000 <PBI title>`), description (what changed and why, how to test — the reviewing developer is expected to run a small test, per the Review Guidelines), the validation evidence summary, the release-note paragraph (pasted into the work item too — constraint 9), and a note to **link the PBI work item** (not automatic in ADO).
- **Verification:** Mechanical: prefix regex; branch pushed; working tree clean. The PR itself is verified by ADO: 1 developer reviewer + build validation (branch policy).
- **Human input required when:** Always — the developer creates and completes the PR in ADO; the reviewer reviews (code review happens **at this PR**, per the Git standard).
- **Done when:** The PR is completed into the feature branch and the PBI branch is deleted. The developer marks the PBI done in ADO.

### F9 — Repeat F4–F8 for each remaining PBI

Dependent PBIs that cannot merge independently: merge one PBI branch into the other first (Git standard allows either PR or plain pull), delete the source branch — the developer decides; the agent flags the dependency when a plan's `target_branch` assumptions break.

### F10 — Feature-level integrated verification and feature→main PR

- **Inputs:** The feature branch with all PBIs merged; the Feature's acceptance criteria (pasted or carried from F3); all PBI plans' Release note and Manual verification sections; the application-test suite.
- **Decisions:** Does the integrated feature branch demonstrably satisfy the Feature's acceptance criteria? Which criteria are proven by automated application tests (Reqnroll scenarios driving the public interface), which need tester user tests?
- **Do not invent:** User-test outcomes (that's the tester's job); documentation content beyond what the implemented behaviour supports.
- **Output → location:**
  - Feature verification report — **session output** feeding the PR description: per-acceptance-criterion evidence, full application-test + unit-test results, coverage status.
  - Compiled release notes: the per-PBI release-note paragraphs merged into the changelog location the repo uses (repo side of constraint 9).
  - Documentation check: MadCap topics under `documentation\manual\` updated for new/changed functionality (developer writes, documentation expert edits — the agent drafts topic text on request, in **British English**); Doxygen clean.
  - `/prepare_pr` output for the feature→main (or maintenance) PR, including the aggregated Manual-verification list as the tester's handoff.
- **Verification:** Mechanical: application-test suite green on the feature branch; coverage gate green; Doxygen gate green. Judgement: every Feature acceptance criterion maps to a scenario, a test, or a listed user test. Merge conflicts with main are resolved *before* involving the tester (via a fresh PBI branch pulling main into the feature branch, per the Git standard).
- **Human input required when:** Always — dev reviewer (sanity check of the diff; **no code review here** — that happened at F8) + tester (user tests, or informed sign-off if none apply) approve the PR; the developer completes it and deletes the feature branch manually.
- **Done when:** Feature merged to main/maintenance; Feature closed in ADO; if merged to a maintenance branch, merge-through to newer branches is flagged (§5, B8 mechanics apply).

---

## 5. Path 2 — Existing application, bug fix

**Shape:** Bug work item → reproduce/evidence → root cause → triage (tier + branch) → regression test + smallest fix → verify → PR → merge-through flag → release handling.

**Proportionality tiers** (decided at B3, recorded in the Bug work item by the developer):

- **Tier A (trivial):** root cause certain, fix local and small, no contract/behavioural ambiguity → skip the plan; the `/debug` report is the only artifact. Regression test still required where practical.
- **Tier B (normal):** everything else → a *mini-plan* (`/plan_bugfix`), typically 1–2 phases.
- Bugs found while testing a feature branch are fixed via a bugfix branch **into the feature branch** and follow the feature's flow instead of this one.

### B1 — Bug intake

- **Inputs:** Bug id + the reported expected vs actual behaviour, affected version(s), reproduction hints — pasted by the developer from the work item.
- **Decisions:** Is the report complete enough to investigate (expected, actual, version)? If it affects multiple shipped versions, remind the developer of the standard: **one Bug work item per affected version** (or the team's single-maintenance-cycle convention).
- **Do not invent:** Affected versions; severity; expected behaviour not stated by the reporter (if "expected" is unclear, that's a question back to the reporter, via the developer).
- **Output → location:** Session confirmation of scope; missing-information questions if any.
- **Verification:** The expected/actual pair is falsifiable (a test could be written against it).
- **Human input required when:** The report lacks expected behaviour or version; multiple versions need multiple work items.
- **Done when:** Expected/actual/version are pinned and the developer confirms the Bug id(s).

### B2 — Reproduction, evidence, root cause (`/debug`, kept and extended)

- **Inputs:** The B1 material; the branch corresponding to the affected version (`maintenance/x.y` or `main` — the developer says which; the agent checks out read-only).
- **Decisions:** Reproduce or gather evidence (failing behaviour in code, logs, a red test sketch); trace the root cause; state Expected vs Found precisely; identify blast radius (other code paths sharing the defect) and **which branches contain the defective code** (mechanically: does the defective code exist on `main` and each `maintenance/*`? — `git log`/`git branch --contains` on the culprit change where identifiable).
- **Do not invent:** A root cause that wasn't traced (say "not established" — honesty rule); reproduction results that weren't executed; browser/external-service behaviour outside the agent's reach (flagged as out of reach, as today).
- **Output → location:** A structured bug report — **session output**, shaped to paste into the Bug work item: Expected / Actual / Reproduction or evidence / Root cause / Affected code (`file:line`) / Branches containing the defect / Suggested tier. Findings worth keeping beyond this bug (e.g., a subsystem map) go to `research/` as usual.
- **Verification:** Root cause is backed by cited code, not narrative; the branch-impact list is derived from git, not assumed.
- **Human input required when:** Reproduction requires hardware/UI the agent can't drive; root cause can't be established (escalate with the evidence gathered).
- **Done when:** The report is pasted into the work item and the developer accepts the tier suggestion or overrides it.

### B3 — Triage: tier, branch, scope (human decision, agent-assisted)

- **Inputs:** The B2 report.
- **Decisions (human):** Tier A or B; target branch — **the oldest affected maintenance branch that will receive the fix** (fixes flow forward via merge-through, never backward); whether this bug's fix is in scope for one version or several.
- **Output → location:** Developer's decision; the agent creates `bugfix/00000-<slug>` off the chosen target branch.
- **Verification:** Mechanical: branch matches `bugfix/\d+-[a-z0-9-]+` and is based on the branch the developer named.
- **Human input required when:** Always (tier and target-branch choice are release decisions).
- **Done when:** The bugfix branch exists locally.

### B4 — Mini-plan (Tier B only; `/plan_bugfix <bug-id>`, new command)

Same contract as F4 with a lighter template: frontmatter (with `work_item`, `branch`, `target_branch`, `gates`), **Fix approach** (the smallest correct fix — explicitly weighed against at least one alternative if the fix touches shared code), **Regression test** (name, location, what it asserts — written to fail before the fix), **What we're NOT doing** (adjacent cleanups deferred — a bug fix does not smuggle refactoring), Open decisions, Release note stub. Gate F5 applies identically (`status: approved`, Open decisions empty, `--force` recorded). Output: `plans/bug-00000-<slug>.md`, committed on the bugfix branch.

### B5 — Regression test first, then the smallest fix

- **Inputs:** The plan (Tier B) or the B2 report (Tier A); the repo.
- **Decisions:** Test placement per the test strategy — a unit test where the defect is unit-local; a Reqnroll application-test scenario where the defect is behavioural at the public interface. "Where practical" per the brief: if a regression test is impractical (e.g., timing-dependent hardware interaction), record *why* in the plan/report and list the manual re-test instead.
- **Do not invent:** A green run that wasn't executed.
- **Output → location:** The regression test (red), committed `#00000 Add failing regression test for <symptom>`; then the fix (test goes green), committed `#00000 Fix <root cause> …`. Red-then-green as separate commits is the default because it *proves* the test detects the defect; collapse only when the red commit would break unrelated CI usage.
- **Verification:** Mechanical: the regression test fails on the unfixed code and passes after; the full suite is green; coverage gate unaffected or improved.
- **Human input required when:** The test can only be manual (tester briefed via the Manual list).
- **Done when:** Red→green demonstrated and the full suite passes.

### B6 — Verification

Tier B: `/validate_plan` exactly as F7. Tier A: a lightweight equivalent — full suite green, coverage checked, the B2 report's Expected now observed, secure-coding checklist only if the fix touched a §10.5 trigger area. Output: validation evidence for the PR description; finalised release note.

### B7 — Commit and bugfix PR

As F8, with the bugfix review ladder: PR into main or the maintenance branch; **one developer reviews the code first, then the tester is involved** (Git standard: tester not before dev approval); build validation runs; bugfix branches auto-delete after merge. If the bug was found on a feature branch, the PR targets the feature branch with its 1-dev policy instead.

### B8 — Maintenance merge-through (flagged, not owned)

- **Inputs:** The B2 branch-impact list; the completed PR's target branch.
- **Decisions:** None for the agent — constraint 8: merge-through may be executed by someone else.
- **Output → location:** A **merge-through checklist** in the PR description and pasted into the Bug work item: ordered list of newer maintenance branches + main that must receive the fix, each with the standard mechanics (PR per merge, build validation; forced completion allowed by those with permissions since the code was already reviewed; manual retest recommended for complex merges). The Git standard requires merge-through *immediately* as part of integration — the checklist makes the obligation visible even when ownership transfers.
- **Done when:** The checklist is in the work item and an owner is named (the developer or a delegate).

### B9 — Release handling

The release note (both locations, constraint 9); the Bug work item parented under the appropriate maintenance Feature (e.g., *"Rhodium INS maintenance release 3.0.0.11"*) by the developer — the agent reminds; unparented bugs are implicitly deprioritised (title guidelines) so the reminder is not cosmetic. The Bug is closed when the fix is released in each affected version's line.

---

## 6. Path 3 — Greenfield application

**Shape:** requirements → assumptions/unknowns → architecture baseline (Board gate) → repo + foundations bootstrap → walking-skeleton Feature → vertical Feature definition → converge to Path 1 per Feature.

### G1 — Requirements analysis

- **Inputs:** All requirement material the developer supplies (functional requirements, market/segment constraints, target vessels/customers); the reference architecture summary in the binding-rules digest.
- **Decisions:** Structure requirements into candidate Epics/Features; classify each as functional, quality (performance, security, safety), or constraint; identify what the Rhodium suite/building blocks already provide versus what is genuinely new.
- **Do not invent:** Requirements, users, or compliance targets not in the material. Every gap becomes an entry in G2, not an assumption silently baked in.
- **Output → location:** Requirements map — **session output** for the developer to shape into ADO Epics/Features. Investigative findings about existing building blocks → `research/`.
- **Verification:** Every candidate Epic/Feature traces to a quoted requirement.
- **Human input required when:** Material is missing or contradictory; scope vs existing products is unclear.
- **Done when:** The developer confirms the Epic/Feature skeleton to take into ADO.

### G2 — Assumptions and unknowns register

- **Inputs:** G1 gaps.
- **Decisions:** For each unknown: who can answer it, what's blocked until it's answered, and a working assumption *only if* explicitly labelled and reversible.
- **Do not invent:** Answers. The register exists precisely to stop that.
- **Output → location:** `research/<date>-<app>-assumptions.md` — one of the few greenfield repo artifacts, because it is factual ("we do not know X; we assumed Y on date Z"), dated, and must survive sessions. Resolved entries get their answer and date appended; the resolution itself lives in the work item or wiki it belongs to.
- **Verification:** No plan (later) may cite an unresolved register entry as fact — `/create_plan` treats such citations as Open decisions.
- **Done when:** Blocking unknowns are resolved or consciously assumed by the developer.

### G3 — Architecture baseline and significant technical decisions

- **Inputs:** G1/G2 outputs; the reference architecture (message-bus-centric distributed system; prescribed storage per data type — Redis/EventStoreDB/Neo4j/PostgreSQL; DDS topic registration with the Atlas team; central auth/authz services; central logging).
- **Decisions:** Component decomposition; which building blocks to reuse; storage choice per data type *from the prescribed options*; message contracts to define; deployment shape (Helm chart named from the repo name). Anything deviating from the reference architecture or introducing a new subdomain is a **decision for the Architecture Board**, not the agent or even the developer alone.
- **Do not invent:** Architecture "decisions" that belong to the Board; storage technologies outside the standard; new subdomains.
- **Output → location:** Architecture baseline document — **session output** feeding the developer's Board/wiki submission; decisions land in the EA wiki / Decision Log (source #3). The repo gets *pointers only* (in its `AGENTS.md` and README), never a parallel ADR tree.
- **Verification:** Each significant decision is either (a) reference-architecture-conformant with the digest rule cited, or (b) explicitly flagged for the Board.
- **Human input required when:** Always for Board-level items; the developer decides which items those are, guided by the flags.
- **Done when:** The baseline is accepted (Board where needed) and stable enough that a walking skeleton would not be rework.

### G4 — Repository, CI, testing, observability, security, and deployment foundations (`/bootstrap_repo`, new command)

- **Inputs:** Approved repo name (developer creates the repo in ADO first — naming per the standard: `apps.<subdomain>.<content-descriptor>`, lower-case hyphenated words, ≤64 chars; project-specific repos prefixed with the PACE configuration project number); the architecture baseline; the binding-rules digest scaffolding rules.
- **Decisions:** None creative — this step is deliberately mechanical. The command scaffolds the standard shape and reports what it cannot do itself.
- **Do not invent:** Repo/subdomain names (developer-supplied); pipeline template internals (reference the shared `apps.dev-tools.pipeline-templates`); branch policies (ADO-side, human).
- **Output → location:** In the new repo, on `main` (direct pushes acceptable until the first pipeline exists, per the Git standard):
  - `sources/` with one blank solution named after the content descriptor; `Directory.Build.props` with `Company`/`Product`, `RootNamespace` = `Rhodium.<Subdomain>.<ContentDescriptor>`, `TargetFramework` (current standard, e.g. `net8.0`), `Nullable`+`ImplicitUsings` enabled, `Deterministic`;
  - solution folders `AutomatedTests` and `DeploymentUnits`; project stubs per the baseline (`Server.Services` layers, `Server.ClientSdk.*`), each `.csproj` minimal with `AssemblyName`/`RootNamespace` derived from the shared props;
  - test projects: `<Project>.Tests` (xUnit + Shouldly + NSubstitute + coverlet.collector, `[Trait("Category","Unit")]` convention) and an `ApplicationTests` Reqnroll project (`Features/`, `StepDefinitions/`, `Support/`);
  - `pipelines/build.yml` from the pipeline templates, wired for build, unit tests + TRX, application tests, Cobertura coverage with the **80% line-and-branch failing gate**, Doxygen with fail-on-warning;
  - `documentation/manual/` (MadCap skeleton) and `documentation/` for developer docs; per-PBI release-note location for the changelog;
  - repo `AGENTS.md` (source #5): solution path, test/coverage commands, target branch, deviations (initially none);
  - `research/` and `plans/` directories with a one-line README each.
  - XML/YAML files are written via **bash quoted heredocs** (runtime constraint — Write mangles dense markup).
  - A **human to-do list** as session output: create the pipeline in ADO from `build.yml`; set branch policies (main: 2 reviewers dev+tester, build validation required, linked-work-items and comment-resolution on, squash merge; `feature/*`: same with 1 reviewer, basic merge; none on `pbi/*`/`bugfix/*`); register DDS topics with the Atlas team where applicable; SBOM (CycloneDX) via pipeline templates per release.
- **Verification:** Mechanical: `dotnet build` and `dotnet test` succeed on the skeleton; the coverage gate is demonstrably wired (a deliberate sub-threshold check fails the pipeline once the pipeline exists); directory layout matches the digest checklist item-by-item.
- **Human input required when:** ADO-side actions (pipeline creation, policies, permissions); anything the templates require that the agent can't see.
- **Done when:** The skeleton builds green locally, the pipeline runs in ADO, and branch policies are set (at the latest before version 1, but preferably now).

### G5 — Walking-skeleton Feature

- **Inputs:** Architecture baseline; the Feature skeleton from G1 (in ADO).
- **Decisions:** Define the first Feature as a **walking skeleton**: the thinnest end-to-end vertical slice that exercises every architectural layer against real infrastructure (a message in, a persisted state change, an observable result out) — observable behaviour, however small, so it satisfies the Feature definition. **Technical enablers** (CI hardening, auth wiring, observability plumbing, message-bus scaffolding) are PBIs of this Feature, each with a one-line justification tying it to the skeleton's behaviour; they are never standalone Features.
- **Do not invent:** Behaviour the requirements don't ask for, even "obviously needed" — if it's missing from requirements, it goes through G2.
- **Output → location:** Feature + PBI breakdown into ADO (via `/plan_feature`, F3 contract); then the Path 1 inner loop (F4–F8) per PBI; feature-level verification (F10) proves the slice end-to-end.
- **Verification:** After the walking skeleton merges: one Reqnroll scenario drives the public interface through all layers in CI; coverage, Doxygen, and build gates all demonstrably enforce.
- **Human input required when:** As Path 1.
- **Done when:** The skeleton Feature is merged to main with all gates active — the repo is now "an existing application".

### G6 — Vertical Feature definition for the remainder, then Path 1

Remaining Epics/Features are defined per F1/F3 (verticality test, title guidelines) and delivered via Path 1. Greenfield-specific rules that persist through early development: the G2 register is consulted by every `/create_plan` (unresolved entries surface as Open decisions); the third-party checklist applies to every new dependency while the dependency tree is young; maintenance branches begin only at the first shipped release version.

---

## 7. Work-item definitions

### 7.1 Epic

A customer-facing product or a substantial new set of functionality delivered to the customer or on board a vessel. **Not** a grouping for a project, vessel, repository, team, or release — those are tags (PACE configuration project number) or queries, never tree structure. Title carries product scope, work scope, and a recognisable end.

### 7.2 Feature

An independently testable **vertical** part of an Epic. It must: deliver observable behaviour; prove a meaningful part of the Epic; include all technical areas needed for that behaviour; be testable as an integrated result; and not be only a frontend, backend, database, infrastructure, or testing layer. Fits one period/sprint cycle per team cadence; may span repositories. **Verticality test** (applied at F3/G5, all three must be *yes*): (1) Can a tester observe the behaviour through the application's public interface? (2) If every other Feature were cancelled, would this one still demonstrate something meaningful about the Epic? (3) Does it include every layer needed for that demonstration?

### 7.3 PBI

The technical implementation breakdown of a Feature. Must: contribute clearly to its parent Feature; have bounded scope; be independently reviewable; include acceptance or verification expectations; be small enough for one developer within normal lead time (≈1 week); and fit **one repository**. Need not be customer-facing by itself. Carried by a `pbi/00000-name` branch and exactly one plan file.

### 7.4 Task

Implementation steps defined by the developer *after* picking up a PBI. **In this workflow, Tasks are the phases of the PBI's plan file** — this is the bridge between the team's model and the ACE-FCA loop. They describe the intended implementation and verification approach (per-phase Automated + Manual success criteria); stay inside PBI scope; introduce no new functional scope (scope growth ⇒ new PBI); and are updated in the plan when implementation findings change the approach (F6's mismatch rule). Whether phases are *also* mirrored as ADO Task items is a team choice (§12); the plan is the authoritative Task-level record either way, and it is committed, so nothing is lost if ADO Tasks are skipped.

### 7.5 Bug

A reported difference between expected and actual behaviour, with expected behaviour, actual behaviour, and affected version pinned before work starts. One Bug per affected product version (or one maintenance cycle covering all lines, per team decision). Parented under a maintenance Feature when planned for release; unparented bugs are implicitly deprioritised. Handling is proportionate (tiers, §5) — never the full Feature ceremony.

---

## 8. Definition of Ready

An item is *Ready* when the checks pass; commands enforce the mechanical ones.

### 8.1 Epic — ready for Feature breakdown (F1)
- Customer-facing outcome stated; title passes the three title checks.
- Functional requirements available as pasteable text.
- Not a project/vessel/release grouping in disguise.

### 8.2 Feature — ready for PBI breakdown (F3)
- Exists in ADO with an id; parented to an Epic.
- Passes the verticality test (§7.2).
- Acceptance criteria stated as observable behaviour (or F3 proposes them and the developer adopts them into ADO).
- Feature-level research doc exists (F2) for existing applications.

### 8.3 PBI — ready for planning (F4)
- Exists in ADO with an id; parented to its Feature.
- Scope fits one repo and ≈1 week; independently reviewable increment.
- Acceptance/verification expectations present in the work item.
- Dependencies on other PBIs identified.

### 8.4 PBI plan — ready for implementation (F5 gate; **mechanically enforced**)
- `status: approved` set by the human; Open decisions empty (or `--force` justification recorded).
- Branch `pbi/00000-slug` exists and matches frontmatter.
- Every phase has Automated success criteria with runnable commands; §10.5 trigger questions answered.

### 8.5 Bug — ready for fixing (B3)
- Bug id exists; Expected/Actual/affected version pinned; falsifiable.
- `/debug` report accepted into the work item; root cause established or explicitly "not established" with an agreed investigation scope.
- Tier decided; target branch (oldest affected) decided.

---

## 9. Definition of Done

### 9.1 Task (plan phase)
- Phase checkbox set only after its Automated criteria ran and passed; Manual criteria listed for the tester where applicable; plan updated if the approach diverged.

### 9.2 PBI
- All phases done; `/validate_plan` PASS recorded in the plan (tests green, new-code coverage ≥80% line **and** branch, triggered checklists confirmed).
- Doxygen-clean code; British English in all documentation text.
- Release note written (work item **and** repo).
- All commits prefixed `#00000`; plan + research committed.
- PR into the feature branch completed: 1 dev review (the code review), build validation green, work item linked, comments resolved; PBI branch deleted; PBI closed in ADO.

### 9.3 Feature
- All child PBIs done; integrated on the feature branch.
- Application-test suite green; every acceptance criterion mapped to a scenario/test/user-test.
- MadCap topics updated (commercial where relevant / operator / technical); changelog compiled from PBI release notes.
- Feature→main (or maintenance) PR completed: dev sanity check + tester sign-off (user tests, or informed approval), build validation green; conflicts resolved before tester involvement; feature branch deleted; Feature closed in ADO.

### 9.4 Bug
- Regression test proves red→green (or the impracticality is documented with a manual re-test listed).
- Smallest correct fix; no smuggled refactoring; full suite green; coverage not reduced.
- PR completed with dev-then-tester approval; release note in both places; merge-through checklist in the work item with a named owner; Bug closed per affected version on release.

### 9.5 Epic
- All Features done and released; outcome demonstrable to the customer; Epic closed in ADO.

---

## 10. Quality and review gates

| Gate | Where | Enforced by | Rule |
| --- | --- | --- | --- |
| **G-PLAN** | Between plan and implementation (F5/B4) | `/implement_plan` refuses | `status: approved` ∧ Open decisions empty; `--force "<justification>"` proceeds but appends a permanent *Gate overrides* record to the committed plan |
| **G-BRANCH** | Every write-capable command | branch regex vs plan frontmatter | Work happens only on `pbi/`, `bugfix/`, or (greenfield pre-policy) `main`; id in branch = id in plan = id in commits |
| **G-VALIDATE** | After implementation (F7/B6) | `/prepare_pr` refuses without a PASS (or an explicitly accepted, documented gap) | Evidence-based verdict; no "should work" |
| **G-COMMIT** | `/commit` | message regex `^#\d+ ` | Work-item prefix mandatory; atomic commits; no `git add -A`; no AI attribution |
| **G-CI** | ADO pipeline (build validation) | pipeline templates | Build + tests green; **≥80% line and branch coverage on new code, pipeline fails otherwise**; TRX + Cobertura published; Doxygen fail-on-warning; flaky tests quarantined only with owner + tracked work item; waivers only via TPM/team-management, logged in the Decision Log |
| **G-PR** | ADO branch policies | ADO | PBI→feature: 1 dev reviewer (code review lives here). Feature→main/maintenance: dev + tester, no code review, tester after conflicts resolved. Bugfix→main/maintenance: dev first, then tester. Linked work items + comment resolution required |
| **G-COND** | Plan template (F4/B4) | trigger questions, checklists must be completed in the plan and confirmed at validation | see §10.5 |

### 10.5 Conditional-gate trigger questions (answered yes/no in every plan)

1. **Security:** Does the change touch input handling, authn/authz, cryptography, logging of user data, error responses, or database access? → *yes*: the Secure Coding checklist section is added to the plan (server-side validation, central auth/authz services, parameterised queries, no sensitive data in logs/errors, tests for auth failures) and confirmed item-by-item at validation.
2. **Third-party:** Does the change add or upgrade a dependency? → *yes*: the Third-Party Library checklist (alternatives, reputation, maintenance, quality, security, dependencies, scope, testing, licence) is filled in the plan; adoption is an Open decision until the developer approves it.
3. **Contracts:** Does the change touch message topics, protobuf definitions, storage schemas, or public APIs? → *yes*: the plan declares every contract surface as *changed* or *unchanged* explicitly (no silent contract changes); topic changes note Atlas-team registration.
4. **Docs:** Does the change alter user-visible behaviour? → *yes*: MadCap topic updates (operator/technical, commercial if new functionality) are a plan phase, and the release note is substantive.
5. **Multi-version:** Does the defect/behaviour exist on maintenance branches? → *yes*: merge-through checklist (B8) required.
6. **New repo/component:** → *yes*: G4 bootstrap checklist applies.

A plan answering *no* everywhere carries zero extra ceremony — that is the point.

---

## 11. Traceability rules

**Forward chain:** `Functional requirements → Epic → Feature → PBI → Tasks → Code and tests → Feature verification`

| Link | Mechanism | Enforced |
| --- | --- | --- |
| Requirements → Epic/Feature | Quoted requirement text in the ADO item (F1/G1 outputs are transcribed, not paraphrased from memory) | Human, agent-drafted |
| Epic → Feature → PBI | ADO parent/child links; project numbers as tags only | Human (ADO) |
| Feature → research | `research/<date>-feature-00000-<slug>.md` carries the Feature id in its name | Command naming |
| PBI → plan → Tasks | `plans/pbi-00000-<slug>.md`; frontmatter `work_item` + `parent_feature`; phases = Tasks | Command naming + frontmatter parse |
| PBI → branch → commits | `pbi/00000-slug`; every commit `#00000 …` (ADO auto-links) | G-BRANCH, G-COMMIT regexes |
| Branch → PR → work item | PR links the work item (manual in ADO — `/prepare_pr` output reminds); *Check for linked work items* policy on | ADO policy |
| Code → tests | Plan phases name the tests they add; validation maps acceptance expectations → test names | G-VALIDATE |
| PBI → release note | Plan's Release note section → work item + repo changelog location | DoD 9.2 |
| Feature verification | F10 report maps each acceptance criterion → scenario/test/user-test; attached to the feature PR | G-VALIDATE + tester |

**Bug chain:** `Defect → Expected behaviour → Reproduction/evidence → Fix → Regression verification → Release`

| Link | Mechanism |
| --- | --- |
| Defect → expected/actual | Bug work item fields, pinned at B1 |
| → reproduction/evidence | `/debug` report pasted into the work item (B2) |
| → fix | `bugfix/00000-slug` branch; `#00000` commits; PR linked to the Bug |
| → regression verification | Red→green commit pair (or documented impracticality + manual re-test); validation evidence in the PR |
| → release | Release note in work item + repo; merge-through checklist with named owner; one Bug closed per affected version on release |

**Citation rule** (from the toolkit, kept as principle): claims in plans and reviews cite their source — standards by digest rule id / wiki page, code by `file:line`, requirements by work item id. "Per the architecture" without a citation is not accepted at plan review.

---

## 12. Open questions

**Process (team/author decisions before the next pass):**

1. **Mirror phases as ADO Task items?** The plan is the authoritative Task record (§7.4). Should `/prepare_pr` also emit a paste-ready Task list for the board, or is the committed plan sufficient for the team's reporting needs?
- The committed plan should remain the authoritative Task record. However, `/prepare_pr` should also emit a paste-ready summary for the board if the team is expected to update board Tasks manually.

That output should be derived from the plan and clearly treated as a reporting convenience, not as a second source of truth. This avoids duplicate maintenance while still making board updates easy.

2. **Plan lifecycle after merge.** Plans and research accumulate in the product repo (constraint 1). Keep forever as history, or move to an `archive/` convention once the PBI/Feature closes? (Recommendation: keep; they are cheap and they *are* the Task-level history.)
follow recomendation
3. **Changelog location in the repo.** The Documentation Standard wants the changelog auto-compiled from per-PBI release notes but does not fix a path. Where do repo-side release notes live so the pipeline can compile them (e.g., `documentation/release-notes/<version>/pbi-00000.md`)?
documentation/release-notes/<version>/pbi-00000.md
4. **Feature-verification evidence home.** F10's report currently lives only in the feature PR description. Should it also be attached to the Feature work item for audit trails (naval/compliance contexts)? yes
5. **`/review_pr` (reviewer-side assistant).** Replacing `/local_review`'s *authoring* half with `/prepare_pr` is settled; do you also want the *reviewing* half — a command that reviews a checked-out ADO PR branch against its target, commenting per C# Coding Standard rule ids — now, or defer until the ADO integration exists? yes i want it now
6. **Coverage of new code — measurement definition.** The standard gates "new code of existing applications" at 80%, but diff-based coverage needs tooling choices (which the pipeline templates may or may not provide). What does the pipeline actually measure today — whole-repo or diff coverage — and should `/validate_plan` mirror exactly that?
`/validate_plan` should mirror the coverage gate that the pipeline actually enforces today. We should first confirm whether the current templates measure whole-repository coverage or diff coverage.

If the pipeline currently measures whole-repository coverage, `/validate_plan` should not claim to validate 80% coverage of new code unless diff-coverage tooling is added. It can instead warn that the intended standard and the implemented gate differ.

Longer term, because the standard explicitly refers to new code, the preferred implementation is diff-based coverage at 80%, with the same tooling and thresholds used both locally and in CI.


**Environment/tooling:**

7. **Binding-rules digest ownership.** Who refreshes the digest when the wiki standards change, and how is drift detected (a `standards-version:` line per digest section citing the wiki page revision)? For now, we do not need an automated ownership or drift-detection mechanism. Treat the current wiki standards as the agreed baseline and use them to create the initial binding-rules digest.

The digest may become outdated if the wiki changes, but that is an accepted limitation for this first version. We will define ownership, version references, and drift detection in a future iteration.

8. **ADO integration timeline.** When REST/MCP access to `tfs.rhmarine.com` lands, F1/F3/B1 stop being paste-driven and `/prepare_pr` can create PRs directly. The command contracts above are written so that only the *input acquisition* changes — worth validating that assumption when the integration is scoped.
9. **Deterministic checks implementation.** Branch/commit/frontmatter checks: inline `bash` in command prompts vs a small custom tool (like `tools/list.ts`, e.g. `tools/workcheck.ts`). A tool is more reliable for a weak model (single call, structured verdict) — decide at implementation.
10. **Model-id pinning in subagent frontmatter** (audit §3, contradiction 6): when the Spark serves the 27B, delegation fails. Fix options at the config level (omit `model:` from agent frontmatter to inherit, or a switch script updating all three sites). Out of scope for the workflow design but must be resolved in the same pass, since every path leans on subagent delegation.

**Standards gaps observed while designing:**

11. **TypeScript path.** No TS application-testing governance exists; the workflow is C#-first (constraint 7). When a TS-heavy PBI arrives, which gates apply — unit-test governance JS/TS only, with application tests waived until the governance exists? yes
12. **Third-party approval process** is still undecided in the standard itself (automated vs architect approval). The plan-level checklist (§10.5.2) works either way, but the *approver* of the Open decision is currently "the developer" — confirm that is acceptable until the standard decides. yes

---

*Next pass: map this design onto concrete file changes — command prompts (`opencode/commands/*.md`), `AGENTS.md` reconciliation, the binding-rules digest, plan/report templates, and the deterministic check implementation — as diffs for review.*
