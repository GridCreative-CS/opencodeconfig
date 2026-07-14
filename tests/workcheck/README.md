# workcheck / list tool tests

Regression tests for `opencode/tools/workcheck.ts` (the tool guarding every workflow
gate) and `opencode/tools/list.ts` (the entry cap). Fixture plans in `fixtures/` are
the canonical examples of the plan/validation shapes the commands write — if a command
template changes shape, change the fixture in the same commit.

Run from the repo root (Node 22.18+ / 24 LTS — uses Node's built-in runner and default
TypeScript type stripping; no dependencies):

```sh
node --test tests/workcheck/*.test.mjs
```

(Pass the glob explicitly — on Windows a bare directory argument is not expanded.)

This directory lives outside `opencode/` on purpose: OpenCode must never load it as a
tool. The tests create temporary git repos, so `git` must be on PATH.
