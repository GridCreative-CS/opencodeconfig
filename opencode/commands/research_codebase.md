---
description: Research how the codebase works today and write findings to research/.
---

# Research Codebase

`$ARGUMENTS` is the research question, optionally prefixed with a Feature/work-item id. Document what exists today — do NOT suggest changes, critique, or propose improvements; asked to → decline and point to `/plan_feature` or `/create_plan`. Never invent work-item content; if an id is given without a description you need, ask.

Today — !`date +%F`
Branch — !`git branch --show-current`

Steps:
1. If the question names files, read them fully (no limit/offset) first.
2. Delegate investigation to `@investigator` using the brief shape from AGENTS.md (Question / Scope / Return / Limits); use `@architect` to map one concept across services/languages, or `@boundaries` for service-boundary questions. Run independent angles in parallel.
3. Spot-check each report before using it: read 2 of its cited `file:line` claims. A mismatch discredits that report — re-brief or correct it; never build on an unchecked citation.
4. Synthesize a factual map: what exists, where (`file:line`), and how the parts connect. Aim for ≤150 lines.
5. Write to `research/<today>-<kebab-desc>.md` — or, when a Feature id was supplied, `research/<today>-feature-<id>-<kebab-desc>.md` — using a bash quoted heredoc (not a large Write). Every Finding carries ≥1 `file:line`; leave no unfilled `<placeholders>`. Write the content shown between the fences:

```markdown
---
date: <today>
topic: <question>
branch: <branch>
work_item: <id, if supplied>
---

# Research: <question>

## Summary
<direct answer, describing what exists>

## Findings
### <Area>
- <detail with `file.ext:line`>
- <how it connects to other parts>

## Key references
- `path:line` — <what's there>

## Open questions
<anything unresolved>
```

6. Commit: on a `feature/pbi/bugfix` branch, commit the doc — message `#<id> Add research: <topic>` (`workcheck` `check: "commit-msg"`). On `main`/`maintenance`, leave it uncommitted and print: "commit this doc once the work branch exists."

Reuse rule (for any later session): before relying on this doc, spot-check 2 of its citations; refresh it when the `date:` is >30 days old, a spot-check fails, or the branch has materially moved.

Done when: the doc is written with spot-checked citations, committed (or the commit instruction printed), and the path plus a short summary are reported. Next: `/plan_feature` (Feature research) or `/create_plan` (PBI research).
