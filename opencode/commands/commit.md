---
description: Stage and commit this session's changes as focused commits prefixed with the work-item id.
---

# Commit

Session state:
- Status — !`git status`
- Diffstat — !`git diff --stat`
- Branch — !`git branch --show-current`
Mode — read `commit_mode` from the repo `AGENTS.md`: `bash -c 'grep "^commit_mode:" AGENTS.md 2>/dev/null || echo "commit_mode: human"'`; absent or any value other than `model` → treat as `human`.

`$ARGUMENTS` may give a message hint or scope; otherwise infer intent from the diff.

Steps:
1. Derive the work-item id: from the plan on this branch (`work_item:` frontmatter), else from the branch name (`pbi/00000-`, `bugfix/00000-`, `feature/00000-`). Neither yields an id → stop and ask for one; never invent an id and never commit without one.
2. Read the diff (`git diff`, plus `git diff --staged` for anything already staged) to understand what changed and why.
3. Group related files into one or more logical, atomic commits. Plan and research files are committed like any other change.
4. Stage each group with `git add <specific files>` — never `git add -A` or `git add .`.
5. Each message: `#<id> <clear imperative summary that explains why>`. Check it with the `workcheck` tool (`check: "commit-msg"`, `message: <msg>`, and `plan: <path>` when a plan exists) before committing — it verifies the shape AND that the id matches the branch id and the plan's `work_item`; a stale id from earlier in the session would silently mis-link the commit in ADO. On `main`/`maintenance` the branch carries no id — the tool notes this and checks shape (and plan id, when given) only.
6. **`commit_mode: model`** — execute `git commit` for each staged group; show `git log --oneline -5`.
   **`commit_mode: human` (the default when the key is absent)** — do NOT run `git commit`. For each logical commit, print a "Ready to commit" block with the exact commands to run:
   - `git add <the specific files staged above>`
   - `git commit -m "#<id> <verified message>"  ← workcheck PASS`
   The human copies and runs these commands. Staging (`git add`) IS executed by the model in human mode so the staged state is visible with `git status` before committing.

Rules:
- Every message starts with `#<id>` and a space — this auto-links the commit to the Azure DevOps work item.
- A `workcheck` FAIL on a message means fix the message (or the wrong plan/branch was picked) — never commit past it.
- Never add Claude/AI attribution, "Generated with…", or `Co-Authored-By` lines. The user is the sole author.
- Write each message as the user would.
- In `model` mode: run `git commit` directly — no confirmation prompt needed.
- In `human` mode: stage files, print the ready commands, do not commit — the human is the sole committer.

Resume: stateless — id derivation re-runs from plan/branch every time.
Done when (`model` mode): all changes committed atomically, every message verified, log shown. Done when (`human` mode): files staged, ready commands printed with `workcheck`-verified messages. Next: `/prepare_pr` once validation has passed; otherwise back to the loop.
