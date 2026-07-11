---
description: Stage and commit this session's changes as focused commits prefixed with the work-item id.
---

# Commit

Session state:
- Status — !`git status`
- Diffstat — !`git diff --stat`
- Branch — !`git branch --show-current`

`$ARGUMENTS` may give a message hint or scope; otherwise infer intent from the diff.

Steps:
1. Derive the work-item id: from the plan on this branch (`work_item:` frontmatter), else from the branch name (`pbi/00000-`, `bugfix/00000-`, `feature/00000-`). Neither yields an id → stop and ask for one; never invent an id and never commit without one.
2. Read the diff (`git diff`, plus `git diff --staged` for anything already staged) to understand what changed and why.
3. Group related files into one or more logical, atomic commits. Plan and research files are committed like any other change.
4. Stage each group with `git add <specific files>` — never `git add -A` or `git add .`.
5. Each message: `#<id> <clear imperative summary that explains why>`. Check it with the `workcheck` tool (`check: "commit-msg"`, `message: <msg>`, and `plan: <path>` when a plan exists) before committing — it verifies the shape AND that the id matches the branch id and the plan's `work_item`; a stale id from earlier in the session would silently mis-link the commit in ADO. On `main`/`maintenance` the branch carries no id — the tool notes this and checks shape (and plan id, when given) only.
6. Commit; show the result: `git log --oneline -5`.

Rules:
- Every message starts with `#<id>` and a space — this auto-links the commit to the Azure DevOps work item.
- A `workcheck` FAIL on a message means fix the message (or the wrong plan/branch was picked) — never commit past it.
- Never add Claude/AI attribution, "Generated with…", or `Co-Authored-By` lines. The user is the sole author.
- Write each message as the user would.
- Don't ask for confirmation — the user ran `/commit` to commit.

Resume: stateless — id derivation re-runs from plan/branch every time.
Done when: all intended changes are committed atomically, every message verified, and the log shown. Next: `/prepare_pr` once validation has passed; otherwise back to the loop.
