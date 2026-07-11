# opencodeconfig

A version-controlled [OpenCode](https://opencode.ai) configuration. The `opencode/` directory in this repo mirrors OpenCode's global config directory one-to-one:

```
opencode/
├── opencode.json     # providers, model, permissions
├── tui.json          # theme (tokyonight)
├── AGENTS.md         # global rules applied to every session
├── agents/           # read-only subagents: investigator, architect, boundaries
├── commands/         # workflow slash commands (see table below)
├── standards/        # binding-rules.md — agent-readable digest of the team's binding rules
└── tools/            # custom tools (list.ts, workcheck.ts)
```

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
- The custom `list` and `workcheck` tools work (`list` satisfies `ls`-style tool calls; `workcheck` validates branch names, commit messages, and plan gates).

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

Type these as slash commands in OpenCode (e.g. `/create_plan add rate limiting`). They chain into a research → plan → implement → validate loop, each writing to disk so the working context stays lean:

| Command | What it does |
| --- | --- |
| `/research_codebase [id] <question>` | Maps how the code works *today* via read-only subagents; writes findings to `research/<date>[-feature-<id>]-<slug>.md`. Proposes no changes. |
| `/plan_feature <id> <pasted description>` | Verticality-checks a Feature and proposes its PBI breakdown as session output for Azure DevOps; creates `feature/<id>-<slug>`. |
| `/create_plan <pbi-id> <pasted PBI>` | Researches, then writes a phased, gated plan to `plans/pbi-<id>-<slug>.md` on `pbi/<id>-<slug>`. Phases are the PBI's Tasks. |
| `/implement_plan [plan] [--force "…"]` | Executes an **approved** plan phase by phase; refuses while `status ≠ approved` or Open decisions remain (override is recorded in the plan). |
| `/validate_plan [plan]` | Evidence-based PASS/FAIL appended to the plan: tests, coverage vs 80/80, gate checklists, acceptance→evidence map, tester handoff. |
| `/commit [hint]` | Atomic commits, each `#<id>`-prefixed (id from plan/branch), written as you, no AI attribution. |
| `/prepare_pr [feature <id>]` | Paste-ready Azure DevOps PR content (title, description, evidence, release note, policy + merge-through reminders). Refuses without a validation PASS. |
| `/debug <problem>` | Read-only root-cause investigation; Bug-work-item-shaped report with branch impact and a fix-tier suggestion. |
| `/plan_bugfix <bug-id> <target> <report>` | Tier B mini-plan (fix approach, regression test, release note) on `bugfix/<id>-<slug>`. Same approval gate as `/create_plan`. |
| `/review_pr <branch> [target]` | Checks a PR branch out in a worktree and reviews it read-only — scope vs plan, C# Coding Standard rule ids, secure-coding checklist, tests. |
| `/bootstrap_repo` | Scaffolds a new C# application repo to the team standard: solution, `Directory.Build.props`, test projects, pipeline, docs, repo `AGENTS.md`. |

Three delivery paths, one loop:

- **New Feature (existing app):** `/research_codebase` → `/plan_feature` → *(create PBIs in ADO)* → per PBI: `/create_plan` → *(review; set `status: approved`)* → `/implement_plan` → `/validate_plan` → `/commit` → `/prepare_pr` → *(PR in ADO)* → feature-level `/prepare_pr feature <id>`.
- **Bug fix:** `/debug` → *(tier + target branch)* → `/plan_bugfix` (Tier B) or direct fix with a regression test (Tier A) → `/validate_plan` → `/commit` → `/prepare_pr`.
- **Greenfield:** `/bootstrap_repo` → walking-skeleton Feature via `/plan_feature` → converge on the Feature path.
