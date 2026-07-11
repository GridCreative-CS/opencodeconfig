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
5. Each message: `#<id> <clear imperative summary that explains why>`. Check it with the `workcheck` tool (`check: "commit-msg"`, `message: <msg>`) before committing.
6. Show the result: `git log --oneline -5`.

Rules:
- Every message starts with `#<id>` and a space — this auto-links the commit to the Azure DevOps work item.
- Never add Claude/AI attribution, "Generated with…", or `Co-Authored-By` lines. The user is the sole author.
- Write each message as the user would.
- Don't ask for confirmation — the user ran `/commit` to commit.
