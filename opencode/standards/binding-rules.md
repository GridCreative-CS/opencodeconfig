# Binding rules digest

Baseline: wiki standards as exported to STANDARDS_DIR on 2026-07-10. The Enterprise
Architecture wiki remains the human source of truth; this digest is the agent-readable,
enforceable subset. Version reference: this file's git history in the opencodeconfig
repo. No automated drift detection yet (accepted limitation) — re-check this digest
against the wiki quarterly, manually. Rules marked [MECH] are also enforced mechanically
(tools/workcheck.ts or command steps); if you edit one here, update those inlines in the
same change.

Cite rules by id (e.g. BR-GIT-5) in plans, reviews, and reports.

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
  repository.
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
  regex `^#\d+ \S`. [MECH]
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
  compiled from these when the Feature completes.
- BR-DOC-4: Back-end code is Doxygen-documented; the pipeline fails on Doxygen warnings.

## BR-REPO — Repositories and solutions (sources: "Git Repository Naming Standard", "C# Getting Started")
- BR-REPO-1: Repo names: `domain.subdomain.content-descriptor`, lower-case hyphenated
  words per segment, ≤64 chars; project-specific repos prefixed with the PACE
  configuration project number (e.g. `P1006243.apps.training.simulation`).
- BR-REPO-2: One solution per repo under `sources\`; `Directory.Build.props` sets
  `RootNamespace` = `Rhodium.<Subdomain>.<ContentDescriptor>`; solution folders
  `AutomatedTests` and `DeploymentUnits`; project folders per the `Server.Services` /
  `Server.ClientSdk.*` conventions.
- BR-REPO-3: Pipelines come from `apps.dev-tools.pipeline-templates`; Helm chart names
  derive from the repo name; SBOM (CycloneDX) per release via the templates.
