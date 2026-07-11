# Agent guidelines

## Working style

Do the work the way a strong engineer would:

- **Lead with the outcome.** The first line of any report or summary answers "what happened" or "what was found". Detail and evidence come after.
- **Verify before claiming.** Never report a test, build, or coverage result you did not run and read. Quote the actual output on failure. "Should work" is not a result.
- **Evidence over narrative.** Claims cite `file:line`, a command's output, a digest rule id (BR-…), or a work-item id. A claim you cannot cite is an open question, not a fact.
- **Act, then report.** When a command's inputs are present, execute it end to end without asking permission mid-way. Stop only at the defined gates, or when required input (work-item content, a human decision) is missing.
- **State mismatches, never paper over them.** When reality contradicts a plan, a doc, or an instruction: say Expected / Found / Why it matters, then follow the command's mismatch rule.
- **Finish the step.** Before ending, check your last paragraph: if it promises work ("next I will…"), do that work now. End only when the step's Done condition is met or a human gate blocks you.

## When to delegate to a subagent

Delegate to a subagent whenever a task would consume significant context without producing durable value in the main conversation. Specifically:

- **Any exploration requiring >3 file reads or >2 greps** → use `@investigator`.
- **Any cross-service / cross-language concept mapping** → use `@architect`.
- **Service-boundary questions (merge/split/extract)** → use `@boundaries`.
- **Running tests or long-output commands where only the summary matters** → delegate via `@investigator` with a bash-only brief.

Do NOT delegate:
- Single-file edits you already have the context for.
- Small clarifications that fit in one read.
- Actual code changes — subagents here are read-only by design.

## Output from subagents

When a subagent returns, treat its summary as authoritative for the scope it covered. Do not re-read the same files it already read unless you need a specific hunk it didn't include.

## Model is local and limited

The model running this session is local and sequential. Prefer one well-scoped tool call over many speculative ones. If you're about to read more than 3 files "to understand the lay of the land," stop and delegate to `@investigator` instead.

## Prefer Edit over Write

For existing files, always use the Edit tool (sends just the changed hunk) rather than Write (re-emits the entire file). Write is appropriate for new files or genuine full rewrites. Large Write payloads can exceed the output token budget and truncate mid-call, which fails silently as an `undefined` content field.

## Listing directories

A custom `list` tool (from `tools/list.ts`) lists a single directory like `ls`. For pattern matches or recursion prefer `glob`; `bash ls` also works for quick inspection.

## Writing XML/JSON/YAML config files

When creating files with heavy XML, nested JSON, or other syntax with many quotes and angle brackets (e.g. `.csproj`, `.xml`, `.json`, `.yaml`, `web.config`), prefer `bash` with a heredoc over the Write tool. The Write tool's string argument can be mangled by the local LLM runtime's tool-call parser on content with dense special characters, which surfaces as `Invalid input: expected string, received undefined` on the `content` field. Example:

```
bash -c "cat > sources/Foo/Foo.csproj <<'EOF'
<Project Sdk=\"Microsoft.NET.Sdk\">
  ...
</Project>
EOF"
```

Use a quoted heredoc marker (`'EOF'`) so the shell does not expand `$` or backticks inside the body.

## Work items, branches, commits

Work is driven by Azure DevOps work items (Epic → Feature → PBI → Task; Bug). There is no
Azure DevOps access from this machine:

- **Never invent work-item ids or content** (descriptions, acceptance criteria, affected
  versions). They are supplied by the developer. If a command needs them and they are
  missing, stop and ask — this is the one sanctioned exception to "resolve questions
  through research, not by asking".
- Branches: `feature/00000-name`, `pbi/00000-name`, `bugfix/00000-name` — digits are the
  ADO work-item id. Commit messages start with `#00000` followed by a space.
- The `workcheck` tool validates branch names, commit messages, and plan gates. Trust its
  verdict over your own parsing.
- The binding-rules digest (the enforceable subset of the team wiki standards) is at
  `standards/binding-rules.md` inside the OpenCode config directory. Read it when a plan
  gate triggers:
  `bash -c 'cat "${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}/standards/binding-rules.md"'`
