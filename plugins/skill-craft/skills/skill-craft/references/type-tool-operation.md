# Tool operation skills

A tool skill teaches the agent to drive a CLI, desktop app, browser or local runtime it
would otherwise misuse.

Examples: driving a browser for web app testing, a version-control or cloud CLI, a
terminal multiplexer or IDE command line, desktop automation.

## Structure

- A task-to-command table or decision tree up front.
- Helper scripts run as black boxes: "run with --help first; do not read the source".
- Prerequisites and environment stated (installed versions, platforms, permissions).
- A gotchas list of non-obvious footguns and the recovery when the tool's state is not
  what the agent expected (recon before action for GUIs and browsers).
- Guards for destructive commands (dry runs, confirmation, read before write).
- Point to `--help` instead of copying every flag; copied flags go stale.
- For long or state-changing operations, a fresh review subagent checks the result.

## Failure modes

- Reading large scripts into context instead of running them.
- Documenting every flag, then drifting from the real tool.
- No recovery path when the app state differs from the assumption.
- Wrong environment assumptions; destructive commands without a guard.

## Testing

- Deterministic: each script's `--help` works; scripts tested against a fixture; exit
  codes checked.
- Selection: triggers on the tool's name and on task phrasing that omits it.
- Behavior: a realistic task on a disposable fixture, judged by the resulting state.
- Pressure scenarios only for destructive operations.

## Freedom

Medium: scripts fix the fragile steps; the agent composes the task.
