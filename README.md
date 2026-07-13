# opencodeconfig

A version-controlled [OpenCode](https://opencode.ai) configuration. The `opencode/` directory in this repo mirrors OpenCode's global config directory one-to-one:

```
opencode/
├── opencode.json     # providers, model, permissions
├── tui.json          # theme (tokyonight)
├── AGENTS.md         # global rules applied to every session
├── agents/           # read-only subagents: investigator, architect, boundaries
├── commands/         # workflow slash commands (see table below)
├── standards/        # binding-rules.md (agent-readable digest) + examples/ (worked examples read on demand)
└── tools/            # custom tools (list.ts, workcheck.ts)
```

Regression tests for the tools live at `tests/workcheck/` in this repo (outside `opencode/`, so OpenCode never loads them): `node --test tests/workcheck/*.test.mjs` (Node 22.18+/24 LTS, no dependencies).

"Using" this repo means making OpenCode load the contents of `opencode/` as its global config. There are three ways to do that, below.

> [!IMPORTANT]
> This config targets a **local vLLM server** on an NVIDIA DGX Spark (`192.168.0.5:8000`, OpenAI-compatible; see [spark_model_installation_instructions.md](spark_model_installation_instructions.md)) and **disables every cloud provider**. Out of the box it only works if that machine is reachable and serving one of the two models — `nvidia/Qwen3.6-35B-A3B-NVFP4` (the default) or `nvidia/Qwen3.6-27B-NVFP4`, **one at a time** — see [The two local models](#the-two-local-models). To use a different model/provider, edit `opencode/opencode.json` (each model id appears in two places).

## Prerequisites

- [Install OpenCode](https://opencode.ai/docs/) (the `opencode` CLI).
- A reachable model provider. For the DGX Spark that backs this config, [spark_model_installation_instructions.md](spark_model_installation_instructions.md) is the server-side manual: Docker image, downloading model weights from Hugging Face, model-choice rules of thumb, the vLLM launch commands for both models, and making them survive reboots.
- This repo cloned somewhere stable, e.g. `~/Projects/opencodeconfig`.

## Where OpenCode looks for global config

| OS | Global config directory |
| --- | --- |
| macOS / Linux | `~/.config/opencode/` |
| Windows | `%USERPROFILE%\.config\opencode\` (i.e. `C:\Users\<you>\.config\opencode\`) |

You can override this location with the `OPENCODE_CONFIG_DIR` environment variable (method B).

If a config dir already exists at the default location, **back it up first** so you don't lose it:

- macOS: `mv ~/.config/opencode ~/.config/opencode.bak`
- Windows (PowerShell): `Rename-Item "$env:USERPROFILE\.config\opencode" opencode.bak`

---

## Method A — Copy the files in

A plain copy into the default config location. Simplest and most portable — no symlinks or environment variables. The trade-off: you must re-run the copy after every `git pull`.

**macOS / Linux:**

```sh
mkdir -p ~/.config/opencode
cp -R opencode/. ~/.config/opencode/
```

**Windows (PowerShell):**

```powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.config\opencode" | Out-Null
Copy-Item -Recurse -Force opencode\* "$env:USERPROFILE\.config\opencode\"
```

## Method B — Point `OPENCODE_CONFIG_DIR` at this repo

No copying or symlinking. OpenCode reads config straight from your clone, so `git pull` is the only update step. Set the variable to the repo's `opencode/` subdirectory (not the repo root).

**macOS / Linux (zsh)** — add to `~/.zshrc`, then restart the shell:

```sh
export OPENCODE_CONFIG_DIR="$HOME/Projects/opencodeconfig/opencode"
```

**Windows (PowerShell)** — persist for the current user:

```powershell
setx OPENCODE_CONFIG_DIR "C:\Users\<you>\Projects\opencodeconfig\opencode"
```

Open a new terminal (so the variable is picked up) and run `opencode`.

## Method C — Symlink into the default location

Edits in the repo take effect immediately; `git pull` updates the live config.

**macOS / Linux:**

```sh
mkdir -p ~/.config
ln -s "$HOME/Projects/opencodeconfig/opencode" ~/.config/opencode
```

**Windows** — symlinks require an **admin** terminal or Developer Mode enabled.

PowerShell:

```powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.config" | Out-Null
New-Item -ItemType SymbolicLink -Path "$env:USERPROFILE\.config\opencode" -Target "C:\Users\<you>\Projects\opencodeconfig\opencode"
```

cmd:

```bat
mklink /D "%USERPROFILE%\.config\opencode" "C:\Users\<you>\Projects\opencodeconfig\opencode"
```

---

## Verify it loaded

Launch `opencode` and confirm:

- The **tokyonight** theme is applied.
- The local model is selected (or change it with `/models`).
- The subagents `@investigator`, `@architect`, and `@boundaries` are available.
- The custom `list` and `workcheck` tools work (`list` satisfies `ls`-style tool calls, capped at 200 entries; `workcheck` validates branch names, commit messages including the id-vs-branch/plan cross-check, the plan gate, the PR gate on the last Validation section, the feature completeness gate, and repo names).

Restart OpenCode after any change to `opencode.json`, `tui.json`, `AGENTS.md`, or any file under `agents/` or `tools/` — config and tools are loaded at startup.

## The two local models

`opencode.json` defines one provider per model, but both point at the **same endpoint** — the Spark serves **one model at a time** on port 8000, and which one is a server-side choice (switching, image, model downloads, reboot persistence: [spark_model_installation_instructions.md](spark_model_installation_instructions.md)):

| Provider | OpenCode model id | Endpoint | Notes |
| --- | --- | --- | --- |
| `localllm` | `localllm/nvidia/Qwen3.6-35B-A3B-NVFP4` | `192.168.0.5:8000` | Default (`model` / `small_model`). MoE, ~3B active params → fast decode. |
| `localllm27b` | `localllm27b/nvidia/Qwen3.6-27B-NVFP4` | `192.168.0.5:8000` | Served *instead of* the 35B. Dense — every token reads all 27B params, so decode is noticeably slower. |

To use the 27B:

- **Switch the Spark to it first** — `docker stop vllm-qw36-35b && docker start vllm-qw36-27b` (see the install doc). Requests for a model the server isn't running fail with model-not-found.
- **In the TUI:** type `/models` and pick **Qwen3.6-27B-NVFP4** under "Local LLM 27B". OpenCode remembers the last-used model across sessions.
- **One-off, non-interactive:** `opencode run -m localllm27b/nvidia/Qwen3.6-27B-NVFP4 "your prompt"`
- **As the default:** set `model` (and `small_model`) in `opencode.json` to `localllm27b/nvidia/Qwen3.6-27B-NVFP4` and restart OpenCode.

The subagents (`agents/*.md`) do not pin a model — they inherit the session's model, so switching the Spark between the 35B and 27B needs no agent edits. The model id still appears in two places in `opencode.json` (the provider's `models` key and the top-level `model`/`small_model`).

## Updating

```sh
git pull
```

With **Method B** or **C**, that's all. With **Method A** (copy), re-run the copy step.

---

## Coding against weaker models

This config is built around one bet: with a small, local, sequential model, the **context window is the only lever on output quality** — and a cheap one to waste. So the architecture (aggressive delegation to read-only subagents, edit-over-write rules, a research→plan→implement→validate command set) borrows directly from HumanLayer's *[Advanced Context Engineering for Coding Agents](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md)*: keep the main context small and high-signal, push exploration into disposable subagents, and write research and plans to disk so every step starts from a clean, curated context.

![Frequent intentional compaction — the research → plan → implement → review cycle](https://github.com/user-attachments/assets/01c7818a-9a0d-4ede-a23b-fb0c2e80f843)

> Diagram from *[Advanced Context Engineering for Coding Agents](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md)* by Dex Horthy / [HumanLayer](https://humanlayer.dev).

A bad line of code costs a few lines; a bad plan costs hundreds; bad research costs thousands. The commands below front-load research and planning — the highest-leverage steps — so that's where your review effort goes.

### Workflow commands (`opencode/commands/`)

Type these as slash commands in OpenCode (e.g. `/create_plan add rate limiting`). They chain into a research → plan → implement → validate loop; every step that produces durable state writes it to disk (research docs, plans, the adopted-decomposition record) so the working context stays lean — only `/plan_feature`'s breakdown proposal itself stays session output, because Azure DevOps is the sole backlog:

| Command | What it does |
| --- | --- |
| `/research_codebase [id] <question>` | Maps how the code works *today* via read-only subagents (spot-checking their citations); writes findings to `research/<date>[-feature-<id>]-<slug>.md` and commits them on work branches. Proposes no changes. |
| `/plan_feature <id> <pasted description>` | Verticality-checks a Feature (evidence per answer) and proposes its PBI breakdown as session output for Azure DevOps; creates `feature/<id>-<slug>`; records the adopted decomposition + acceptance criteria in the Feature research doc (a design record, not a backlog). |
| `/create_plan <pbi-id> <pasted PBI>` | Researches, then writes a phased, gated plan to `plans/pbi-<id>-<slug>.md` on `pbi/<id>-<slug>`. Phases are the PBI's Tasks, carry their own tests, and map to every acceptance expectation; gate answers carry one line of evidence each. |
| `/implement_plan [plan] [--force "…"]` | Executes an **approved** plan phase by phase after a green-baseline check; refuses while the plan gate fails (override is recorded in the plan). Fresh session per 1–2 phases is the recommended cadence. |
| `/validate_plan [plan]` | Adversarial, evidence-based verdict appended to the plan — `PASS` / `PASS WITH FOLLOW-UP` / `FAIL`; a check that was not run is a FAIL. Tests, coverage vs 80/80, gate re-examination against the diff, acceptance→evidence map with revert answers, tester handoff. |
| `/commit [hint]` | Atomic commits, each `#<id>`-prefixed; `workcheck` cross-checks the id against the branch and plan. Written as you, no AI attribution. Controlled by `commit_mode` in the repo `AGENTS.md`: default `human` (stages files, prints the ready commands for you to run) — set to `model` to let the agent execute commits. |
| `/prepare_pr [--accept-gap "…"] [feature <id>]` | Paste-ready Azure DevOps PR content. Hard-gated by `workcheck`: last Validation verdict must pass; a FAIL passes only via a recorded `--accept-gap` entry in the plan. Feature mode runs the `feature-gate` against the ADO child-id list. |
| `/debug <problem>` | Read-only root-cause investigation; Bug-work-item-shaped report with fetched-git branch impact and a fix-tier suggestion; prints the Tier A evidence-note skeleton when Tier A applies. |
| `/plan_bugfix <bug-id> <target> <report>` | Tier B mini-plan on `bugfix/<id>-<slug>` off the freshly fetched target — two structural phases (red regression test, then fix). Same approval gate as `/create_plan`. |
| `/review_pr <branch> [target]` | Checks a PR branch out in a worktree (fresh session) and reviews it read-only — scope vs plan, digest rule ids (BR-CS/BR-CODE — never invented wiki ids), all six gates re-derived, secure-coding checklist, test meaningfulness. Findings carry severity + remediation. |
| `/bootstrap_repo [baseline]` | Scaffolds a new C# application repo to the team standard: solution, `Directory.Build.props` (TFM pinned in the digest), test projects, pipeline, docs, repo `AGENTS.md`. Project stubs only from a pasted architecture baseline — otherwise it skips them rather than guess. |

Three delivery paths, one loop:

- **New Feature (existing app):** `/research_codebase` → `/plan_feature` → *(create PBIs in ADO; ids recorded in the research doc)* → per PBI: `/create_plan` → *(review; set `status: approved`)* → `/implement_plan` → `/validate_plan` → `/commit` → `/prepare_pr` → *(PR in ADO)* → feature-level `/prepare_pr feature <id>`.
- **Bug fix (Tier B):** `/debug` → *(tier + target branch)* → `/plan_bugfix` → *(approve)* → `/implement_plan` (red, then green) → `/validate_plan` → `/commit` → `/prepare_pr`.
- **Bug fix (Tier A — manual by design, no plan):** `/debug` prints the evidence-note skeleton → the developer branches `bugfix/<id>-<slug>`, writes the regression test red, fixes to green, runs the suite, uses `/commit`, and prepares the PR **manually**, pasting the filled evidence note (fix, red→green quotes, suite line, coverage, release note) into the Bug and the PR. `/validate_plan` and `/prepare_pr` do not apply — they require a plan.
- **Greenfield:** `/bootstrap_repo` → walking-skeleton Feature via `/plan_feature` → converge on the Feature path.

Session hygiene: the committed plan carries all state, so run the loop across fresh sessions — one to plan, one per 1–2 implementation phases, a fresh one for validation, a fresh one (ideally another person's) for review.

### Glossary

| Term | Meaning |
| --- | --- |
| **ADO** | Azure DevOps — the work-item tracker; the **only** backlog (the repo never hosts a second one). |
| **Epic → Feature → PBI → Task** | The ADO work-item hierarchy. A **Feature** is an independently testable vertical slice of an Epic; a **PBI** (Product Backlog Item) is a ≈1-week technical breakdown of a Feature; **Tasks** are the phases of the PBI's plan file. |
| **Vertical / horizontal** | Vertical = observable behaviour through the public interface, spanning every layer needed. Horizontal = a single technical layer ("backend only", "data layer") — rejected as a Feature. |
| **Plan** | The committed markdown file (`plans/pbi-…` / `plans/bug-…`) that carries phases, gates, status, and validation evidence — the single state carrier of the loop. |
| **Gate** | A yes/no plan question (security, third-party, contracts, docs, multi-version, new-repo); *yes* pulls that topic's checklist into the plan. |
| **BR-id** | A rule id (e.g. `BR-GIT-5`) from `opencode/standards/binding-rules.md`, the agent-readable digest of the team's binding rules. `BR-CS` = curated C# coding-standard subset; `BR-CODE` = toolkit-native coding discipline. |
| **`workcheck`** | The custom tool running the deterministic checks (branch, commit-msg, plan-gate, pr-gate, feature-gate, repo-name); its PASS/FAIL verdict is final. |
| **Verdict tokens** | `/validate_plan` ends in exactly one of `PASS` / `PASS WITH FOLLOW-UP` (proven, only non-blocking gaps with owners + work items) / `FAIL` (a check failed **or was not run**). |
| **Accepted gap** | A recorded, dated exception (`/prepare_pr --accept-gap`) that lets a FAIL verdict pass the PR gate — the audit trail stays in the plan. |
| **Tier A / Tier B** | Bug sizes. Tier A = trivial, no plan, manual PR with the evidence note from `/debug`. Tier B = normal, gets a two-phase (red test → green fix) mini-plan. |
| **Red → green** | The regression test is committed failing first (red) to prove it detects the defect, then the fix makes it pass (green). |
| **Merge-through** | A maintenance fix flows forward: `maintenance/x.y` → newer maintenance branches → `main`, one PR per merge — never backward. |
| **Given/When/Then** | The BDD phrasing for acceptance criteria, executable as **Reqnroll** scenarios (the .NET BDD framework) through the application's public interface. |
| **Walking skeleton** | The first greenfield Feature: the thinnest end-to-end slice through every layer (message in → persisted state → observable result). |
| **TFM** | Target Framework Moniker — the .NET version in `Directory.Build.props`; pinned in the digest (BR-REPO-4), never taken from model memory. |
