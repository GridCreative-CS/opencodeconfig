import { readFileSync } from "node:fs"
import { execSync } from "node:child_process"
import path from "node:path"

/**
 * `workcheck` — deterministic work-item discipline checks, dependency-free.
 *
 * The team's binding rules (branch names, `#00000` commit prefixes, the plan-approval
 * gate) are enforced here as code because the local model follows a failing check more
 * reliably than prose. Same conventions as list.ts: default export with
 * description/args/execute, Node built-ins only, filename = tool id, relative paths
 * resolve against ctx.directory.
 *
 * Master copies of these rules: standards/binding-rules.md (BR-GIT-2, BR-GIT-5, BR-WI-5).
 * Update this file and the digest together.
 */

const BRANCH_RE = /^(feature|pbi|bugfix)\/(\d+)-[a-z0-9][a-z0-9-]*$/
const BASE_RE = /^(main|maintenance\/\d+\.\d+)$/
const MSG_RE = /^#\d+ \S/

function git(cwd: string, cmd: string): string {
  try {
    return execSync(`git ${cmd}`, { cwd, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim()
  } catch {
    return ""
  }
}

/** Body of a `## <heading>` section, up to the next `## ` heading (or EOF). */
function section(text: string, heading: string): string | null {
  const re = new RegExp(`^##\\s+${heading}\\s*$`, "mi")
  const m = re.exec(text)
  if (!m) return null
  const rest = text.slice(m.index + m[0].length)
  const next = rest.search(/^##\s/m)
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

export default {
  description:
    "Deterministic work-item checks; trust its verdict over manual parsing. " +
    "check='branch': current branch matches (feature|pbi|bugfix)/<id>-<slug> (and the plan's `branch:` if a plan is given). " +
    "check='commit-msg': message matches '#<id> ...' (pass message). " +
    "check='plan-gate': plan is implementable — frontmatter parses, status approved/in-progress, Open decisions empty, branch and ids consistent (pass plan). " +
    "check='pr-gate': plan's Validation section exists with 'Verdict: PASS' (pass plan). " +
    "Returns PASS/FAIL lines and a final VERDICT.",
  args: {
    check: {
      type: "string",
      description: "One of: branch | commit-msg | plan-gate | pr-gate",
    },
    plan: {
      type: "string",
      description: "Plan file path (plan-gate, pr-gate; optional for branch)",
    },
    message: {
      type: "string",
      description: "Commit message to validate (commit-msg)",
    },
  },
  async execute(
    args: { check?: string; plan?: string; message?: string },
    ctx: { directory: string },
  ) {
    const out: string[] = []
    const pass = (s: string) => out.push(`PASS: ${s}`)
    const fail = (s: string) => out.push(`FAIL: ${s}`)
    const check = (args.check ?? "").trim()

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
      if (!msg) fail("no message given — pass the proposed commit message")
      else if (MSG_RE.test(msg)) pass("message starts with '#<id> ' (BR-GIT-5)")
      else fail(`message must start with '#<work-item id> ' (BR-GIT-5); got: '${msg.slice(0, 60)}'`)
    } else if (check === "plan-gate" || check === "pr-gate") {
      if (!plan) {
        fail("plan-gate/pr-gate needs a plan path")
      } else if (check === "plan-gate") {
        const fm = plan.fm
        if (!fm) fail("plan has no parseable frontmatter (--- block)")
        else {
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
            if (path.basename(plan.file).includes(wi)) pass("work_item appears in the plan filename")
            else fail(`work_item ${wi} not in filename '${path.basename(plan.file)}'`)
          }
          if (branch && fm["branch"] === branch) pass("current branch equals the plan's `branch:`")
          else fail(`current branch '${branch}' != plan branch '${fm["branch"] ?? "<missing>"}'`)
          const target = fm["target_branch"] ?? ""
          if (BRANCH_RE.test(target) || BASE_RE.test(target)) pass(`target_branch '${target}' is well-formed`)
          else fail(`target_branch '${target}' is not a feature/main/maintenance branch`)
        }
      } else {
        const val = section(plan.text, "Validation.*")
        if (val === null) fail("no '## Validation' section — run /validate_plan first")
        else if (/Verdict:\s*PASS/i.test(val)) pass("Validation verdict is PASS")
        else fail("Validation verdict is not PASS — fix or explicitly accept the documented gap")
      }
    } else {
      fail(`unknown check '${check}' — use branch | commit-msg | plan-gate | pr-gate`)
    }

    out.push(out.some((l) => l.startsWith("FAIL")) ? "VERDICT: FAIL" : "VERDICT: PASS")
    return out.join("\n")
  },
}
