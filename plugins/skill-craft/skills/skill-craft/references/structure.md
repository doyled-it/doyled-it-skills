# Structure

Last reviewed: 2026-12-07.

## Contents

- Layout
- Length and progressive disclosure
- Scripts and assets
- Cross-references
- Portability
- Security

## Layout

```
my-skill/
  SKILL.md          required: frontmatter (name, description) and the body
  references/       detail loaded on demand
  scripts/          code the agent runs
  assets/           templates, fonts, data used in output
```

Portable frontmatter is `name` and `description`, plus optional `license`,
`compatibility` and `metadata`. Claude Code accepts more fields (`when_to_use`,
`allowed-tools`, `disable-model-invocation`, `context`, `paths` and others) but other
platforms reject unknown keys, so use them only in Claude Code-only skills. Codex options
live in `agents/openai.yaml` beside the skill.

## Length and progressive disclosure

- SKILL.md body under 500 lines; most good skills are far shorter. Every paragraph must
  earn its tokens: cut what the agent would do anyway.
- Put critical rules and gotchas in SKILL.md itself, near the top. A loaded skill is not
  re-read, and after compaction only its first part may survive; phrase standing rules
  so they apply to the whole task.
- Link references directly from SKILL.md, one level deep, each with when to read it
  ("read references/errors.md when the API returns a non-200"). Nested references get
  read partially.
- Split references by variant so only one loads (one per cloud, per format, per type).
- Give any reference over 100 lines a table of contents.

## Scripts and assets

- Use a script for anything fragile, repeated or deterministic; say whether to run it or
  read it. Running is cheaper: only the output enters context.
- Invoke through the interpreter (`node scripts/check.cjs`, `bash scripts/x.sh`), not by
  bare path, because packaging can drop executable bits.
- Details on dependencies, launchers and errors: `plugin-packaging`.

## Cross-references

- Name other skills and say "load X" (`plugin:skill` in Claude Code, the bare name in
  shared installs). Never point at another skill's file path and never use force-load
  links that pull a file into context.
- Name what the agent should do when a referenced skill is missing: carry out that step
  directly and say so.
- Do not copy another skill's workflow; sequence it.

## Portability

The Agent Skills specification (https://agentskills.io/specification) is the common core
across Claude Code, Codex and other clients: a folder with SKILL.md, relative paths,
forward slashes, scripts with declared dependencies. Hooks, subagents, `bin/` and local
MCP servers are Claude Code extras; say how the skill degrades without them.

## Security

- No secrets in a skill or plugin; every installer receives every file.
- Audit bundled scripts and any instruction that fetches external content.
- Narrow tool permissions (`allowed-tools: Bash(node scripts/check.cjs *)`, not `Bash`).
- The skill must not surprise the person: what it does should be predictable from its
  description.
