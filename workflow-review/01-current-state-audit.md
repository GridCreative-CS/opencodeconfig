# Current-State Audit — Qwen/OpenCode Workflow vs. Internal Standards

**Date:** 2026-07-10
**Scope:** Analysis only. No workflow files were modified; no replacement workflow is designed here.

**Inputs examined:**

| Input | Location | Contents |
| --- | --- | --- |
| `TARGET_WORKFLOW_DIR` | this repo (`opencode/` config root) | `opencode.json`, `AGENTS.md`, 3 subagents, 7 commands, `tools/list.ts`, `README.md` |
| `STANDARDS_DIR` | `D:\Downloads\guides and standards` | 19 files: work-item, git, testing, coverage, coding, docs, security, contracts, storage, SBOM standards |
| `REFERENCE_TOOLKIT_DIR` | `D:\sources\github\ai-architecture-toolkit` | External example only — workflows, DoR/DoD, feature specs, compliance gates, TDD skills |

---

## 1. Existing workflow intent

The workflow is a version-controlled OpenCode configuration built around one explicit bet, stated in the README: **with a small, local, sequential model (Qwen3.6-35B/27B on a DGX Spark via vLLM), the context window is the only lever on output quality — and a cheap one to waste.** Every design decision follows from that constraint. The architecture borrows deliberately from HumanLayer's *Advanced Context Engineering for Coding Agents* (ACE-FCA): keep the main context small and high-signal, push exploration into disposable subagents, and write research and plans to disk so every step starts from a clean, curated context.

The intended loop is: `/research_codebase` → `/create_plan` → *(human reviews the plan)* → `/implement_plan` → `/validate_plan` → `/commit`. The stated rationale: "a bad line of code costs a few lines; a bad plan costs hundreds; bad research costs thousands" — so human review effort is front-loaded onto research and plans, the highest-leverage artifacts.

### Deliberate terminology

These terms are load-bearing and were chosen on purpose; a redesign should not rename them casually:

- **research** — a factual map of what exists *today* (`research/<date>-<slug>.md`); explicitly forbidden from proposing changes.
- **plan** — a *phased*, testable implementation plan (`plans/<date>-<slug>.md`) with per-phase **success criteria** split into **Automated** (commands to run) and **Manual** (what a human must verify).
- **phase** — the unit of implementation and validation inside a plan; small, independently checkable.
- **subagent names** — `investigator` (general multi-file questions), `architect` (one concept across services/languages), `boundaries` (merge/split/extract coupling analysis). Their `description` frontmatter doubles as router bait, so the wording is functional, not cosmetic.
- **"What we're NOT doing"** — a mandatory plan section making scope-out explicit.

### Rules that appear mandatory (by tone and repetition)

- Delegate any exploration needing **>3 file reads or >2 greps** to a read-only subagent (`AGENTS.md`, repeated in `research_codebase.md` and `create_plan.md`).
- Subagents are **read-only by design** (`edit: deny`, `write: false`, `task: false`) — code changes happen only in the main session.
- **Edit over Write** for existing files; **bash quoted heredoc** for markdown/config-heavy files — because the local runtime's tool-call parser mangles dense special-character payloads and large Writes truncate silently.
- `/commit`: group into atomic commits, stage specific files (**never `git add -A`**), **no AI attribution ever**, messages written as the user.
- `/research_codebase` and `/debug` are strictly read-only.
- `/create_plan` must resolve open questions through research, **not by asking**; genuinely undecidable items go under an "Open decisions" heading.
- Model id must be kept in sync in **three places per provider** (`opencode.json` models block, top-level `model`/`small_model`, each agent's frontmatter) — desyncs fail only at request time.

### What the authors were optimizing for (mindset to preserve)

1. Context frugality above all; disposable exploration.
2. Durable artifacts on disk instead of long conversations ("frequent intentional compaction").
3. Honest, evidence-based reporting (`/validate_plan`: "Be honest about gaps"; `/debug` reports Expected/Found; `/implement_plan` states plan-vs-reality mismatches instead of silently deviating).
4. Human review concentrated at the plan stage, not at the diff stage.
5. Defensive workarounds for a weak runtime (heredocs, the custom `list` tool, Edit-over-Write) — these exist because of the model, not as style preferences.

## 2. Existing workflow strengths

- **The research → plan → implement → validate → commit pipeline is a genuinely good skeleton.** It already separates understanding, deciding, doing, and verifying — the same separation the internal way of working expresses as Feature → PBI → Task → test → PR, just without the work-item vocabulary.
- **Artifacts on disk are reviewable and resumable.** Plans have checkboxes; `/implement_plan` resumes from the first unchecked item; `/validate_plan` compares implementation against the plan's own success criteria. This is a working traceability chain (question → research doc → plan → diff → validation report), even if it isn't wired to Azure DevOps.
- **Per-phase automated + manual success criteria** anticipate exactly the split the internal standards make between CI-gated automated tests and tester sign-off.
- **Read-only subagent discipline is enforced in config, not just prose** (permissions in frontmatter), so the guarantee survives model misbehavior.
- **The rationale is documented.** README and the repo's own instructions explain *why* every odd rule exists (parser mangling, silent truncation, the phantom `list` tool, model-id triplication). This is rare and valuable — a redesign can distinguish load-bearing rules from incidental ones.
- **Commit hygiene** (atomic commits, imperative why-focused messages, no bulk staging) is compatible with, and stricter than, most team practice.
- **`/debug` as a read-only investigation** that explicitly flags what is outside the agent's reach (browser console, external services) matches the reported-vs-actual framing the team uses for Bug work items.

## 3. Gaps and contradictions

### Gaps (things the workflow simply has no concept of)

1. **No work-item awareness.** Nothing in any command mentions Epics, Features, PBIs, Tasks, Bugs, or Azure DevOps. `/create_plan` accepts "a path to a ticket/spec file" — the only nod to a backlog, and it assumes the ticket is a local file.
2. **No branching step.** No command creates or checks the branch type. The internal standard requires `feature/00000-name`, `pbi/00000-name`, `bugfix/00000-name` branches; the workflow commits to whatever branch is checked out.
3. **No pull-request step.** The loop ends at `/commit`. In the internal process, integration happens *only* via PRs with reviewer/tester policies; a workflow that ends at local commits stops one step short of the team's actual definition of "integrated".
4. **No test-strategy awareness.** `/implement_plan` says "run the project's automated checks (test/build/lint — detect the commands from the repo)". The internal standards are far more specific: application tests through public interfaces (BDD/Reqnroll, test diamond), unit tests for remaining details, 80% line *and* branch coverage as a CI-blocking gate, machine-readable test results. None of this is detectable "from the repo" reliably, and none is referenced.
5. **No delivery-path differentiation.** One loop serves all work. The team distinguishes three paths — new functionality on an existing application, bug fix on an existing application, and greenfield — which differ in branch type, review/tester involvement, maintenance-branch merge-through, and (for greenfield) repository naming/solution scaffolding. Only the bug-fix path has partial support (`/debug`), and it stops at diagnosis with no bridge to a fix workflow.
6. **No documentation obligations.** Feature completion at work includes MadCap user-doc topics, Doxygen-clean code (pipeline fails on missing docs), and per-PBI release notes feeding the changelog. Plans' success criteria never prompt for any of this.
7. **No security/dependency checkpoints.** Adding a third-party library requires the checklist in the Third-Party Library Standard; secure-coding rules (server-side validation, central auth service, no sensitive data in logs) are review criteria. Neither `/create_plan` nor `/validate_plan` mentions them.

### Contradictions (internal, or with the standards)

1. **Commit messages.** `/commit` mandates "clear imperative message that explains why". The Git Development Standard mandates every commit message **start with `#00000`** (the work-item id) for auto-linking. As written, `/commit` produces messages that violate the standard on every commit.
2. **`AGENTS.md` vs `tools/list.ts`.** `AGENTS.md` states "There is no `list` tool. To list a directory, use `glob` … or `bash ls`" — but the repo ships `tools/list.ts` precisely so that `list` calls work. One of the two is stale (the tool's own comments suggest `AGENTS.md` predates it).
3. **`/local_review` assumes GitHub forks.** It parses `gh_username:branch`, adds `git@github.com:USER/REPO` remotes, and derives ids like `eng-1696` from branch names. Work runs on **on-premise Azure DevOps** with a single-repo branch model and `#00000` work items — the command's entire mechanics (fork remotes, GitHub SSH, Linear-style ticket slugs) don't apply there.
4. **"Never ask" vs plan review as the human gate.** `/create_plan` resolves everything itself and buries residual uncertainty in "Open decisions", while the README's whole premise is that the human reviews the plan. This works only if the human reliably reads "Open decisions"; nothing in the loop surfaces those decisions or blocks `/implement_plan` on them.
5. **`/validate_plan` fallback is fragile.** With no argument it "infers the plan from recent commits" — but `/commit` runs *after* validation in the canonical loop, so at validation time the changes may be uncommitted and inference has nothing to work with.
6. **Subagents pin the 35B model in frontmatter** while the config offers two interchangeable providers. When the Spark serves the 27B, every delegation—the workflow's core mechanism—fails with model-not-found. Documented in the README as a gotcha, but it contradicts the design goal of the two-provider setup.

## 4. Undocumented assumptions (team knowledge the workflow depends on)

- **The human reviews the plan between `/create_plan` and `/implement_plan`.** Stated once in a README table caption; no command enforces or even mentions it.
- **`research/` and `plans/` lifecycle is undefined.** Are they committed to the work repo? Gitignored? Cleaned up? `/commit` groups "the session's changes" — plausibly sweeping plan files into product commits. Nothing says.
- **The Spark is reachable and serving the right model.** All failure modes (wrong model, server down, model switched mid-session) surface as raw request errors the user must interpret.
- **Which repo conventions "detect the commands from the repo" can find.** The team's repos have `pipelines/build.yml`, a single solution under `sources/`, `ApplicationTests` projects — the detection heuristic silently relies on this shape without naming it.
- **Branch discipline is the user's job.** The workflow assumes you're already on an appropriate branch with an appropriate work item, because it has no concept of either.
- **Ticket ids live in branch names in GitHub/Linear style** (`eng-1696`) — an assumption imported from the HumanLayer source material, not from the team's `pbi/00000-name` convention.
- **`opencode.json` grants `edit: allow`, `bash: allow`** globally — the safety model assumes the plan-review gate plus read-only subagents are sufficient control, which is nowhere stated as a decision.
- **English variant, message style, and doc obligations** are assumed to be whatever the model produces; the team standard is British English for all documentation.

## 5. Relevant internal standards (reference, don't copy)

The redesign should *point at* these documents (they live in the on-prem Azure DevOps wiki; the local copies in `STANDARDS_DIR` are exports), not restate them:

| Standard | Rules that bind a coding workflow |
| --- | --- |
| **EPIC/Feature/PBI title guidelines** | Titles carry product scope + work scope + a recognizable end. Bugs parent under maintenance features; unparented bugs are implicitly deprioritized; one bug per affected product version. Project numbers are **tags**, never parent/child structure. |
| **Git Development Standard** | Periodic integration (features integrate only when fully implemented and tested). Branch types: `main`, `maintenance/x.y`, `feature/00000-name`, `pbi/00000-name`, `bugfix/00000-name`. PBIs ≈ 1 week, always single-repo; features may span repos. Commits start with `#00000`. Branch policies: 2 reviewers (dev + tester) into main/maintenance, 1 dev into feature; build validation required; PBI/bugfix branches have **no** policies (push continuously). Code review happens at PBI→feature PRs, **not** at feature→main. Maintenance fixes merge through to all newer branches immediately. Teams may skip PBI branches (then feature branch acts as the dev branch and the final review carries all weight). |
| **Git Repository Naming Standard** | `domain.subdomain.content-descriptor` (e.g. `apps.safety-and-security.eib`); fixed domain/subdomain lists; project-specific repos prefixed with the PACE configuration project number. |
| **Quality gate for code coverage** | ≥80% branch **and** line coverage, RFC-2119 MUST, measured in CI, gate blocks PRs by failing the pipeline. Mandatory for new apps and new code; waivers are temporary and logged in the Decision Log. |
| **Application Testing Governance** (+ C# annex) | Test diamond: application tests above unit tests carry most functional coverage. BDD/Gherkin via Reqnroll; tests drive the app through its **public interface** (API, UI, messages). `ApplicationTests` project with `Features/`, `StepDefinitions/`, `Support/`. CI publishes JUnit-XML-style results; slow suites split into PR smoke subset + nightly full run; flaky tests quarantined with owner + ticket. |
| **Unit Testing Governance** | **The export is empty (0 bytes)** — see Open questions. Referenced by other standards as if it exists. |
| **C# Coding Standard** | Mandatory. Rule-id scheme (`NC.D.4` etc.) designed for citation in PR comments. Naming/formatting/structure through C# 12; several sections still `TODO`. |
| **TypeScript Coding Standard** | `strict` + `noUncheckedIndexedAccess`; centralised ESLint/tsconfig from the `rhapsody` building-blocks repo; no `any` (use `unknown`). |
| **Secure Coding Standard** | OWASP-derived: server-side validation, central auth/authz services, no sensitive data in logs/errors, parameterized queries, tests for auth failures. |
| **Third-Party Library Standard** | Checklist (alternatives, reputation, maintenance, security, license…) before adopting any dependency; approval process itself still undecided. |
| **Documentation Standard** | British English. Three user-doc levels (commercial/operator/technical) authored in MadCap under `documentation\manual\`; changelog auto-compiled from **per-PBI release notes**; developer docs via Doxygen — pipeline fails on undocumented code. |
| **C# Getting Started / solution structure** | One solution per repo under `sources\`, `Directory.Build.props` with `Rhodium.Subdomain.ContentDescriptor` root namespace, `AutomatedTests` vs `DeploymentUnits` solution folders. |
| **Data Storage / Message Topic / Proto / Helm / SBOM standards** | Prescribed tech per storage type (Redis/EventStoreDB/Neo4j/PostgreSQL); DDS topic naming + registration with the Atlas team; protobuf style; helm chart naming from repo name; CycloneDX SBOM per release via pipeline templates. Relevant to plans that touch contracts, storage, or deployment. |

## 6. Misalignment with actual team practices

Mapping the workflow onto the Epic → Feature → PBI → Task → Bug model and the three delivery paths:

- **Azure DevOps is the source of truth; the workflow's only truth is repo files.** `plans/<date>-<slug>.md` is, functionally, a private backlog: it decomposes work into phases with acceptance criteria — exactly what PBIs and Tasks are for. Kept as-is, plans will drift from (or duplicate) the board. The plan artifact is still valuable as the *Task-level* breakdown a developer owns, but its identity, naming, and lifecycle need to hang off a work item rather than a date-slug.
- **A plan "phase" is closest to a Task; a whole plan is closest to a PBI.** The workflow has no unit corresponding to a Feature (independently testable vertical part of an Epic) and no notion that a PBI must fit one repo and ~one week.
- **The loop's endpoint is wrong for the team.** Work is "done" at the team level when a PR passed dev(+tester) review and build validation into the right target branch — not when local commits exist. `/validate_plan`'s "Manual testing needed" list is effectively the tester handoff, but it goes nowhere.
- **Path 2 (bug fix) is half-supported.** `/debug` produces a good root-cause report but there's no bridge: no Bug work item reference, no `bugfix/00000-` branch, no "fix + test proving the regression" convention, no awareness that a bug affecting multiple versions means multiple bugs and maintenance-branch merge-through.
- **Path 3 (greenfield) is unsupported.** Nothing scaffolds repo naming, `sources\` solution structure, `Directory.Build.props`, pipeline `build.yml`, or the `ApplicationTests` project — the highest-friction, most standards-dense moments of a new application.
- **`/local_review` solves a problem the team doesn't have** (fork-based GitHub review) **and misses the one it does have** (reviewing an Azure DevOps PR branch, commenting per coding-standard rule ids, dev-then-tester sequencing).
- **The commit convention conflict (§3) is the sharpest daily misalignment**: every `/commit` without `#00000` breaks work-item auto-linking that the team's administration relies on.

None of this says the ACE-FCA core is wrong for the team — the constraint (weak local model) and the response (context engineering) remain valid. The misalignment is that the workflow models a *solo GitHub developer*, while the team's process is *work-item-driven Azure DevOps with layered review*.

## 7. Useful principles from the reference toolkit

Transferable ideas (principles, not files):

1. **Explicit inputs and outputs per step, with canonical paths.** Every toolkit step names what it reads and the exact file it writes ("one slice = one spec file = one parts folder"). The OpenCode commands already half-do this; making each command's contract explicit would let the loop be validated mechanically.
2. **Definition of Ready / Definition of Done as gates, not prose.** DoR ("dependencies verified present in the codebase — check, don't assume; open questions resolved or explicitly recorded") maps directly onto the gap between `/create_plan` and `/implement_plan`. DoD's "no silent contract changes — all contract surfaces explicitly declared changed or unchanged" resonates strongly with the team's message-topic/proto/SBOM standards.
3. **The verticality test.** "Independently testable vertical part" is *already* the team's own definition of a Feature; the toolkit shows how to make that testable as three yes/no questions applied during planning. Useful for judging whether a plan's phases are demonstrable increments or horizontal layers.
4. **Review verdicts with teeth.** Each executed part ends in an explicit `APPROVED` / `REJECTED — MUST FIX` verdict before the next part starts. `/validate_plan`'s done/partial/missing status is close; the missing idea is that validation should *block* progression, not just report.
5. **Traceability by citation.** The toolkit rejects "per architecture" claims without a document reference. The team equivalent: review comments cite coding-standard rule ids; commits cite `#00000`. A redesigned workflow should require citations to work items and standards, not generic claims.
6. **Making implicit knowledge explicit in one per-project context file.** `ai/project-context.md` is the toolkit's answer to "undocumented team knowledge". The OpenCode workflow currently relies on the model detecting repo conventions; a small per-repo context file (test commands, branch target, work-item id) would remove its most fragile heuristics.
7. **Conditional gates chosen by explicit trigger questions** (six yes/no questions select full vs lightweight compliance review). A cheap pattern for scaling ceremony to risk — relevant for deciding when a plan needs the security/dependency/docs checkpoints from §3.
8. **Canonical step numbering / stable names** so every artifact can refer to a step unambiguously.

## 8. Reference-toolkit ideas that should NOT be adopted

1. **The repo-file backlog.** `architecture/delivery-plan.md`, `feature-specs/`, per-slice folders — the toolkit's entire planning state lives in the repo. The team's constraint is explicit: Azure DevOps is the source of truth; do not build a parallel backlog in files. (Only developer-level, single-PBI working notes — the existing `plans/` idea — remain justifiable.)
2. **The multi-agent persona roster** (orchestrator, backend, frontend, QA, DevOps, integration-reviewer agents). A sequential local model cannot afford persona-per-role delegation; the existing three narrow *read-only* subagents are the right shape for this runtime.
3. **Its terminology.** "Slices", "Parts", "Modes A–D", "golden datasets", "Phase 1b" would collide with the team's established Epic/Feature/PBI/Task/Bug vocabulary and the workflow's own research/plan/phase terms. The team's words win.
4. **The architecture-phase preconditions** (`architecture-final.md` + ADRs must exist before any implementation). The team already has an Enterprise Architecture wiki, reference architecture, and an Architecture Board; importing the toolkit's self-contained architecture pipeline would duplicate and contradict that governance.
5. **The UI-gate machinery** (design-system generation, UI compliance checks, browser-verification evidence files, two-viewport rules). Built for greenfield web apps; the Rhodium suite's UI standards, market-segment docs, and tester-based user tests follow a different regime.
6. **The modular-monolith default.** The team's reference architecture is a distributed, message-bus-centric system with prescribed storage per data type — the toolkit's architectural defaults simply don't apply.
7. **The sheer gate volume.** Per-part quality reports + per-part code reviews + compliance reports + verification checklists are affordable for cloud-model teams; on a sequential local model each gate is paid for in scarce context. Adopt the *principle* of explicit gates (§7), at a fraction of the ceremony.
8. **Its folder structure and file names** — explicitly out of scope per the review brief, and they'd fight both the OpenCode config layout and the team's repository-structure standard.

## 9. Open questions

**About the workflow's intent (for the original author — you):**

1. Are `research/` and `plans/` meant to be committed to the product repo, kept local, or gitignored? Should `/commit` be forbidden from staging them?
   - commit them
2. Is the plan-review-by-human gate meant to be enforced (e.g., `/implement_plan` refusing to run while "Open decisions" is non-empty), or deliberately left to discipline?
 I would enforce it, but with an explicit override for exceptional cases. By default, /implement_plan should refuse to run while “Open decisions” contains unresolved items, because those decisions can materially affect the implementation. If needed, an override such as --force could be allowed, but it should require a written justification and record that the gate was bypassed. are you able to do this?
3. Is `/local_review` actually used at work, or is it a GitHub-era leftover that should be redefined around Azure DevOps PRs? is a leftover
4. Should the `AGENTS.md` "there is no `list` tool" paragraph be reconciled with `tools/list.ts` (stale doc), independent of this review? yes

**About the environment (determines what a redesigned workflow can even do):**

5. Can the machine running OpenCode reach the on-prem Azure DevOps (`tfs.rhmarine.com`) — and is there tooling (az CLI, REST, MCP) the local model could use to read/link work items, or must work-item ids be supplied by the developer as command arguments? there is none yet. but we are planning to implement them in the future. now they must be supplied by the developer
6. Do the internal-standard wiki pages need to be mirrored somewhere the agent can read (the `STANDARDS_DIR` export?), or is referencing URLs sufficient for the humans while the workflow encodes only the rules that bind it (branch names, `#00000`, coverage gate)?
  The agent should not depend on wiki URLs alone, because it may not be able to access them reliably and the content may be too ambiguous to enforce directly. The binding rules should be encoded explicitly in the workflow or mirrored into an agent-readable STANDARDS_DIR.

I would keep the wiki as the human source of truth, while maintaining a concise, version-controlled agent-readable standards file containing the rules, exceptions, and examples the agent actually needs. For simple deterministic rules such as branch names, #00000, and coverage gates, encode them directly in validation logic rather than relying on prose.

**About team practice (don't invent — ask):**

7. Does your team use PBI branches or the sanctioned "skip PBI branches" deviation? This decides which branch the workflow should create and where review effort lands. we use pbi branches
8. Which stacks does the workflow need to serve day-to-day (C#, C++, TypeScript)? The standards' depth differs sharply per stack (e.g., no TS application-testing governance exists yet). mainle c# for now
9. The **Unit Testing Governance export is empty** — is there a real document to obtain, or is it genuinely unwritten? Other standards reference it as authoritative. text added
10. `input libstandard.md` is a byte-for-byte duplicate of `secure coding.md` — was an Input Validation Library standard intended here? If it exists, it likely affects plan checklists. input livstandard.md removed
11. For bug fixes affecting multiple shipped versions: is the maintenance-branch merge-through executed by the same developer (and should the workflow prompt for it), or handled by someone else? can be handled by someone else
12. Are per-PBI release notes (feeding the changelog) currently written in the work item, or in the repo? This determines whether the workflow should generate them at `/commit`/PR time. both

---

*Next pass (not this document): design the replacement workflow — mapping the research/plan/implement/validate loop onto the three delivery paths, the Epic/Feature/PBI/Task/Bug model, and the branch/PR/testing standards above, while preserving the context-engineering core.*
