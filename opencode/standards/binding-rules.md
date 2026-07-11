# Binding rules digest

Baseline: wiki standards as exported to STANDARDS_DIR on 2026-07-10. The Enterprise
Architecture wiki remains the human source of truth; this digest is the agent-readable,
enforceable subset. Version reference: this file's git history in the opencodeconfig
repo. No automated drift detection yet (accepted limitation) — re-check this digest
against the wiki quarterly, manually. Rules marked [MECH] are also enforced mechanically
(tools/workcheck.ts or command steps; regression tests in tests/workcheck/ at the config
repo root); if you edit one here, update those inlines in the same change.
Exception to wiki provenance: BR-CODE is toolkit-native execution discipline (no wiki
source); BR-CS is a curated subset of the C# Coding Standard wiki export.

Cite rules by id (e.g. BR-GIT-5) in plans, reviews, and reports. Read one section at a
time (sed extraction — pattern in AGENTS.md), not the whole file.

## BR-WI — Work items (source: "EPIC/Feature/PBI title guidelines")
- BR-WI-1: Epic = customer-facing product scope. Never a project, vessel, repository,
  team, or release grouping — those are tags (PACE configuration project number) or
  queries, never tree structure.
- BR-WI-2: Feature = independently testable vertical part of an Epic: observable
  behaviour, proves a meaningful part of the Epic, includes all technical areas needed,
  testable as an integrated result, not only a frontend/backend/database/infrastructure/
  testing layer.
- BR-WI-3: Verticality test (all three must be yes): (1) tester-observable through the
  public interface? (2) still meaningful if every other Feature were cancelled?
  (3) includes every layer needed for the demonstration?
- BR-WI-4: PBI = technical breakdown of a Feature: clear contribution to the parent,
  bounded scope, independently reviewable, acceptance expectations present, ≈1 week, one
  repository. Sizing anchors (default guidance, not a team-enforced limit): a Feature is
  typically 2–6 PBIs; a PBI ≈1 week ⇒ roughly 2–5 plan phases producing one reviewable
  diff. Outside the range: propose a split or merge and let the developer decide — never
  split or combine work merely to hit the numbers.
- BR-WI-5: Task = developer-owned implementation step, defined after picking up the PBI.
  In this workflow, Tasks are the phases of the PBI's plan file. Tasks never introduce
  new functional scope — scope growth means a new PBI.
- BR-WI-6: Titles carry product scope + work scope + a recognisable end.
- BR-WI-7: Bug = pinned expected vs actual behaviour + affected version, falsifiable.
  One Bug per affected product version (or one maintenance cycle covering all lines, per
  team decision). Bugs planned for release are parented under a maintenance Feature
  (e.g. "Rhodium INS maintenance release 3.0.0.11"); unparented bugs are implicitly
  deprioritised.

## BR-GIT — Branches, commits, PRs (source: "Git Development Standard")
- BR-GIT-1: Branch types: `main`, `maintenance/x.y` (release versions only),
  `feature/00000-name`, `pbi/00000-name`, `bugfix/00000-name`. [MECH]
- BR-GIT-2: Branch regex: `^(feature|pbi|bugfix)/\d+-[a-z0-9][a-z0-9-]*$`. [MECH]
- BR-GIT-3: PBI branches fork off their feature branch; bugfix branches off the oldest
  affected main/maintenance branch (fixes flow forward via merge-through, never
  backward); bugs found while testing a feature → bugfix branch into the feature branch.
- BR-GIT-4: Push PBI/bugfix branches continuously (several times per day); they carry no
  policies.
- BR-GIT-5: Every commit message starts with `#00000` and a space (the work-item id) —
  regex `^#\d+ \S`; the id must equal the branch's id and the plan's `work_item`. [MECH —
  workcheck commit-msg cross-checks all three]
- BR-GIT-6: Review ladder: PBI→feature PR = 1 developer reviewer — the code review
  happens HERE. Feature→main/maintenance PR = 1 developer (sanity check, no code review)
  + 1 tester (user tests, or informed sign-off). Bugfix PR = 1 developer first, then the
  tester. Build validation required on all policied branches; link the work item
  (manual); comment resolution on.
- BR-GIT-7: Resolve feature-branch merge conflicts with main before involving the tester
  (fresh PBI branch pulling main into the feature branch).
- BR-GIT-8: Maintenance fixes merge through to all newer maintenance branches and main
  immediately, one PR per merge; forced completion allowed with permissions (already
  reviewed); manual retest recommended for complex merges.
- BR-GIT-9: Merge types: squash for main/maintenance; basic (no fast-forward) for
  feature/PBI. Delete source branches after merging (feature branches manually).

## BR-COV — Coverage gate (source: "Quality gate for code coverage", RFC 2119)
- BR-COV-1: ≥80% line AND ≥80% branch coverage. [MECH — pipeline]
- BR-COV-2: MUST for new applications and for new code of existing applications; SHOULD
  for existing code.
- BR-COV-3: Measured in the CI pipeline; below threshold → the pipeline fails and blocks
  the PR.
- BR-COV-4: Waivers: temporary only, by technical product manager / team management,
  recorded in the Decision Log.

## BR-TEST — Testing (sources: "Application Testing Governance", "Unit Testing Governance")
- BR-TEST-1: Test diamond — application tests above unit tests carry most functional
  coverage; unit tests cover the remaining detail.
- BR-TEST-2: Application tests drive the app through its PUBLIC interface (API, UI,
  messages) using BDD/Gherkin via Reqnroll, in an `ApplicationTests` project with
  `Features/`, `StepDefinitions/`, `Support/`.
- BR-TEST-3: Unit tooling: xUnit + Shouldly + NSubstitute + `coverlet.collector`;
  `[Trait("Category","Unit")]`; local filtered runs
  `dotnet test --filter "Category=Unit"`.
- BR-TEST-4: CI publishes machine-readable results (TRX / JUnit-XML style) and Cobertura
  coverage; slow suites split into a PR smoke subset + nightly full run.
- BR-TEST-5: Flaky tests are quarantined (`[Trait("Category","Quarantined")]`) only with
  an owner and a tracked work item.
- BR-TEST-6: A bug fix carries a regression test proving red→green; if impractical,
  record why and list the manual re-test instead.

## BR-SEC — Secure coding checklist (source: "Secure Coding Standard", OWASP-derived)
Copy into any plan whose security gate is yes; confirm item-by-item at validation:
- [ ] All data validation happens server-side; validation failures reject the input.
- [ ] Passing and failing tests exist for input validation.
- [ ] Authentication uses the central service, enforced server-side, fails securely;
      tests prove unauthenticated users have no access.
- [ ] Authorisation uses the central service and trusted server-side objects; enforced
      on every request; tests prove unauthorised users have no access.
- [ ] Sensitive transmissions encrypted; crypto failures fail securely and are handled
      (warn, log).
- [ ] Error responses disclose no sensitive data, no stack traces; generic messages.
- [ ] Logs go to the central logging service; contain user id, device id, timestamp,
      event data; contain NO sensitive information; tests prove expected events log.
- [ ] Database access uses parameterised queries.

## BR-3P — Third-party library checklist (source: "Third-Party Library Standard")
Fill in for any plan whose third-party gate is yes; adoption stays an Open decision until
the developer approves:
- [ ] Alternatives: standard library insufficient; buy beats build; no better library.
- [ ] Reputation: well-known package manager; active community; popular.
- [ ] Maintenance: recent updates at a reasonable interval; issues addressed; reasonable
      bus factor.
- [ ] Quality: high code quality; documented; we could take over maintenance.
- [ ] Security: vulnerabilities addressed quickly; no unfixed old CVEs.
- [ ] Dependencies: few, and themselves healthy.
- [ ] Purpose/scope: functionality matches need and size; lightweight.
- [ ] Testing: high test coverage, especially of the functionality we use.
- [ ] Licence: compatible with the product.

## BR-CON — Contracts (sources: "Message Topic", "Proto", "Data Storage" standards)
- BR-CON-1: No silent contract changes — every plan touching messages, protos, storage
  schemas, or public APIs declares each contract surface explicitly CHANGED or UNCHANGED.
- BR-CON-2: New/changed DDS message topics are registered with the Atlas team; follow
  the topic naming standard.
- BR-CON-3: Storage technology is prescribed per data type — Redis / EventStoreDB /
  Neo4j / PostgreSQL; deviations go to the Architecture Board, not into a plan.
- BR-CON-4: Protobuf changes follow the proto style standard.

## BR-DOC — Documentation (source: "Documentation Standard")
- BR-DOC-1: ALL documentation in British English (RH Marine Brandbook).
- BR-DOC-2: User docs are MadCap topics under `documentation\manual\` in the application
  repo; developers write, the documentation expert edits.
- BR-DOC-3: Every completed PBI has a release note, in BOTH the work item and the repo:
  `documentation/release-notes/<version>/pbi-00000.md`, where `<version>` is the repo's
  current release line, recorded as `version:` in the repo `AGENTS.md`. The changelog is
  compiled from these when the Feature completes. [MECH — workcheck feature-gate]
- BR-DOC-4: Back-end code is Doxygen-documented; the pipeline fails on Doxygen warnings.

## BR-REPO — Repositories and solutions (sources: "Git Repository Naming Standard", "C# Getting Started")
- BR-REPO-1: Repo names: `domain.subdomain.content-descriptor`, lower-case hyphenated
  words per segment, ≤64 chars; project-specific repos prefixed with the PACE
  configuration project number (e.g. `P1006243.apps.training.simulation`). [MECH —
  workcheck repo-name]
- BR-REPO-2: One solution per repo under `sources\`; `Directory.Build.props` sets
  `RootNamespace` = `Rhodium.<Subdomain>.<ContentDescriptor>`; solution folders
  `AutomatedTests` and `DeploymentUnits`; project folders per the `Server.Services` /
  `Server.ClientSdk.*` conventions.
- BR-REPO-3: Pipelines come from `apps.dev-tools.pipeline-templates`; Helm chart names
  derive from the repo name; SBOM (CycloneDX) per release via the templates.
- BR-REPO-4: New applications target `TargetFramework` **net10.0** (maintainer-pinned
  team LTS — update this value here when the team standard moves; never substitute the
  model's own notion of "current LTS"). Existing applications keep their current target
  framework unless an upgrade is explicitly part of the requested work, required by repo
  standards, or specified by an approved ADR.

## BR-CS — C# coding standard, curated subset (source: "C# Coding Standard" wiki export)
Curated 2026-07-11: only rules clear, stable, and statable enough for agent execution
and review. The full wiki remains the human source of truth — broader coding-standard
review may still require human judgement; re-check quarterly with the rest of the digest.
- BR-CS-1: Naming: PascalCase types/members/constants, camelCase locals/parameters,
  `_camelCase` private fields, `I`-prefixed interfaces, `Async` suffix on async methods.
- BR-CS-2: One public type per file, filename = type name; namespaces follow the folder
  path under the `RootNamespace` (BR-REPO-2).
- BR-CS-3: Nullable reference types stay enabled; never silence flow analysis with `!` —
  when a guard method returns the validated value, assign and use that return value.
- BR-CS-4: Public methods null-guard reference-type parameters at the boundary,
  including delegates (`Func<>`/`Action<>`). Generic entity ids also guard
  `default(TId)` via `EqualityComparer<TId>.Default.Equals(id, default!)` — value types
  like `Guid.Empty` pass null checks but are invalid identities.
- BR-CS-5: Property getters are cheap — no allocation, no I/O. Read-only collection
  wrappers (`.AsReadOnly()`) are computed once in the constructor and cached.
- BR-CS-6: In success/failure (discriminated) result types, variant-specific properties
  throw `InvalidOperationException` on the wrong variant, backed by a nullable field —
  never rely on an enum's silent default 0.
- BR-CS-7: Exceptions: catch only what you handle; never swallow silently; rethrow with
  `throw;` (preserve the stack); no exceptions for control flow.
- BR-CS-8: Logging goes through the injected central logging abstraction with structured
  message templates (no string interpolation in the template); no sensitive data (BR-SEC).
- BR-CS-9: Async all the way: no `.Result` / `.Wait()` / `GetAwaiter().GetResult()`;
  public async APIs accept a `CancellationToken` and pass it through.
- BR-CS-10: Dependencies enter via constructor injection; no service locator, no `new`
  for injectable services; lifetimes explicit — never capture a scoped service in a
  singleton.
- BR-CS-11: Public API changes are additive by default; a breaking change is legitimate
  only when the plan declares that contract surface CHANGED (BR-CON-1).
- BR-CS-12: Data access is parameterised (BR-SEC) and stays inside the data-access
  boundary of the project layout; transactions are explicit at the unit-of-work boundary.
- BR-CS-13: Public back-end APIs carry Doxygen comments describing behaviour, not
  restating the signature (BR-DOC-4).
- BR-CS-14: Prohibited: public mutable fields; `dynamic` without a recorded reason;
  `DateTime.Now`/`UtcNow` in domain logic (inject `TimeProvider`); `Console.WriteLine`
  in product code.

## BR-CODE — execution discipline (toolkit-native; no wiki source)
Pre-edit checklist for `/implement_plan`; citable by `/review_pr`.
- BR-CODE-1: Before editing a file, read it fully plus its nearest tests and at least
  one sibling doing something similar; match their patterns.
- BR-CODE-2: Follow repository patterns over personal defaults — validation, error
  handling, logging, configuration, DI, async, and cancellation are done the way the
  surrounding code does them.
- BR-CODE-3: Respect architecture and dependency boundaries (the plan's "Affected areas
  and standards" names them); a boundary crossing is a mismatch, not an edit.
- BR-CODE-4: Prefer the smallest correct implementation; no speculative abstractions,
  no configurability nobody asked for.
- BR-CODE-5: No new dependency without the third-party gate (BR-3P) plus Open-decision
  approval.
- BR-CODE-6: Public contracts (APIs, messages, schemas) are preserved unless the plan
  explicitly declares them CHANGED (BR-CON-1).
- BR-CODE-7: No placeholders, TODOs, fake/stub implementations, commented-out code, or
  dead code in committed work.
- BR-CODE-8: No unrelated cleanup — incidental reformatting/renames in touched files go
  to the plan's Deviation log as flags, not edits.
- BR-CODE-9: Tests assert behaviour a user or caller can observe;
  construct-and-assert-not-null or call-and-assert-no-throw tests are not tests.
- BR-CODE-10: Mock-only tests that verify the mock was called, with no behavioural
  assertion, are rejected; prefer the test diamond (BR-TEST-1).
- BR-CODE-11: Run the narrowest relevant check after each change; never claim a result
  you did not run and read.
- BR-CODE-12: Ambiguity (unclear convention, two plausible patterns) is reported as a
  mismatch or Open decision — never resolved by inventing a convention.
