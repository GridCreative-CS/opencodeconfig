// Tests for opencode/tools/list.ts — the 200-entry context-frugality cap (audit §8.7).
// Run from the repo root:  node --test tests/workcheck/
import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import list from "../../opencode/tools/list.ts"

test("list: caps output at 200 entries with a narrow-hint tail", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "list-cap-"))
  for (let i = 0; i < 210; i++) writeFileSync(path.join(dir, `f${String(i).padStart(3, "0")}.txt`), "")
  const out = await list.execute({ path: "." }, { directory: dir })
  const lines = out.split("\n")
  assert.match(lines[0], /210 entries/)
  assert.equal(lines.length, 1 + 200 + 1) // header + capped entries + tail
  assert.match(lines.at(-1), /\+10 more \(narrow with the glob tool\)/)
})

test("list: small directories are unaffected", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "list-small-"))
  writeFileSync(path.join(dir, "a.txt"), "")
  const out = await list.execute({ path: "." }, { directory: dir })
  assert.match(out, /1 entries/)
  assert.ok(!out.includes("more (narrow"))
})
