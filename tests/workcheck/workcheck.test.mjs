// Regression tests for opencode/tools/workcheck.ts — the tool that guards every gate
// in the workflow. Plain JavaScript on Node's built-in runner; the TypeScript module
// under test is loaded via Node's default type stripping (Node 22.18+ / 24 LTS).
//
// Run from the repo root:  node --test tests/workcheck/
import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { execSync } from "node:child_process"
import workcheck from "../../opencode/tools/workcheck.ts"

const FIXTURES = path.join(import.meta.dirname, "fixtures")

const read = (name) => readFileSync(path.join(FIXTURES, name), "utf8")

/** Fresh temp git repo on `branch`, with `plans/<file>` containing `text`. */
function repo(branch, file, text) {
  const dir = mkdtempSync(path.join(tmpdir(), "workcheck-"))
  execSync(`git init -q -b "${branch}"`, { cwd: dir })
  if (file) {
    mkdirSync(path.join(dir, "plans"), { recursive: true })
    writeFileSync(path.join(dir, "plans", file), text)
  }
  return dir
}

const run = (args, dir) => workcheck.execute(args, { directory: dir })
const verdict = (out) => out.trim().split("\n").at(-1)

const PBI = "pbi-10233-usb-import-flow.md"
const BUG = "bug-11421-overlay-chart-load.md"
const pbiBranch = "pbi/10233-usb-import-flow"
const bugBranch = "bugfix/11421-overlay-chart-load"

// ---------- branch ----------

test("branch: well-formed pbi branch passes", async () => {
  const dir = repo(pbiBranch)
  const out = await run({ check: "branch" }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("branch: malformed branch fails", async () => {
  const dir = repo("fix-stuff")
  const out = await run({ check: "branch" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /BR-GIT-2/)
})

// ---------- commit-msg ----------

test("commit-msg: id matching branch and plan passes", async () => {
  const dir = repo(pbiBranch, PBI, read(PBI))
  const out = await run({ check: "commit-msg", message: "#10233 Add media scanner", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
  assert.match(out, /matches the branch id/)
  assert.match(out, /matches the plan's work_item/)
})

test("commit-msg: id drifting from the branch id fails (audit §3.6)", async () => {
  const dir = repo(pbiBranch)
  const out = await run({ check: "commit-msg", message: "#99999 Fix thing" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /!= branch id #10233/)
})

test("commit-msg: shape-only with a NOTE on main", async () => {
  const dir = repo("main")
  const out = await run({ check: "commit-msg", message: "#10233 Add research: import flow" }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
  assert.match(out, /NOTE: .*carries no work-item id/)
})

test("commit-msg: missing prefix fails", async () => {
  const dir = repo(pbiBranch)
  const out = await run({ check: "commit-msg", message: "Add media scanner" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
})

// ---------- plan-gate ----------

test("plan-gate: valid approved pbi plan passes every check", async () => {
  const dir = repo(pbiBranch, PBI, read(PBI))
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("plan-gate: draft plan fails only on status (the /create_plan self-check)", async () => {
  const text = read(PBI).replace("status: approved", "status: draft")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  const fails = out.split("\n").filter((l) => l.startsWith("FAIL"))
  assert.equal(fails.length, 1, out)
  assert.match(fails[0], /status is 'draft'/)
})

test("plan-gate: valid approved bug plan passes (audit §3.9 — structural compatibility)", async () => {
  const dir = repo(bugBranch, BUG, read(BUG))
  const out = await run({ check: "plan-gate", plan: `plans/${BUG}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("plan-gate: gates yes without its checklist section fails (audit §8.5)", async () => {
  const text = read(PBI).replace("## Gate checklist — docs", "## Gate checklist — something-else")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /no '## Gate checklist — docs' section/)
})

test("plan-gate: gate answer contradicting the frontmatter fails", async () => {
  const text = read(PBI).replace("- docs: yes — user-visible", "- docs: no — user-visible")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /contradicts frontmatter/)
})

test("plan-gate: missing parent_feature on a pbi plan fails (audit §3.3)", async () => {
  const text = read(PBI).replace(/^parent_feature: 10230\r?\n/m, "")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /parent_feature/)
})

test("plan-gate: phase without an Automated line fails", async () => {
  const text = read(PBI).replace('- Automated: dotnet test --filter "Category=Unit"\n- Evidence: (pending)\n- Manual: —\n\n## Phase 2', "- Manual: —\n\n## Phase 2")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /no 'Automated:' line/)
})

test("plan-gate: acceptance-coverage bullet without a Phase fails", async () => {
  const text = read(PBI).replace(
    "- Import shows progress and errors → Phase 2 → ImportFlowTests.ReportsProgressAndErrors",
    "- Import shows progress and errors → covered somewhere",
  )
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /names no Phase/)
})

test("plan-gate: unfilled <placeholder> in the body fails (audit §8.5)", async () => {
  const text = read(PBI).replace("mitigated with a fake media provider.", "owner: <owner> to be decided.")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /unfilled placeholder '<owner>'/)
})

test("plan-gate: open decisions not empty fails", async () => {
  const text = read(PBI).replace("## Open decisions\n", "## Open decisions\n- progress granularity: per-cell or per-file?\n")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "plan-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /Open decisions is not empty/)
})

// ---------- pr-gate ----------

const donePlan = (validation) => read(PBI).replace("status: approved", "status: done") + "\n" + validation

test("pr-gate: PASS verdict passes", async () => {
  const dir = repo(pbiBranch, PBI, donePlan(read("validation-pass.md")))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("pr-gate: unfilled template stub does not pass (audit §8.2)", async () => {
  const dir = repo(pbiBranch, PBI, donePlan(read("validation-stub.md")))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /no anchored verdict line/)
})

test("pr-gate: PASS then later FAIL blocks — the tool reads the LAST section (audit §8.2)", async () => {
  const text = donePlan(read("validation-pass.md")) + "\n" + read("validation-fail.md").replace("2026-07-10", "2026-07-12")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
})

test("pr-gate: FAIL then later PASS passes — re-validation supersedes", async () => {
  const text = donePlan(read("validation-fail.md").replace("2026-07-10", "2026-07-08")) + "\n" + read("validation-pass.md")
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("pr-gate: PASS WITH FOLLOW-UP with real work-item ids passes", async () => {
  const dir = repo(pbiBranch, PBI, donePlan(read("validation-pwfu-good.md")))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("pr-gate: PASS WITH FOLLOW-UP with '(to create)' fails — real ids required (design answer 4)", async () => {
  const dir = repo(pbiBranch, PBI, donePlan(read("validation-pwfu-to-create.md")))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /\(to create\)/)
})

test("pr-gate: FAIL verdict + dated accepted-gap entry passes as accepted gap (design answer 3)", async () => {
  const text = donePlan(read("validation-fail.md")).replace("## Accepted gaps\n", read("accepted-gap.md"))
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: PASS (accepted gap)")
})

test("pr-gate: FAIL verdict without an accepted gap blocks", async () => {
  const dir = repo(pbiBranch, PBI, donePlan(read("validation-fail.md")))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /--accept-gap/)
})

test("pr-gate: accepted gap dated BEFORE the last validation does not count", async () => {
  const gap = read("accepted-gap.md").replace("date: 2026-07-11", "date: 2026-07-01")
  const text = donePlan(read("validation-fail.md")).replace("## Accepted gaps\n", gap)
  const dir = repo(pbiBranch, PBI, text)
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
})

test("pr-gate: placeholder inside the last Validation section fails", async () => {
  const dir = repo(pbiBranch, PBI, donePlan(read("validation-placeholder.md")))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /unfilled placeholder '<evidence>'/)
})

test("pr-gate: no Validation section at all fails", async () => {
  const dir = repo(pbiBranch, PBI, read(PBI))
  const out = await run({ check: "pr-gate", plan: `plans/${PBI}` }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /run \/validate_plan first/)
})

// ---------- feature-gate ----------

function featureRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "workcheck-feat-"))
  execSync(`git init -q -b "feature/20000-s100-import"`, { cwd: dir })
  mkdirSync(path.join(dir, "plans"), { recursive: true })
  mkdirSync(path.join(dir, "documentation", "release-notes", "3.1.0"), { recursive: true })
  const child = (id, slug, status, feature, validation) =>
    `---\nwork_item: ${id}\nparent_feature: ${feature}\nbranch: pbi/${id}-${slug}\ntarget_branch: feature/20000-s100-import\nstatus: ${status}\n---\n\n# P ${id}\n\n## Release note\nNote.\n\n${validation}`
  writeFileSync(path.join(dir, "plans", "pbi-20001-alpha.md"), child(20001, "alpha", "done", 20000, read("validation-pass.md")))
  writeFileSync(path.join(dir, "documentation", "release-notes", "3.1.0", "pbi-20001.md"), "Release note.\n")
  return dir
}

test("feature-gate: all children done+validated with release notes passes", async () => {
  const dir = featureRepo()
  const out = await run({ check: "feature-gate", feature: "20000", children: "20001", version: "3.1.0" }, dir)
  assert.equal(verdict(out), "VERDICT: PASS")
})

test("feature-gate: expected child with no plan is a loud FAIL (audit §3.8)", async () => {
  const dir = featureRepo()
  const out = await run({ check: "feature-gate", feature: "20000", children: "20001, 20002", version: "3.1.0" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /child PBI 20002: no plans\/pbi-20002/)
})

test("feature-gate: plan claiming the feature but missing from the child list is a loud FAIL", async () => {
  const dir = featureRepo()
  writeFileSync(
    path.join(dir, "plans", "pbi-20003-gamma.md"),
    `---\nwork_item: 20003\nparent_feature: 20000\nbranch: pbi/20003-gamma\ntarget_branch: feature/20000-s100-import\nstatus: done\n---\n\n# P 20003\n`,
  )
  const out = await run({ check: "feature-gate", feature: "20000", children: "20001", version: "3.1.0" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /20003 is not in the expected child list/)
})

test("feature-gate: undone child and missing release note both fail", async () => {
  const dir = featureRepo()
  writeFileSync(
    path.join(dir, "plans", "pbi-20002-beta.md"),
    `---\nwork_item: 20002\nparent_feature: 20000\nbranch: pbi/20002-beta\ntarget_branch: feature/20000-s100-import\nstatus: in-progress\n---\n\n# P 20002\n`,
  )
  const out = await run({ check: "feature-gate", feature: "20000", children: "20001 20002", version: "3.1.0" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /child PBI 20002: status is 'in-progress'/)
  assert.match(out, /child PBI 20002: last Validation verdict is '<none>'/)
  assert.match(out, /child PBI 20002: missing documentation\/release-notes/)
})

// ---------- repo-name ----------

test("repo-name: standard names pass, wrong shapes fail (BR-REPO-1)", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "workcheck-name-"))
  for (const good of ["apps.safety-and-security.eib", "P1006243.apps.training.simulation"]) {
    const out = await run({ check: "repo-name", name: good }, dir)
    assert.equal(verdict(out), "VERDICT: PASS", good)
  }
  for (const bad of ["Foo.Bar", "singlesegment", "apps..double-dot", "apps.Training.sim", "a".repeat(70) + ".b"]) {
    const out = await run({ check: "repo-name", name: bad }, dir)
    assert.equal(verdict(out), "VERDICT: FAIL", bad)
  }
})

// ---------- misc ----------

test("unknown check fails with usage", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "workcheck-misc-"))
  const out = await run({ check: "nonsense" }, dir)
  assert.equal(verdict(out), "VERDICT: FAIL")
  assert.match(out, /feature-gate \| repo-name/)
})
