import { readFileSync, readdirSync, existsSync } from "node:fs"
import { execSync } from "node:child_process"
import path from "node:path"

/**
 * `workcheck` — deterministic work-item discipline checks, dependency-free.
 *
 * The team's binding rules (branch names, `#00000` commit prefixes, the plan-approval
 * gate, the validation/PR gate, the feature completeness gate, repo naming) are enforced
 * here as code because the local model follows a failing check more reliably than prose.
 * Same conventions as list.ts: default export with description/args/execute, Node
 * built-ins only, filename = tool id, relative paths resolve against ctx.directory.
 *
 * Master copies of these rules: standards/binding-rules.md (BR-GIT-2, BR-GIT-5, BR-WI-5,
 * BR-DOC-3, BR-REPO-1). Update this file and the digest together.
 * Regression tests: tests/workcheck/ at the config-repo root (run: node --test tests/workcheck/).
 */

const BRANCH_RE = /^(feature|pbi|bugfix)\/(\d+)-[a-z0-9][a-z0-9-]*$/
const BASE_RE = /^(main|maintenance\/\d+\.\d+)$/
const MSG_RE = /^#(\d+) \S/
const REPO_RE = /^(P\d+\.)?[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)+$/
// Anchored: the unfilled template line "Verdict: <one of: …>" must NOT match.
const VERDICT_RE = /^###\s*Verdict:\s*(PASS WITH FOLLOW-UP|PASS|FAIL)\s*$/im
const GATE_KEYS = ["security", "third-party", "contracts", "docs", "multi-version", "new-repo"]

function git(cwd: string, cmd: string): string {
  try {
    return execSync(`git ${cmd}`, { cwd, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim()
  } catch {
    return ""
  }
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/** Body of the FIRST `## <heading>` section, up to the next `## ` heading (or EOF). */
function section(text: string, heading: string): string | null {
  const re = new RegExp(`^##\\s+${heading}\\s*$`, "mi")
  const m = re.exec(text)
  if (!m) return null
  const rest = text.slice(m.index + m[0].length)
  const next = rest.search(/^##\s/m)
  return (next === -1 ? rest : rest.slice(0, next)).trim()
}

/** The LAST `## Validation …` section: heading line, body, and the date in the heading. */
function lastValidation(text: string): { heading: string; body: string; date: string | null } | null {
  const matches = [...text.matchAll(/^##\s+Validation\b[^\n]*$/gim)]
  if (matches.length === 0) return null
  const m = matches[matches.length - 1]
  const rest = text.slice((m.index ?? 0) + m[0].length)
  const next = rest.search(/^##\s/m)
  const body = (next === -1 ? rest : rest.slice(0, next)).trim()
  const dm = /(\d{4}-\d{2}-\d{2})/.exec(m[0])
  return { heading: m[0], body, date: dm ? dm[1] : null }
}

/** Body of a `### <name>` subsection inside a section body, up to the next ### (or end). */
function subsection(body: string, name: string): string | null {
  const re = new RegExp(`^###\\s*${escapeRe(name)}\\b[^\\n]*$`, "mi")
  const m = re.exec(body)
  if (!m) return null
  const rest = body.slice(m.index + m[0].length)
  const next = rest.search(/^###\s/m)
  return (next === -1 ? rest : rest.slice(0, next)).trim()
}

/** Flat frontmatter parser; one level of nesting becomes `parent.child`. */
function frontmatter(text: string): Record<string, string> | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!m) return null
  const out: Record<string, string> = {}
  let parent = ""
  for (const raw of m[1].split(/\r?\n/)) {
    if (!raw.trim()) continue
    const indented = /^\s/.test(raw)
    const idx = raw.indexOf(":")
    if (idx === -1) continue
    const key = raw.slice(0, idx).trim()
    const val = raw.slice(idx + 1).trim()
    if (!indented) {
      parent = val === "" ? key : ""
      if (val !== "") out[key] = val
    } else if (parent) {
      out[`${parent}.${key}`] = val
    }
  }
  return out
}

/**
 * Unfilled-template scan: `<lower-case phrase>` placeholders and bare TODO/TBD/FIXME/
 * REPLACE_ME markers, outside fenced code blocks and inline code spans. A rare false
 * FAIL on literal `<…>` prose is accepted — a false FAIL is visible and cheap, a false
 * PASS is not.
 */
function scanPlaceholders(text: string, label: string): string[] {
  const issues: string[] = []
  let inFence = false
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const noCode = line.replace(/`[^`]*`/g, "")
    const ph = /<[a-z][^<>\n]{0,60}>/.exec(noCode)
    if (ph) {
      issues.push(`${label} line ${i + 1}: unfilled placeholder '${ph[0]}' — "${line.trim().slice(0, 80)}"`)
      continue
    }
    const bare = /\b(TODO|TBD|FIXME|REPLACE_ME)\b/.exec(noCode)
    if (bare) issues.push(`${label} line ${i + 1}: unresolved marker '${bare[1]}' — "${line.trim().slice(0, 80)}"`)
  }
  return issues
}

export default {
  description:
    "Deterministic work-item checks; trust its verdict over manual parsing. " +
    "check='branch': current branch matches (feature|pbi|bugfix)/<id>-<slug> (and the plan's `branch:` if a plan is given). " +
    "check='commit-msg': message matches '#<id> ...' AND the id equals the branch id and the plan's work_item (pass message; plan optional). " +
    "check='plan-gate': plan is implementable — frontmatter parses, status approved/in-progress, Open decisions empty, branch/ids consistent, phases carry Success criteria with an Automated line, Gate answers match the frontmatter, each yes-gate has its checklist section, pbi plans carry parent_feature and an Acceptance coverage map, no unfilled placeholders (pass plan). " +
    "check='pr-gate': the LAST Validation section's verdict is exactly PASS, or PASS WITH FOLLOW-UP with complete follow-ups (real work-item ids), or FAIL with a dated accepted-gap entry; Release note non-empty (pass plan). " +
    "check='feature-gate': every expected child PBI has a done+validated plan with parent_feature set and a release-note file (pass feature, children, version). " +
    "check='repo-name': repo name matches domain.subdomain.content-descriptor per BR-REPO-1 (pass name, or run in the repo). " +
    "Returns PASS/FAIL lines and a final VERDICT.",
  args: {
    check: {
      type: "string",
      description: "One of: branch | commit-msg | plan-gate | pr-gate | feature-gate | repo-name",
    },
    plan: {
      type: "string",
      description: "Plan file path (plan-gate, pr-gate; optional for branch and commit-msg)",
    },
    message: {
      type: "string",
      description: "Commit message to validate (commit-msg)",
    },
    feature: {
      type: "string",
      description: "Feature work-item id (feature-gate)",
    },
    children: {
      type: "string",
      description: "Expected child PBI ids, space/comma-separated, from ADO (feature-gate)",
    },
    version: {
      type: "string",
      description: "Release line for documentation/release-notes/<version>/ (feature-gate)",
    },
    name: {
      type: "string",
      description: "Repository name to validate (repo-name; default: the repo directory name)",
    },
  },
  async execute(
    args: {
      check?: string
      plan?: string
      message?: string
      feature?: string
      children?: string
      version?: string
      name?: string
    },
    ctx: { directory: string },
  ) {
    const out: string[] = []
    const pass = (s: string) => out.push(`PASS: ${s}`)
    const fail = (s: string) => out.push(`FAIL: ${s}`)
    const note = (s: string) => out.push(`NOTE: ${s}`)
    const check = (args.check ?? "").trim()
    let acceptedGap = false

    let plan: { file: string; text: string; fm: Record<string, string> | null } | null = null
    if (args.plan) {
      const file = path.resolve(ctx.directory, args.plan)
      try {
        const text = readFileSync(file, "utf8")
        plan = { file, text, fm: frontmatter(text) }
      } catch (e: any) {
        fail(`cannot read plan ${file}: ${e?.message ?? e}`)
      }
    }

    const branch = git(ctx.directory, "branch --show-current")

    if (check === "branch") {
      if (!branch) fail("could not determine the current branch (not a git repo?)")
      else if (BRANCH_RE.test(branch) || BASE_RE.test(branch))
        pass(`branch '${branch}' matches the naming standard (BR-GIT-2)`)
      else
        fail(
          `branch '${branch}' does not match (feature|pbi|bugfix)/<id>-<slug>, main, or maintenance/x.y (BR-GIT-2)`,
        )
      if (plan?.fm) {
        if (plan.fm["branch"] === branch) pass("current branch equals the plan's `branch:`")
        else fail(`current branch '${branch}' != plan branch '${plan.fm["branch"] ?? "<missing>"}'`)
      }
    } else if (check === "commit-msg") {
      const msg = args.message ?? ""
      const m = MSG_RE.exec(msg)
      if (!msg) fail("no message given — pass the proposed commit message")
      else if (!m) fail(`message must start with '#<work-item id> ' (BR-GIT-5); got: '${msg.slice(0, 60)}'`)
      else {
        pass("message starts with '#<id> ' (BR-GIT-5)")
        const msgId = m[1]
        const bm = BRANCH_RE.exec(branch)
        if (bm) {
          if (bm[2] === msgId) pass(`message id #${msgId} matches the branch id`)
          else fail(`message id #${msgId} != branch id #${bm[2]} ('${branch}') — stale id? ADO would mis-link`)
        } else if (branch) {
          note(`branch '${branch}' carries no work-item id — shape check only`)
        }
        if (plan?.fm) {
          const wi = plan.fm["work_item"] ?? "<missing>"
          if (wi === msgId) pass(`message id #${msgId} matches the plan's work_item`)
          else fail(`message id #${msgId} != plan work_item '${wi}'`)
        }
      }
    } else if (check === "plan-gate") {
      if (!plan) {
        fail("plan-gate needs a plan path")
      } else {
        const fm = plan.fm
        if (!fm) fail("plan has no parseable frontmatter (--- block)")
        else {
          const base = path.basename(plan.file)
          const isPbi = base.startsWith("pbi-")
          const status = fm["status"] ?? "<missing>"
          if (status === "approved" || status === "in-progress") pass(`status: ${status}`)
          else fail(`status is '${status}' — the human must set 'approved' after review`)
          const od = section(plan.text, "Open decisions")
          if (od === null) fail("no '## Open decisions' section found")
          else if (od === "" || /^(none\.?|<none>|-)$/i.test(od)) pass("Open decisions is empty")
          else fail(`Open decisions is not empty:\n${od}`)
          const wi = fm["work_item"] ?? ""
          if (!/^\d+$/.test(wi)) fail(`work_item '${wi}' is not a numeric id`)
          else {
            const bm = BRANCH_RE.exec(fm["branch"] ?? "")
            if (bm && bm[2] === wi) pass("work_item matches the id in `branch:`")
            else fail(`work_item ${wi} not found in branch '${fm["branch"] ?? "<missing>"}'`)
            if (base.includes(wi)) pass("work_item appears in the plan filename")
            else fail(`work_item ${wi} not in filename '${base}'`)
          }
          if (branch && fm["branch"] === branch) pass("current branch equals the plan's `branch:`")
          else fail(`current branch '${branch}' != plan branch '${fm["branch"] ?? "<missing>"}'`)
          const target = fm["target_branch"] ?? ""
          if (BRANCH_RE.test(target) || BASE_RE.test(target)) pass(`target_branch '${target}' is well-formed`)
          else fail(`target_branch '${target}' is not a feature/main/maintenance branch`)

          if (isPbi) {
            const pf = fm["parent_feature"] ?? ""
            if (/^\d+$/.test(pf)) pass(`parent_feature: ${pf}`)
            else fail(`parent_feature '${pf}' missing or not numeric — /prepare_pr feature depends on it`)
          }

          const phases = [...plan.text.matchAll(/^##\s+Phase\s+\d+[^\n]*$/gim)]
          if (phases.length === 0) fail("no '## Phase N' sections — every plan carries checkbox phases")
          else {
            for (const ph of phases) {
              const rest = plan.text.slice((ph.index ?? 0) + ph[0].length)
              const next = rest.search(/^##\s/m)
              const body = next === -1 ? rest : rest.slice(0, next)
              const title = ph[0].trim()
              if (!/^###\s+Success criteria/im.test(body))
                fail(`'${title}' has no '### Success criteria' subsection`)
              else if (!/^\s*-\s*Automated:\s*\S/im.test(body))
                fail(`'${title}' has no 'Automated:' line under Success criteria`)
              else pass(`'${title}' has Success criteria with an Automated line`)
            }
          }

          const ga = section(plan.text, "Gate answers")
          if (ga === null) fail("no '## Gate answers' section (six answers, one line of evidence each)")
          else {
            for (const g of GATE_KEYS) {
              const gm = new RegExp(`^-\\s*${escapeRe(g)}:\\s*(yes|no)\\b`, "mi").exec(ga)
              const fmVal = fm[`gates.${g}`] ?? "<missing>"
              if (!gm) fail(`Gate answers has no line for '${g}'`)
              else if (gm[1].toLowerCase() === fmVal.toLowerCase())
                pass(`gate answer '${g}: ${gm[1]}' matches the frontmatter`)
              else fail(`gate answer '${g}: ${gm[1]}' contradicts frontmatter 'gates.${g}: ${fmVal}'`)
            }
          }
          for (const g of GATE_KEYS) {
            if ((fm[`gates.${g}`] ?? "").toLowerCase() === "yes") {
              const re = new RegExp(`^##\\s+Gate checklist\\s*[—-]{1,2}\\s*${escapeRe(g)}\\s*$`, "mi")
              if (re.test(plan.text)) pass(`gate '${g}' is yes and its '## Gate checklist — ${g}' section exists`)
              else fail(`gates.${g} is yes but no '## Gate checklist — ${g}' section found`)
            }
          }

          if (isPbi) {
            const ac = section(plan.text, "Acceptance coverage")
            if (ac === null) fail("no '## Acceptance coverage' section (every expectation → phase → planned test)")
            else {
              const bullets = ac.split(/\r?\n/).filter((l) => /^\s*-\s*\S/.test(l))
              if (bullets.length === 0) fail("'## Acceptance coverage' has no entries")
              else {
                const bad = bullets.filter((b) => !/Phase\s+\d/i.test(b))
                if (bad.length === 0) pass("every Acceptance coverage entry names a Phase")
                else for (const b of bad) fail(`Acceptance coverage entry names no Phase: "${b.trim().slice(0, 80)}"`)
              }
            }
          }

          const ph = scanPlaceholders(plan.text, "plan")
          if (ph.length === 0) pass("no unfilled template placeholders in the plan")
          else for (const p of ph) fail(p)
        }
      }
    } else if (check === "pr-gate") {
      if (!plan) {
        fail("pr-gate needs a plan path")
      } else {
        const v = lastValidation(plan.text)
        if (!v) fail("no '## Validation' section — run /validate_plan first")
        else {
          const vm = VERDICT_RE.exec(v.body)
          if (!vm) {
            fail(
              "the last Validation section has no anchored verdict line — expected exactly 'Verdict: PASS', 'Verdict: PASS WITH FOLLOW-UP', or 'Verdict: FAIL' (an unfilled template does not pass)",
            )
          } else {
            const verdict = vm[1].toUpperCase()
            if (verdict === "PASS") pass("last Validation verdict is PASS")
            else if (verdict === "PASS WITH FOLLOW-UP") {
              const fu = subsection(v.body, "Follow-ups")
              if (fu === null || fu === "") fail("verdict is PASS WITH FOLLOW-UP but '### Follow-ups' is missing or empty")
              else {
                const lines = fu.split(/\r?\n/).filter((l) => /^\s*-\s*\S/.test(l))
                if (lines.length === 0) fail("'### Follow-ups' has no entries")
                for (const l of lines) {
                  if (/\(to create/i.test(l))
                    fail(`follow-up still says "(to create)" — create the ADO work item and record its id, or record an accepted gap: "${l.trim().slice(0, 80)}"`)
                  else if (!/work item:\s*#?\d+/i.test(l))
                    fail(`follow-up has no real work-item id: "${l.trim().slice(0, 80)}"`)
                  else pass(`follow-up carries a work-item id: "${l.trim().slice(0, 60)}"`)
                }
              }
            } else {
              // FAIL verdict — only a dated accepted-gap entry proceeds.
              const gaps = section(plan.text, "Accepted gaps")
              const entries = gaps
                ? gaps.split(/\r?\n(?=-\s)/).filter((e) => /^-\s*\S/.test(e.trim()))
                : []
              let ok = false
              for (const e of entries) {
                const dm = /date:\s*(\d{4}-\d{2}-\d{2})/.exec(e)
                const jm = /justification:\s*([^\n]+?)(?:\s+—\s+accepted-by:|$)/m.exec(e)
                const just = (jm?.[1] ?? "").trim()
                if (dm && just && !/<[a-z][^<>]*>/.test(just) && (!v.date || dm[1] >= v.date)) ok = true
              }
              if (ok) {
                acceptedGap = true
                pass("Validation verdict is FAIL, but a dated accepted-gap entry with a justification exists (recorded via --accept-gap)")
              } else {
                fail(
                  "Validation verdict is FAIL and no accepted-gap entry dated on/after the last Validation exists — fix and re-validate, or record the gap with /prepare_pr --accept-gap",
                )
              }
            }
            const ph = scanPlaceholders(v.body, "Validation")
            if (ph.length === 0) pass("no unfilled placeholders in the last Validation section")
            else for (const p of ph) fail(p)
          }
          const rn = section(plan.text, "Release note")
          if (rn === null || rn === "") fail("'## Release note' is missing or empty")
          else pass("Release note is present")
        }
      }
    } else if (check === "feature-gate") {
      const feature = (args.feature ?? "").trim()
      const version = (args.version ?? "").trim()
      const childIds = (args.children ?? "")
        .split(/[\s,;]+/)
        .filter((s) => /^\d+$/.test(s))
      if (!/^\d+$/.test(feature)) fail("feature-gate needs a numeric feature id (feature)")
      if (childIds.length === 0) fail("feature-gate needs the expected child PBI ids from ADO (children)")
      if (!version) fail("feature-gate needs the release line (version) for the release-note check")
      if (/^\d+$/.test(feature) && childIds.length > 0) {
        const plansDir = path.resolve(ctx.directory, "plans")
        let files: string[] = []
        try {
          files = readdirSync(plansDir).filter((f) => /^pbi-\d+-.*\.md$/.test(f))
        } catch {
          fail(`cannot read plans/ under ${ctx.directory}`)
        }
        const byId = new Map<string, { file: string; fm: Record<string, string> | null; text: string }[]>()
        for (const f of files) {
          const text = readFileSync(path.join(plansDir, f), "utf8")
          const fm = frontmatter(text)
          const id = fm?.["work_item"] ?? (/^pbi-(\d+)-/.exec(f)?.[1] ?? "")
          if (!byId.has(id)) byId.set(id, [])
          byId.get(id)!.push({ file: f, fm, text })
        }
        for (const id of childIds) {
          const found = byId.get(id) ?? []
          if (found.length === 0) {
            fail(`child PBI ${id}: no plans/pbi-${id}-*.md found`)
            continue
          }
          for (const p of found) {
            const pf = p.fm?.["parent_feature"] ?? "<missing>"
            if (pf === feature) pass(`child PBI ${id}: parent_feature matches (${p.file})`)
            else fail(`child PBI ${id}: parent_feature is '${pf}', expected '${feature}' (${p.file})`)
            const status = p.fm?.["status"] ?? "<missing>"
            if (status === "done") pass(`child PBI ${id}: status done`)
            else fail(`child PBI ${id}: status is '${status}', expected 'done'`)
            const v = lastValidation(p.text)
            const vm = v ? VERDICT_RE.exec(v.body) : null
            const verdict = vm ? vm[1].toUpperCase() : "<none>"
            if (verdict === "PASS" || verdict === "PASS WITH FOLLOW-UP")
              pass(`child PBI ${id}: last Validation verdict ${verdict}`)
            else fail(`child PBI ${id}: last Validation verdict is '${verdict}', expected PASS or PASS WITH FOLLOW-UP`)
          }
          const noteFile = path.resolve(ctx.directory, "documentation", "release-notes", version, `pbi-${id}.md`)
          if (existsSync(noteFile)) pass(`child PBI ${id}: release note exists (documentation/release-notes/${version}/pbi-${id}.md)`)
          else fail(`child PBI ${id}: missing documentation/release-notes/${version}/pbi-${id}.md (BR-DOC-3)`)
        }
        for (const [id, entries] of byId) {
          if (childIds.includes(id)) continue
          for (const p of entries) {
            if ((p.fm?.["parent_feature"] ?? "") === feature)
              fail(`plan ${p.file} claims parent_feature ${feature} but PBI ${id} is not in the expected child list — stale parent_feature or a PBI missing from the list`)
          }
        }
      }
    } else if (check === "repo-name") {
      let name = (args.name ?? "").trim()
      if (!name) {
        const top = git(ctx.directory, "rev-parse --show-toplevel")
        name = path.basename(top || ctx.directory)
      }
      if (name.length > 64) fail(`repo name '${name}' exceeds 64 characters (BR-REPO-1)`)
      else if (REPO_RE.test(name)) pass(`repo name '${name}' matches domain.subdomain.content-descriptor (BR-REPO-1)`)
      else
        fail(
          `repo name '${name}' does not match BR-REPO-1 (lower-case hyphenated segments joined by dots, ≥2 segments, optional P<digits>. prefix)`,
        )
    } else {
      fail(`unknown check '${check}' — use branch | commit-msg | plan-gate | pr-gate | feature-gate | repo-name`)
    }

    const anyFail = out.some((l) => l.startsWith("FAIL"))
    out.push(anyFail ? "VERDICT: FAIL" : acceptedGap ? "VERDICT: PASS (accepted gap)" : "VERDICT: PASS")
    return out.join("\n")
  },
}
