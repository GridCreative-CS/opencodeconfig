---
description: Review a checked-out Azure DevOps PR branch against its target — read-only; comments cite coding-standard rule ids.
---

# Review PR

`$ARGUMENTS` is the PR's source branch, optionally followed by the target branch (default: the branch plan's `target_branch`; neither available → ask). Single-repo Azure DevOps model — branches live on `origin`; there are no forks.

Steps:
1. `git fetch origin`, then check the branch out in a worktree so current work stays untouched: `git worktree add ~/wt/<repo>/<branch-slug> origin/<branch>` (reuse the worktree if it already exists).
2. Read the branch's plan (`plans/*.md` whose `branch:` matches) for intent and scope. Diff against the merge base: `git diff <target>...<branch>`.
3. Review — delegate bulk exploration to `@investigator`:
   - **Scope:** does the diff stay inside the plan's phases? Content beyond them or inside "What we're NOT doing" → flag; new functional scope belongs in a new PBI.
   - **C# Coding Standard:** cite rule ids (e.g. `NC.D.4`) per finding. A comment without a rule id or a reasoned argument does not land.
   - **Secure coding:** when the plan's `security` gate is yes — or the diff plainly touches input handling, authn/authz, crypto, logging, or DB access — check the digest's BR-SEC checklist.
   - **Tests:** the regression/unit/application tests the plan promised are present and assert behaviour, not implementation detail.
   - **Validation honesty:** the plan's Validation section exists and its claims match the diff (evidence, not "should work").
4. Report as paste-ready ADO comments:

```markdown
## Review: <branch> → <target>
### Verdict: approve | approve with comments | needs work
### Comments
- `file:line` — [<rule id | scope | security | tests>] <comment>
### Reviewer to-do
- [ ] Run a small test: <how, from the PR description>
```

Read-only — never edit files in the worktree. The human reviewer decides what to post and votes in ADO.
