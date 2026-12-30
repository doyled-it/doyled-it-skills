# Bundling software in a skill

Last reviewed: 2026-12-07.

## Contents

- When to bundle a script
- Invocation and paths
- Dependencies
- Writing scripts for agents
- Cross-platform
- Testing
- Security

## When to bundle a script

Bundle a script when the agent would otherwise reinvent the same helper on every run, or
when a step is fragile, deterministic or must be exact: validation, rendering, file
surgery, bookkeeping, API calls with retries. Tell the agent to run it, not read it; only
its output enters context. Do not wrap a stateless script in an MCP server.

## Invocation and paths

- Run through the interpreter with the substituted path: `node "${CLAUDE_SKILL_DIR}/scripts/check.cjs" <args>`
  in Claude Code, or a path relative to the skill root in portable text. Never rely on the
  executable bit or the current directory.
- Pre-approve exactly that command in Claude Code (`allowed-tools: Bash(node
  "${CLAUDE_SKILL_DIR}/scripts/check.cjs" *)`) rather than all of Bash.
- Dynamic context injection runs before the agent sees the skill and aborts the skill
  on failure; use it rarely and keep it fast.

## Dependencies

- Prefer the standard library of one runtime (Node built-ins, or Python 3.11+ standard
  library): no install step, nothing to break.
- Python with packages: a single-file script with inline metadata (PEP 723), pinned
  versions and `requires-python`, run with `uv run --no-project`. Verify the exact flags
  against the uv documentation before codifying them.
- A launcher script can find a suitable interpreter (an installed uv Python, then a new
  enough `python3`) and print the exact install command when none exists. It must never
  download anything at run time on its own.
- Node with packages: commit a lockfile; some clients install pinned dependencies into the
  cache copy, others do not, so state what to run.
- Never need the network at plugin load or skill load. If a script needs the network, say
  so and fail with a clear offline message.

## Writing scripts for agents

- No interactive prompts: a non-interactive shell hangs. Take flags and stdin.
- `--help` that is short and complete.
- Errors that say what failed, what was expected, and the exact command or flag that fixes
  it; distinct, documented exit codes.
- Structured output (JSON) on stdout, diagnostics on stderr, bounded size.
- Idempotent; a `--dry-run` for anything destructive.
- Handle errors in the script instead of leaving them to the agent; explain every
  constant.

## Cross-platform

Use one cross-platform runtime for logic and keep shell to tiny shims; forward slashes in
paths; test on Windows if you claim it (Git Bash and PowerShell differ, and `.cmd` shims
cannot be spawned directly).

## Testing

Test scripts like any code, outside the agent loop: unit tests with fixtures, golden
outputs, `node --check` or `bash -n`, and a linter such as ShellCheck. Hooks get piped
sample input with exit-code assertions.

## Security

No secrets in the plugin; audit dependencies; least-privilege permissions; no surprising
network calls; never pipe a download into a shell.
