---
description: Mini-plan for a Tier B bug fix on a bugfix/ branch — same approval gate as /create_plan, lighter template.
---

# Plan Bugfix

`$ARGUMENTS` is the Bug id, the target branch the developer chose (the **oldest affected** branch that receives the fix — fixes flow forward via merge-through, never backward), and the accepted `/debug` report (pasted or a path). Missing id, target branch, or report → stop and ask. Tier A bugs skip this command entirely: fix directly with a regression test.

Today — !`date +%F`

Steps:
1. Create the branch if needed: `git checkout -b bugfix/<id>-<short-kebab-slug> <target>`; confirm with the `workcheck` tool (`check: "branch"`).
2. Decide the smallest correct fix from the report's root cause. If the fix touches shared code, weigh at least one alternative and record why the chosen one wins.
3. Answer the six gate questions (identical to `/create_plan`; `multi-version` is *yes* when the debug report lists more than one branch containing the defect). For each *yes*, copy that checklist from the binding-rules digest into the plan:
   `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
4. Write `plans/bug-<id>-<slug>.md` via bash quoted heredoc:

```markdown
---
work_item: <id>
branch: bugfix/<id>-<slug>
target_branch: <target>
status: draft
gates:
  security: no
  third-party: no
  contracts: no
  docs: no
  multi-version: no
  new-repo: no
---

# Bug <id>: <symptom> — Fix Plan

## Fix approach
<smallest correct fix; alternative weighed if shared code is touched>

## Regression test
- name/location: <test project + test name>
- asserts: <the expected behaviour from the Bug work item>
- written to FAIL before the fix (red), pass after (green)
- if impractical: <why> + <the manual re-test that replaces it>

## What we're NOT doing
<adjacent cleanups deferred — a bug fix does not smuggle refactoring>

## Open decisions

## Release note
<one paragraph, British English>

## Gate overrides
```

5. Commit the plan: `#<id> Add fix plan for <symptom>`.

The same gate applies: `/implement_plan` refuses until `status: approved` and Open decisions is empty. Implementation order: regression test first, committed red (`#<id> Add failing regression test for <symptom>`), then the fix (green) — separate commits by default because red-then-green *proves* the test detects the defect; collapse only if a red commit would break unrelated CI usage. Then `/validate_plan`, `/commit`, `/prepare_pr`.
