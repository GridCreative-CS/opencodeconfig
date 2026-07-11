---
description: Review a checked-out Azure DevOps PR branch against its target — read-only; findings carry severity, remediation, and digest rule ids (never invented wiki ids).
---

# Review PR

`$ARGUMENTS` is the PR's source branch, optionally followed by the target branch (default: the branch plan's `target_branch`; neither available → ask). Single-repo Azure DevOps model — branches live on `origin`; there are no forks. Run this in a fresh session, never the session that implemented the work — independence is the point. Read-only: asked to fix the code → decline.

Steps:
1. `git fetch origin`, then check the branch out in a worktree so current work stays untouched: `git worktree add ~/wt/<repo>/<branch-slug> origin/<branch>` (reuse the worktree if it already exists).
2. Read the branch's plan (`plans/*.md` whose `branch:` matches) for intent and scope. Diff against the merge base: `git diff <target>...<branch>`.
3. Read the digest's BR-CS and BR-CODE sections for the citation vocabulary:
   `bash -c 'sed -n "/^## BR-CS/,/^## BR-/p" "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
   `bash -c 'sed -n "/^## BR-CODE/,/^## BR-/p" "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
4. Review — delegate bulk exploration to `@investigator` (AGENTS.md brief shape):
   - **Scope:** does the diff stay inside the plan's phases? Content beyond them, inside "What we're NOT doing", or incidental rewrites in touched files (reformatting, renames) → findings; new functional scope belongs in a new PBI.
   - **Coding standard:** cite digest ids only (BR-CS, BR-CODE). A suspected issue with no digest id lands as a *reasoned argument* for the human to attach the wiki rule id — **never fabricate wiki-style ids** (e.g. `NC.*`); the digest is a curated subset, so broader coding-standard review may still require human judgement, and the report says so.
   - **Gates:** re-derive all six gate answers from the diff, one line each; disagree with the plan → a finding (a wrongly-`no` contracts gate is the classic silent failure).
   - **Secure coding:** when the plan's `security` gate is yes — or the diff plainly touches input handling, authn/authz, crypto, logging, or DB access — check the digest's BR-SEC checklist.
   - **Tests:** the tests the plan promised are present, assert behaviour (not implementation detail), and would fail if the change were reverted (BR-CODE-9/10).
   - **Validation honesty:** the plan's last Validation section exists and its claims match the diff and quote real output (evidence, not "should work").
5. Report as paste-ready ADO comments — every finding carries a severity and a concrete remediation:

```markdown
## Review: <branch> → <target>
### Verdict: approve | approve with comments | needs work
### Findings
- `file:line` — [blocking|important|minor] [BR-… | reasoned] <problem> → fix: <concrete remediation>
### Gate re-derivation
- <gate>: <matches the plan? one line>   (all six gates)
### Reviewer to-do
- [ ] Run a small test: <how, from the PR description>
```

   Severity → verdict: any `blocking` (defect, contract break, security, missing promised test, failed mandatory gate) → `needs work`; `important` only (maintainability risk, incomplete error handling, significant duplication, weak coverage) → `approve with comments`; only `minor` nits → `approve`.
6. Remove the worktree unless asked to keep it: `git worktree remove ~/wt/<repo>/<branch-slug>`.

Resume: stateless — branch + plan + diff.
Done when: the report is emitted (every finding with severity + remediation, every standard citation a real digest id) and the worktree is cleaned up. The human reviewer decides what to post and votes in ADO; on `needs work` the author loops back via `/implement_plan` + `/validate_plan`.
