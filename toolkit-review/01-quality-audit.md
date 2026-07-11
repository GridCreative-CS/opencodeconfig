# Quality Audit — Why the Local Qwen Model Underperforms the Toolkit's Intent

**Date:** 2026-07-11
**Scope:** Analysis only. No toolkit files modified. No replacement content designed.
**Inputs examined:** `README.md`, `opencode/AGENTS.md`, `opencode/opencode.json`, `opencode/agents/*` (3), `opencode/commands/*` (11), `opencode/standards/binding-rules.md`, `opencode/tools/list.ts`, `opencode/tools/workcheck.ts`, `workflow-review/01–03` (including the author's recorded answers), git history. There are no committed tests in the repo (see §8.4).

**Framing:** the question is not "is the design right" (workflow-review 01–03 settled that) but *where the current files let a small, sequential model produce worse research, work items, plans, code, tests, validation, reviews, and PRs than a stronger model would* — and which of those failure points can be closed mechanically versus which genuinely need human or model judgment.

---

## 1. Original design intent (preserved as the baseline of this audit)

- Small, high-signal main context; exploration >3 reads / >2 greps pushed to disposable **read-only** subagents (`investigator`, `architect`, `boundaries`).
- Research and plans **persisted to disk** so every step restarts from a clean, curated context (ACE-FCA "frequent intentional compaction").
- **Azure DevOps is the source of truth** for work items; the repo never hosts a parallel backlog. Work-item ids and content are supplied by the developer; the agent never invents them.
- **Feature → PBI → Task** decomposition, with the bridge rule: one plan per PBI, the plan's phases *are* the PBI's Tasks.
- The loop: research → plan → **human approval** (`status: approved`, Open decisions empty) → implement → validate (evidence-based PASS/FAIL) → commit (`#<id>`) → PR (paste-ready ADO content).
- Proportionality: Tier A/B bugs; conditional gates (security/third-party/contracts/docs/multi-version/new-repo) selected by yes/no trigger questions.
- Deterministic rules as code (`workcheck`), because a weak model follows a failing check more reliably than prose.

Nothing below proposes replacing this. Every finding is a weakness *within* this model.

## 2. Existing strengths (do not regress these)

1. **Gates with teeth are real, not prose.** `/implement_plan` and `/prepare_pr` actually call `workcheck` before acting; `--force` leaves a permanent audit trail in the committed plan. This is the single strongest defence against a weak model's optimism.
2. **Read-only subagents enforced in config** (`edit: deny`, `write: false`, `task: false`), so the guarantee survives model misbehaviour.
3. **Never-invent rules at every input boundary** — ids, work-item content, affected versions, test commands ("never guess commands"), coverage figures ("do not claim a new-code figure you did not measure"). The honesty framing in `/validate_plan` ("a FAIL with evidence beats a hollow PASS") is exactly right for a model prone to claiming completion.
4. **The mismatch rule with a mechanical consequence** (`implement_plan.md:20-23`): material deviation demotes the plan to `draft` and stops. This is the correct anti-scope-drift design.
5. **Copy-shaped templates.** Every persisted artifact has a fenced skeleton the model fills in — the right idiom for a weak model (though it cuts both ways; see §6.3).
6. **The digest's stable rule ids (BR-…)** give plans and reviews a citation vocabulary, and the `[MECH]` markers honestly declare which rules are code-enforced.
7. **Resumability is mostly genuine**: plan on disk + `status:` + checkboxes means `/implement_plan` and `/validate_plan` restart cleanly in a fresh context for the PBI path.
8. **Runtime workarounds are documented with their reasons** (heredocs, Edit-over-Write, the phantom `list` tool), so future edits can tell load-bearing rules from style.

---

## 3. Command-by-command findings

Severity: 🔴 breaks the pipeline or invites invention · 🟠 materially degrades output quality · 🟡 friction / minor.

### 3.1 `/research_codebase`

| Dimension | Finding |
| --- | --- |
| Verification | 🟠 **No citation spot-check anywhere.** The target design (02 §3) required: "before relying on a research doc, spot-check one or two of its claims against the code". That rule never landed in this command, in `/create_plan`, or in `AGENTS.md`. Worse, `AGENTS.md:30` says the opposite: "treat its summary as authoritative … Do not re-read the same files it already read". A weak `@investigator` hallucinating a `file:line` is therefore *never caught* — and everything downstream (plan → implementation → validation) builds on it. Bad research costs thousands of lines, by the toolkit's own arithmetic. |
| Persisted output | 🟡 **No commit step.** The command ends at "print the doc path". Target F2 said research is committed on the feature branch once it exists. Today the doc floats uncommitted until some later `/commit` sweeps it — possibly onto the wrong branch (research written while on `main`, before `/plan_feature` creates the feature branch). |
| Staleness | 🟡 No rule for *reusing* research: `/create_plan` step 2 reads `research/*feature-*` with no re-verification requirement, even though the doc carries a `date:` for exactly this purpose. Qwen will happily plan against a map of code that has since changed. |
| Required inputs / refusal | ✅ Good — id optional, never-invent rule stated, describe-never-propose preserved. |
| Subagent briefs | 🟠 "Delegate investigation to `@investigator`" gives no brief shape. A weak model writes vague briefs ("look into auth") and gets vague reports back. One line — brief = *question + scope hint (paths/keywords) + what the report must contain* — would raise every downstream artifact. Applies to every command that delegates. |

### 3.2 `/plan_feature`

| Dimension | Finding |
| --- | --- |
| Output quality | 🟠 **No exemplar of a good breakdown in anything the model can see.** The change proposal §7.1 contains an excellent worked example (S-100 Features 10230/10231, the rejected horizontal "S-100 data layer", enabler PBI 10235 with its justification) — but it lives in `workflow-review/03-change-proposal.md`, which OpenCode never loads. For a weak model, one worked example outperforms a page of rules. The verticality test, title checks, and "contributes:" lines are all stated as criteria with zero pass/fail examples. |
| Verification | 🟠 The verticality test is three yes/no questions with no evidence requirement. A weak model rationalises YES ("a tester can observe it" — how? through what interface?). Requiring one line of evidence per answer (name the observable behaviour; list the layers) makes rationalisation visible to the human reviewer. |
| Sizing | 🟠 "≈1 week" is the only PBI sizing anchor. Qwen has no calibration for that; expect either 2 oversized or 10 micro PBIs. A proxy heuristic in the command or digest (e.g. rough shape: a handful of plan phases, one reviewable diff) would anchor it — this stays judgment, but anchored judgment. |
| Resumability | 🟡 By design the proposal is session-only (correct: ADO is the SoT, no second backlog). Accepted trade-off — but if the session dies before the developer transcribes it, everything is lost, including the *verticality reasoning*. The research doc (step 2) survives; the breakdown does not. Consider whether the ids-and-titles skeleton is worth echoing into the research doc's Open questions as a courtesy — a design call, flagged in §11. |
| Handoff | 🟡 "Done when the developer … reports the ids back" — but nothing records the Feature→PBI id map anywhere the later `/prepare_pr feature <id>` can check against (see §3.8). |

### 3.3 `/create_plan`

| Dimension | Finding |
| --- | --- |
| Approval gates | 🟠 **Gate questions have no rationale requirement.** Step 5's six yes/no answers land in frontmatter as bare `no`s. The path of least resistance for a weak model is six `no`s (less work: no checklists to copy), and *nothing downstream re-examines a `no`* — `/validate_plan` step 5 only confirms checklists for gates answered *yes*; `/review_pr` re-derives only security ("or the diff plainly touches…"), not contracts/docs/third-party/multi-version. A wrongly-`no` gate is invisible for the rest of the pipeline. Requiring one line of evidence per answer in the plan makes wrong `no`s reviewable at the human approval gate — the one place a human is guaranteed to look. |
| Ordered steps | 🟠 **Acceptance expectations are not mapped to phases at plan time.** The template quotes the expectations and lists phases, but nothing requires each expectation to be covered by a phase. The map is only built at `/validate_plan` step 6 — after implementation, when a hole means rework. A one-line-per-expectation "covered by Phase N / test X" table in the plan moves the discovery to the cheap end, where the human reviewer sees it. |
| Output quality | 🟠 Tests are not required per phase. The template's phase shape allows a plan whose behaviour phases carry no tests and whose final phase is "add tests" — the classic weak-model backload, where the model runs out of steam (or context) exactly when tests are due. BR-TEST exists but no rule says "a phase that adds behaviour includes that behaviour's tests". |
| Verification | ✅ Step 8's self-check with `workcheck` (expected failure only `status: draft`) is exactly the right pattern. |
| Persisted output / handoff | ✅ Plan committed on the PBI branch with the closing human instruction — good. |
| Authoritative sources | 🟡 `parent_feature:` is required by the template but never validated by `workcheck` (§8.1) — and `/prepare_pr feature` silently depends on it (§3.8). A typo here silently drops a PBI from feature verification. |

### 3.4 `/implement_plan`

| Dimension | Finding |
| --- | --- |
| Approval gates | ✅ The gate is the strongest part of the toolkit. `--force` is developer-supplied through `$ARGUMENTS`, recorded permanently — correct. |
| Ordered steps | 🟠 **One session implements all phases** ("Do not pause mid-run waiting for confirmation", plus step 1 "read the plan fully, plus every file it references (no limit/offset)"). For a 35B-A3B, output quality degrades well before the 262k window fills; late phases are implemented worse than early ones. The plan's checkbox resumability *already supports* a fresh session per phase (or per couple of phases) — the ACE-FCA compaction the README preaches — but no text tells the model or the user to exploit it. This is the cheapest available quality lever for code output. |
| Verification | 🟡 No baseline check before phase 1 (build/tests green on the unmodified branch). On a red baseline the model burns a phase confusing pre-existing failures with its own — and a weak model is especially bad at that attribution. |
| Scope | 🟡 "No smuggled refactoring" exists only in the *bugfix* template. For PBIs, phase scope is enforced but incidental rewrites inside legitimately-touched files (reformatting, renames, "improvements") aren't named as prohibited. Weak models drift exactly there, and `/review_pr`'s scope check judges against *phases*, which such edits nominally fit. |
| Structural | 🔴 **The bugfix plan template is incompatible with this command** — see §3.9. |

### 3.5 `/validate_plan`

| Dimension | Finding |
| --- | --- |
| Verification | 🟠 **Self-validation with no adversarial stance.** The same model that implemented now validates, and the instructions are entirely confirmatory ("confirm the planned changes exist", "run criteria"). Nothing directs it to look for what's *missing or weak*. Minimum addition: a test-quality question — *would each cited test fail if the change were reverted? does it assert the acceptance behaviour or just "no exception"?* Test meaningfulness is checked in `/review_pr` (step 3, Tests) but not here — and here is where `status: done` gets set. A weak model's assertion-free tests pass the suite, satisfy coverage, and sail through to PASS. |
| Output format | 🟡 Appending `## Validation — <today>` per run means re-validation creates *multiple* Validation sections. `workcheck`'s pr-gate reads the **first** one (§8.2) — so FAIL-then-fixed-then-PASS blocks the PR, and PASS-then-regressed-then-FAIL *passes* it. The command should say "replace or supersede the previous Validation section" or the tool must read the last (fix belongs in §8). |
| Ordered steps | 🟡 Step 3 runs the full suite in the main session; `AGENTS.md:21` says long-output commands go through `@investigator` with a bash-only brief. Ambiguity → a weak model dumps 10k lines of TRX chatter into the context it needs for the verdict. Pick one instruction (quiet flags / tail, or delegate) and state it here. |
| Coverage honesty | ✅ The whole-repo-vs-new-code scope statement (step 4) is exactly right and matches the author's recorded decision. |
| Structural | 🔴 Steps 4–7 assume phases and Automated criteria that **bug plans do not have** — see §3.9. |

### 3.6 `/commit`

| Dimension | Finding |
| --- | --- |
| Verification | 🟠 `workcheck check: "commit-msg"` validates the *shape* (`^#\d+ \S`) but **not that the id matches the branch/plan** (§8.3). `#99999 Fix thing` on `pbi/10233-…` passes. Weak models drift ids exactly this way (stale id from earlier in the session), and ADO then auto-links the commit to the wrong work item — a silent traceability corruption the standard exists to prevent. The tool already computes the branch; the cross-check is three lines away from existing. |
| Everything else | ✅ Id derivation order (plan frontmatter → branch), refusal without an id, specific-file staging, no attribution — all sound. |

### 3.7 `/prepare_pr` (PBI/bugfix mode)

| Dimension | Finding |
| --- | --- |
| Refusal conditions | 🟠 The accepted-gap escape ("or the developer explicitly accepted a documented gap") **contradicts the tool-trust rule**. `workcheck` returns FAIL; `AGENTS.md:69` says "Trust its verdict over your own parsing"; the command then tells the model to sometimes proceed past FAIL on the strength of a developer statement in the session. For a weak model this is a taught behaviour: *sometimes a FAIL verdict may be talked past* — precisely the lesson you never want it to learn. The escape should be mechanical (e.g. an explicit marker in the plan that the tool recognises, mirroring how `--force` works for the plan gate), not conversational. |
| Required inputs | 🟡 Work-item *title* comes from the plan's H1 — fine. Tier A bugs, however, have no plan at all, so this command cannot run for them: 🔴 see §3.9. |

### 3.8 `/prepare_pr feature <id>`

| Dimension | Finding |
| --- | --- |
| Required inputs | 🔴 **Feature acceptance criteria are not an input.** Step 4 must map "each Feature acceptance criterion → Reqnroll scenario / test name / listed user test", but `$ARGUMENTS` is only `feature <id>` and the criteria live in ADO (they were session output of `/plan_feature`, possibly weeks ago in a dead session). The model has nowhere to get them — so a weak model will **reconstruct them from memory of the plans**, i.e. invent the very acceptance criteria it claims to verify. This directly violates the never-invent principle at the Feature's most important gate. The command must require the criteria pasted (like every other work-item-content input). |
| Verification | 🟠 **Silent PBI omission.** Step 1 collects `plans/pbi-*.md` with `parent_feature: <id>`. A plan whose `parent_feature` is missing or typo'd is not "not done" — it is *invisible*, and the feature PR proceeds without it. There is no cross-check against the actual child-PBI list (which only ADO and the developer know). Requiring the developer to paste the child PBI ids, and diffing that list against the collected plans, converts a silent hole into a loud one. |
| Approval gates | 🟡 No `workcheck` involvement at all in feature mode — the all-plans-done check is prose the model executes by reading frontmatter. Mechanisable (§8.5). |

### 3.9 `/debug` and `/plan_bugfix` — the bug path

| Dimension | Finding |
| --- | --- |
| Handoff | 🔴 **Tier A is a dead end.** `/debug` and the README both route Tier A as "fix directly with a regression test → `/validate_plan` → `/commit` → `/prepare_pr`". But `/validate_plan` requires a plan (explicit path, or a unique `status: in-progress` plan — Tier A has none, so it stops and asks), and `/prepare_pr`'s pr-gate requires a plan with a Validation PASS. **Tier A bugs cannot reach `/prepare_pr` at all.** Either Tier A gets a defined lightweight validation artifact (target B6 sketched one: suite green, Expected-now-observed, red→green evidence — it was never implemented), or the commands must state that Tier A PRs are prepared manually. Today the weak model hits the wall and improvises — the worst outcome. |
| Structural | 🔴 **The Tier B mini-plan doesn't fit the implement/validate machinery.** `plans/bug-<id>-<slug>.md` has *no* `## Phase N` sections, no checkboxes, no `### Success criteria`, and no `## Acceptance expectations`. Yet `/implement_plan` resumes "from the first unchecked item" and runs "that phase's Automated success criteria", and `/validate_plan` verdicts "Phase 1: PASS|FAIL" and maps "every Acceptance expectation". On a bug plan every one of those instructions dereferences a section that doesn't exist. A strong model bridges the gap gracefully; Qwen will do one of: invent phases, skip the checks, or stall. The mini-plan template needs the minimal structure the downstream commands actually consume (one or two checkbox phases — red test, then fix — with the regression-test run as the Automated criterion; the Bug's Expected behaviour as the acceptance expectation), which also *is* the red→green ordering the command already prescribes in prose. |
| `/debug` itself | ✅ Strong: falsifiable Expected/Actual, git-derived branch impact, "not established" honesty, out-of-reach flagging, research committed on the bugfix branch. 🟡 One gap: `git branch -a --contains` and `git grep <pattern> <branch>` assume fetched, up-to-date refs; no `git fetch origin` step precedes them (compare `/review_pr` step 1, which fetches). Stale local maintenance refs → wrong branch-impact list → wrong merge-through checklist. |
| `/plan_bugfix` | 🟡 Creates the branch off `<target>` without fetching/confirming the local target is current — a fix branched off a stale `maintenance/3.0` produces avoidable conflicts and can even mask whether the defect still exists upstream. |

### 3.10 `/review_pr`

| Dimension | Finding |
| --- | --- |
| Authoritative sources | 🔴 **The command demands citations the model cannot possess.** "C# Coding Standard: cite rule ids (e.g. `NC.D.4`) per finding. A comment without a rule id or a reasoned argument does not land." The binding-rules digest contains **no coding-standard section** — BR-WI/GIT/COV/TEST/SEC/3P/CON/DOC/REPO only — `webfetch` is denied, and the wiki is unreachable. The only way Qwen can produce `NC.D.4`-style citations is to **hallucinate them**, with plausible-looking fabricated rule ids landing in paste-ready ADO comments under a reviewer's name. This is the toolkit's most direct self-inflicted invitation to invent facts. Either the digest gains an enforceable C#-coding-standard subset (a `BR-CS` section, curated like the rest), or the instruction must change to "cite BR-ids from the digest; flag suspected coding-standard issues as *reasoned arguments* and let the human attach rule ids". |
| Ordered steps | 🟡 Worktrees under `~/wt/<repo>/<branch-slug>` accumulate forever; no cleanup guidance ("reuse if it already exists" is the only lifecycle note). Cosmetic but real on a dev box. |
| Everything else | ✅ Scope-vs-plan, secure-coding trigger, test-quality check, validation-honesty check — this command's *checklist* is the best review content in the toolkit; the tragedy is item one (rule ids) poisons its credibility. |

### 3.11 `/bootstrap_repo`

| Dimension | Finding |
| --- | --- |
| Required inputs | 🟠 **The architecture baseline it scaffolds against doesn't exist as an input.** Step 3 creates "project stubs per the architecture baseline" while the header claims "no creative decisions here" — but nothing produces or supplies a baseline (target G1–G3 were designed as command-less session steps and never landed anywhere). `$ARGUMENTS` carries only the subdomain/descriptor. So the "deliberately mechanical" command quietly requires exactly the creative decisions it forswears, and Qwen will invent a project structure. Either the command requires a pasted baseline (component list → project stubs) or it must scaffold only the invariant shell (solution, props, test projects, pipeline, docs, AGENTS.md) and refuse to guess project stubs. |
| Authoritative sources | 🟡 `standards/examples/build.yml` doesn't exist yet — known and deliberate (proposal §10 Q3); the TODO-marker fallback plus the capture reminder is the right design. Noted here only so nobody mistakes it for drift. |
| Verification | 🟡 "current LTS `TargetFramework`" delegates a time-sensitive fact to a model with a training cutoff. Pin the intended TFM in the digest (BR-REPO) where it can be updated with the standard, instead of trusting the model's notion of "current". |
| Refusal | ✅ Wrong repo name → stop; naming rule precise. (Mechanisable — §8.5.) |

---

## 4. Feature / PBI / Task quality gaps (why Qwen's decompositions come out weak)

1. **Zero worked examples in the loaded context.** The single highest-leverage fix in this whole audit: the S-100 Feature/PBI example, the phase-as-Task example, and the bug walkthrough (change proposal §7.1–7.3) are exactly the few-shot calibration a weak model needs, and they are stranded in `workflow-review/` where OpenCode never reads them. Ship them somewhere the commands can reference on demand (e.g. `standards/examples/…`, `cat`-ed the way the digest is) — not inlined into every command (context cost), but reachable at the moment of decomposition.
2. **Criteria without evidence requirements.** Verticality (3 questions), title checks (3 properties), PBI checklist (contributes / bounded / reviewable / acceptance / ≤1 week / 1 repo) are all stated as pass/fail judgments with no obligation to show the reasoning. A weak model asserts compliance; a human reviewer can't tell asserted-YES from demonstrated-YES. Require the one-line evidence per check (this costs little context and converts every judgment into something the human gate can actually review).
3. **No sizing anchors.** "≈1 week" and "bounded scope" have no observable proxy. Expect oversized PBIs (which the plan then can't phase cleanly) and micro-PBIs (which explode ceremony). Anchoring guidance belongs in the digest next to BR-WI-4.
4. **Acceptance expectations drafted from nothing.** `/plan_feature` step 4 requires each PBI to "carry acceptance/verification expectations" but the pasted Feature description rarely contains per-PBI acceptance detail — so the model *must* draft them, and nothing constrains the form. Given/When/Then-or-measurable phrasing (already required at Feature level, step 5) should extend to PBI expectations, with the "(proposal)" marker rule restated there.
5. **Tasks (phases) have a good template but no minimum specificity.** `<step — file, change>` is right; nothing rejects a phase written as "- [ ] Implement the service". The human plan review is the intended catch — help it by requiring each phase step to name at least a file or test.

## 5. Coding and testing quality gaps

1. 🔴 **There is no coding standard the agent can see.** The digest's only code-adjacent content is BR-TEST (tooling) and BR-SEC (checklist). C# naming, structure, nullability, error-handling, Doxygen-comment conventions — the things `NC.*` rule ids encode — are entirely absent. Consequences: Qwen writes to its own defaults during `/implement_plan`; `/review_pr` can only hallucinate standard citations (§3.10); `/validate_plan` has no standards dimension at all. One curated `BR-CS` digest section (the enforceable subset, like everything else in that file) fixes all three at once.
2. **Tests are structurally back-loadable** (§3.3). No per-phase test requirement; the red→green discipline exists only on the bug path. For PBIs, the plan template even *suggests* the backload by example ("Phase 3: Reqnroll scenario…" as its own phase in proposal §7.2 — fine when deliberate, fatal as a habit).
3. **Test meaningfulness is checked in the wrong place only.** "Assert behaviour, not implementation detail" appears solely in `/review_pr` — i.e., after the PR exists, in a command run by the *reviewer's* session. `/validate_plan`, which the author runs and which sets `status: done`, never asks whether the tests would fail on a revert. A weak model's tautological tests (construct → assert not-null; call → assert no-throw) pass every mechanical gate in the toolkit: suite green, coverage ≥80/80 (tautological tests still execute lines and branches), validation PASS.
4. **Overengineering and unrelated refactoring** are addressed asymmetrically: bug plans forbid smuggled refactoring; PBI implementation has only phase-scope. Add the same one-liner to `/implement_plan` ("touch only what the phase step names; incidental cleanup is a flag, not an edit").
5. **No session-hygiene guidance for implementation** (§3.4): all phases in one context degrades exactly the artifact — code — the toolkit exists to protect. The checkbox mechanism already paid for per-phase fresh sessions; nothing spends it.

## 6. Validation and review gaps

1. **Self-validation without adversarial instructions** (§3.5). Confirmatory prompts get confirmatory answers from weak models. The command needs "hunt for the gap" phrasing plus the revert-test question.
2. **Wrongly-`no` gates are never re-examined** (§3.3). Validation confirms only `yes`-gates; review re-derives only security. Contracts is the scariest silent `no`: a schema/topic/API change with `contracts: no` sails through every gate in the pipeline (BR-CON-1's "no silent contract changes" is enforced by nothing).
3. 🔴 **The pr-gate is trivially satisfiable by a template stub.** `workcheck` accepts any first Validation section whose body matches `/Verdict:\s*PASS/i`. The template line the model is told to copy is literally `### Verdict: PASS | FAIL` — an unfilled copy of the template **passes the gate** (`"PASS | FAIL"` contains `PASS`). A weak model that lazily copies templates verbatim — the exact failure mode the heredoc/template design anticipates — mints itself a PR pass. Details in §8.2.
4. **Nothing verifies commands were run.** All "evidence" in the Validation section is self-reported prose. Fully solving this is out of scope for prompt tooling, but cheap partial measures exist (require the appended section to quote the final summary line of each test run; `workcheck` can at least detect unfilled `<placeholders>` in a Validation section — see §8.5).
5. **Review credibility** is undermined by the rule-id trap (§3.10): once a human reviewer catches one fabricated `NC.*` id, they rationally discount the whole report — including the good scope/tests/security findings.

## 7. Handoff and resumability gaps

| # | Gap | Severity |
| --- | --- | --- |
| 1 | **Tier A bug → `/validate_plan` / `/prepare_pr` dead end** (§3.9). The README documents a path the commands refuse to execute. | 🔴 |
| 2 | **Bug mini-plan lacks the sections `/implement_plan` and `/validate_plan` operate on** (§3.9) — the Tier B handoff works only if the model improvises structure. | 🔴 |
| 3 | **`/prepare_pr feature` needs Feature acceptance criteria it has no way to receive** (§3.8) — the Feature-level handoff invites invention. | 🔴 |
| 4 | **Feature→PBI completeness is unverifiable** (`parent_feature` frontmatter is the only link; typos silently drop PBIs from feature verification; no child-id list is ever recorded or requested). | 🟠 |
| 5 | Research docs: no commit step, no branch guidance pre-feature-branch, no staleness re-check on reuse (§3.1). | 🟡 |
| 6 | `/plan_feature` output is fully ephemeral, including the verticality rationale — acceptable by design (no second backlog) but worth a conscious re-confirmation (§11). | 🟡 |
| 7 | The PBI inner loop (create→implement→validate→commit→prepare) is genuinely resumable in fresh contexts — the plan file carries everything. This is the toolkit's best property; gaps 1–3 are where the same guarantee was not carried to bugs and Features. | ✅ |

## 8. Tooling and automation gaps

### 8.1 What `workcheck` checks today — and the holes in it

The tool is well-built for what it does (dependency-free, structured PASS/FAIL, resolves paths against `ctx.directory`). Findings:

### 8.2 pr-gate defects (`workcheck.ts:155-159`) — 🔴
- `section(plan.text, "Validation.*")` returns the **first** `## Validation…` section (`re.exec` = first match). Re-validation appends a *new* dated section (§3.5), so: first=FAIL, latest=PASS → PR blocked wrongly; first=PASS, latest=FAIL → **PR gate passes on a stale PASS**. Fix: match the *last* Validation section.
- `/Verdict:\s*PASS/i` matches the unfilled template line `### Verdict: PASS | FAIL` → **a copied stub passes the gate**. Fix: anchor the value, e.g. require the verdict line to be exactly `Verdict: PASS` (reject when `PASS` is followed by `|` or other verdict tokens).

### 8.3 commit-msg check (`workcheck.ts:121-125`) — 🟠
Shape-only (`^#\d+ \S`). The tool already computed `branch`; it does not cross-check the message id against the branch id (or the plan's `work_item` when a plan path is passed). Id drift = silent mis-linking in ADO. Deterministic, three lines, high value.

### 8.4 No tests for the tools — 🟠
The change proposal footer says workcheck was "smoke-tested against fixture plans" — those fixtures and that harness were never committed. The tool guards every gate in the pipeline and has zero regression protection; the §8.2 defects are exactly what a committed fixture suite would have caught. A dependency-free `node --test` (or plain script) run against fixture plans, runnable by hand, fits the repo's no-deps constraint.

### 8.5 Rules that are mechanically enforceable today but aren't

All deterministic — none of these is a brittle subjective-quality check:

| Rule | Where it would live |
| --- | --- |
| Commit-message id == branch id (== plan `work_item`) | `workcheck commit-msg` |
| For each frontmatter gate `yes`, a matching checklist section exists in the plan (BR-SEC/BR-3P/… headings) | `workcheck plan-gate` |
| Every `## Phase` has a `### Success criteria` with an `Automated:` line (DoR 8.4 says this; nothing checks it) | `workcheck plan-gate` |
| `parent_feature:` present and numeric in `pbi-*` plans | `workcheck plan-gate` |
| Unfilled template placeholders (`<…>` angle-bracket tokens) absent from committed plans / Validation sections | `workcheck plan-gate` / `pr-gate` |
| pr-gate reads the **last** Validation section; verdict token anchored (§8.2) | `workcheck pr-gate` |
| A "feature-gate": given a feature id + expected child-PBI ids, list matching plans and each `status`; FAIL on missing ids | new `workcheck` check for `/prepare_pr feature` |
| Repo-name regex (BR-REPO-1) for `/bootstrap_repo` | new `workcheck` check |
| Release-note file exists for `status: done` plans (BR-DOC-3: `documentation/release-notes/<version>/pbi-<id>.md`) | `workcheck pr-gate` (feature mode) |
| Accepted-gap marker recognised by pr-gate (replacing the conversational escape, §3.7) | `workcheck pr-gate` |

### 8.6 What must stay human/model judgment (do not mechanise)

Verticality and title quality; PBI sizing; whether phases cover acceptance expectations *well*; code quality against the coding standard; test meaningfulness (revert-would-fail); architecture conformance; coverage-scope semantics beyond stating them. For each, the correct mechanical assist is **forcing the evidence to be written down** (one-line rationales, mappings, quoted outputs) so the *human* gate can judge — never a text heuristic that pretends to judge.

### 8.7 `list.ts` — 🟡
Sound. One weak-model consideration: no entry cap — `list` on `node_modules/` or a build output dir dumps thousands of lines into the scarce context. A cap with a "+N more, narrow with glob" tail matches the toolkit's context-frugality principle.

## 9. README inconsistencies (verified against the implementation)

1. 🔴 **The documented bug path is partially unexecutable.** "Bug fix: /debug → … or direct fix with a regression test (Tier A) → /validate_plan → /commit → /prepare_pr" (README) — Tier A cannot pass `/validate_plan`'s plan lookup or `/prepare_pr`'s pr-gate (§3.9). The README documents intent; the commands refuse it.
2. 🟡 "They chain into a research → plan → implement → validate loop, **each writing to disk**" — `/plan_feature` deliberately writes no file (session output only, by design). Overstatement, worth one clause.
3. 🟡 "Verify it loaded": "`workcheck` validates branch names, commit messages, and plan gates" — omits the pr-gate check. Trivial.
4. Everything else verified consistent: the command table matches each command's actual contract (arguments, refusal conditions, outputs); the two-provider/one-port model description matches `opencode.json`; the model-id two-sites gotcha matches; the no-`model:`-pin claim matches all three agent frontmatters; the config tree diagram matches the directory contents; install methods and `OPENCODE_CONFIG_DIR` handling are accurate.

## 10. Highest-priority improvements (ranked by quality-per-effort)

1. **Fix the bug path** — define Tier A's lightweight validation/PR handoff, and give the Tier B mini-plan the phase/success-criteria/acceptance structure that `/implement_plan` and `/validate_plan` actually consume (§3.9). Two 🔴 pipeline breaks, one change set.
2. **Defuse the rule-id hallucination trap in `/review_pr`** — add a curated `BR-CS` coding-standard section to the digest, or change the instruction to digest-BR-ids + reasoned arguments only (§3.10, §5.1). Prevents fabricated citations in outward-facing review comments.
3. **Harden `workcheck`** — last-Validation-section, anchored verdict token, commit-id cross-check, gate-`yes`⇒checklist-section, placeholder detection; plus committed fixture tests (§8.2–8.5). Small, deterministic, closes the "claim completion without evidence" holes the tool exists to close.
4. **Give `/prepare_pr feature` its missing inputs** — require pasted Feature acceptance criteria and child PBI ids; diff ids against collected plans (§3.8). Eliminates the worst invention pressure and the silent-omission hole in one step.
5. **Ship worked examples where the model can read them** — the §7 examples from the change proposal into `standards/examples/`, referenced (not inlined) by `/plan_feature`, `/create_plan`, `/plan_bugfix` (§4.1). The single biggest decomposition-quality lever for a weak model.
6. **Require written evidence for judgments** — one-line rationale per gate answer, per verticality question, per title check; acceptance-expectation→phase map at plan time (§3.3, §4.2). Makes the human approval gate able to catch what it currently can't see.
7. **Add the adversarial minimum to `/validate_plan`** — revert-would-fail test question, hunt-for-gaps framing, single-Validation-section rule (§3.5, §6.1).
8. **Close the research loop** — commit step + branch guidance in `/research_codebase`; spot-check-one-claim rule on reuse (reconciling the `AGENTS.md:30` "never re-read" rule with the target design's spot-check); brief-shape guidance for subagent delegation (§3.1).
9. **Session hygiene for implementation** — one sentence in `/implement_plan` (and/or README) recommending a fresh session per phase or two, exploiting the resumability that already exists (§3.4, §5.5).
10. **Constrain `/bootstrap_repo`'s creativity** — require a pasted architecture baseline for project stubs, or scaffold only the invariant shell; pin the TFM in the digest (§3.11).

## 11. Open questions (author decisions before any change pass)

1. **Tier A endpoint:** should Tier A bugs get a minimal validation artifact (a few lines appended where? a `plans/bug-<id>-tier-a.md` stub would contradict "no plan for Tier A") — or is the intended answer "Tier A PRs are prepared manually, and the README/commands should say so"?
1. **Tier A endpoint**

Tier A bugs should not create a plan or plan-like stub. The absence of a plan is intentional for this tier.

Tier A PRs should therefore be prepared through a lightweight manual path, with the README clearly documenting the required checks and PR evidence. The normal `/prepare_pr` plan-based workflow applies only to work that has a committed plan.

If useful, a future dedicated command such as `/prepare_tier_a_pr` could automate this path without introducing a fake plan artifact.

2. **Coding standard in the digest:** is a curated `BR-CS` section acceptable (same wiki-provenance model as the rest of the digest, quarterly re-check), or should coding-standard review remain human-only with `/review_pr` reworded? Who curates the subset?
2. **Coding standard in the digest**

A curated `BR-CS` section in the binding-rules digest is acceptable and preferred. It should contain only the coding rules that are sufficiently clear, stable, and relevant for agent execution or review.

The full wiki remains the human source of truth. The digest is an operational subset, not a complete replacement.

For now, the toolkit maintainer should curate the subset during the initial setup. Formal ownership and periodic review can be defined later. The proposed quarterly re-check is reasonable but does not need to be automated in the first version.

`/review_pr` should apply the curated binding rules and explicitly state that broader coding-standard review may still require human judgement.

3. **Accepted-gap mechanics:** should pr-gate FAIL be overridable only by a plan-recorded marker (mirroring `--force`), and if so what records it — the developer editing the plan, or a `/prepare_pr --accept-gap "<justification>"` flag?
3. **Accepted-gap mechanics**

A failing PR gate should only be overridable when the exception is explicitly recorded in the committed plan.

The preferred mechanism is:

`/prepare_pr --accept-gap "<justification>"`

The command should write a structured accepted-gap entry into the plan, including:

* the failed gate;
* the justification;
* the person or role accepting it, when known;
* the date;
* any required follow-up.

The developer should not need to manually invent or format the marker. The command should record it consistently and then continue only when the justification is non-empty.

This should mirror the intent of `--force`, while preserving a durable audit trail.

4. **`/plan_feature` ephemerality:** is losing the verticality rationale and breakdown on session death an accepted cost of "no second backlog", or may the command echo the proposal into the Feature research doc (factual record of *what was proposed*, clearly not a backlog)?
4. **`/plan_feature` ephemerality**

The adopted verticality rationale, proposed breakdown, assumptions, and rejected alternatives may be written into the Feature research document.

This is not considered a second backlog as long as the document is clearly framed as a factual design and planning record rather than an authoritative task list.

The board remains the source of truth for Feature and PBI status. The research document preserves the reasoning behind the adopted decomposition so that it is not lost when the session ends.

5. **Session-per-phase:** is fresh-context-per-phase the intended usage of `/implement_plan`'s resumability (in which case document it), or is single-session implementation deliberate to reduce restart friction?
5. **Session-per-phase**

Fresh context per major phase is the intended usage of `/implement_plan` resumability and should be documented as the recommended workflow.

A typical sequence is:

* one session for understanding and preparing the plan;
* one or more sessions for implementation phases;
* a fresh session for validation and review.

A single-session implementation remains allowed for small or straightforward work, but it should not be the default assumption for larger plans.

The committed plan must contain enough state, decisions, progress markers, and validation evidence for another session to continue safely.

6. **Feature acceptance criteria transport:** paste-on-demand into `/prepare_pr feature` (proposed above), or should `/plan_feature` persist the adopted criteria somewhere agreed (e.g. the Feature research doc) once the developer confirms them in ADO?
6. **Feature acceptance criteria transport**

Once the developer confirms the Feature acceptance criteria in ADO, `/plan_feature` should persist the adopted criteria in the Feature research document.

The ADO Feature remains the authoritative source, but the research document provides a stable local copy for planning, PBI derivation, implementation checks, and later PR preparation.

`/prepare_pr feature` may still allow paste-on-demand criteria when the local record is missing or known to be outdated, but this should be a fallback rather than the primary workflow.

7. **Where do worked examples live** given per-invocation context cost — `standards/examples/*.md` `cat`-ed on demand (digest pattern), or trimmed micro-examples inlined in the three planning commands?
7. **Worked examples**

Worked examples should live in separate files such as:

`standards/examples/`

The planning commands should contain only short micro-examples for critical formatting or decision points. Larger end-to-end examples should be loaded on demand.

This keeps the default invocation context small while still making high-quality examples available when the agent needs them.

The commands should explicitly instruct the agent which example file to read for each task type.

8. **Validation of long test output:** delegate suite runs to `@investigator` (per `AGENTS.md`) or run in-session with quiet flags — pick one for `/implement_plan` step 3 and `/validate_plan` step 3.
8. **Validation of long test output**

Use `@investigator` for broad, noisy, or potentially long-running validation suites.

For `/implement_plan` step 3:

* run narrow, directly relevant tests in-session with quiet flags;
* delegate full suites, integration tests, or verbose failure analysis to `@investigator`.

For `/validate_plan` step 3:

* delegate the full validation run to `@investigator`;
* require a concise structured result containing commands run, pass/fail status, relevant failures, and artifact locations.

The main session should consume the summarized result rather than the full raw test output.

---

*This document audits; it does not redesign. Every recommendation above stays inside the existing architecture: same commands, same artifacts, same gates, same read-only subagents, same ADO-as-source-of-truth model.*
