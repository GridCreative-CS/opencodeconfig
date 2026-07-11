---
description: Scaffold a new C# application repo to the team standard — solution, tests, pipeline, docs, repo AGENTS.md.
---

# Bootstrap Repo

Run inside the freshly cloned, empty repository — the developer creates and names the repo in ADO first. `$ARGUMENTS` may give the subdomain / content descriptor if the repo name does not carry them. Deliberately mechanical: no creative decisions here. Direct pushes to `main` are acceptable until the first pipeline exists.

Repo — !`basename "$(git rev-parse --show-toplevel)"`
Branch — !`git branch --show-current`

Steps:
1. Validate the repo name: `domain.subdomain.content-descriptor` — each segment lower-case hyphenated words, ≤64 chars total, optional `P<digits>.` project prefix (e.g. `apps.safety-and-security.eib`, `P1006243.apps.training.simulation`). Wrong name → stop; renaming comes before scaffolding.
2. Derive: ContentDescriptor → PascalCase; `RootNamespace` = `Rhodium.<Subdomain>.<ContentDescriptor>`.
3. Create the layout — **all XML/YAML via bash quoted heredocs**, never large Writes:
   - `sources/<Descriptor>.sln` and `sources/Directory.Build.props`: `Company`/`Product`, the RootNamespace above, current LTS `TargetFramework`, `Nullable` and `ImplicitUsings` enabled, `Deterministic`.
   - Project stubs per the architecture baseline under the `Server.Services` / `Server.ClientSdk.*` conventions; solution folders `AutomatedTests` and `DeploymentUnits`; each `.csproj` minimal, `AssemblyName`/`RootNamespace` derived from the shared props.
   - Test projects: `<Project>.Tests` — xUnit + Shouldly + NSubstitute + `coverlet.collector`, `[Trait("Category","Unit")]` convention — and `ApplicationTests` — Reqnroll, folders `Features/`, `StepDefinitions/`, `Support/`.
   - `pipelines/build.yml` referencing `apps.dev-tools.pipeline-templates`: build, unit tests (TRX), application tests, Cobertura coverage with the **80% line-and-branch failing gate**, Doxygen fail-on-warning. If a proven example exists in the OpenCode config at `standards/examples/build.yml`, start from it; otherwise emit the file with `# TODO` markers and add the item to the human to-do list — never invent template parameters.
   - `documentation/manual/` (MadCap skeleton), `documentation/release-notes/`, and `research/` + `plans/` each with a one-line README.
   - Repo `AGENTS.md`: solution path, exact test and coverage commands, target branch, current release line (`version:` — used for `documentation/release-notes/<version>/`), deviations from standards (initially "none").
4. Verify: `dotnet build` and `dotnet test` are green on the skeleton. Report the actual output.
5. Commit on `main` in small logical groups (`#<id>` prefix if a work item exists — ask if unknown).
6. End with the human to-do list (ADO-side; the agent cannot do these):
   - Create the pipeline from `pipelines/build.yml`.
   - Branch policies — `main`/`maintenance`: 2 reviewers (developer + tester), build validation Required, check for linked work items, comment resolution On, squash merge; `feature/*`: same but 1 reviewer, basic merge; `pbi/*`, `bugfix/*`: none (push continuously).
   - Once the pipeline runs: prove the coverage gate by making a deliberate sub-threshold check fail it once.
   - After the first pipeline run is proven: capture the working `pipelines/build.yml` into the OpenCode config repo as `standards/examples/build.yml`, so future bootstraps are mechanical.
   - Register DDS topics with the Atlas team when messaging lands; SBOM (CycloneDX) via the pipeline templates per release.

Next: `/plan_feature` for the **walking skeleton** — the thinnest end-to-end slice through every layer (a message in, a persisted state change, an observable result out). Technical enablers are PBIs of that Feature with a one-line justification each — never standalone Features. When the skeleton is merged with all gates active, the repo is an "existing application" and the normal Feature path applies.
