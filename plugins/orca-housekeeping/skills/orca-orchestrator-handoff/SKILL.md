---
name: orca-orchestrator-handoff
description: "Use when a long-running Orca orchestrator or coordinator needs a fresh Claude Code session because its context is large or its token spend is high, when checking its context size, or when configuring, inspecting, or pausing the orchestrator context monitor."
---

# Orca orchestrator handoff

The handoff requires Claude Code. Paths are relative to the folder holding
this skill.

| The user wants | Command |
| --- | --- |
| See each orchestrator's context size | `python3 scripts/orchestrator_handoff.py status` |
| Move one orchestrator to a fresh session | `python3 scripts/orchestrator_handoff.py handoff <name>` |
| Move all of them | `python3 scripts/orchestrator_handoff.py handoff --all` |
| Register another orchestrator | `python3 scripts/orchestrator_handoff.py add <name> <worktree-id>` |
| Stop tracking one | `python3 scripts/orchestrator_handoff.py remove <name>` |
| Choose the model an orchestrator's next fresh session starts on | `python3 scripts/orchestrator_handoff.py model <name> <model-id>` (`same` clears it) |
| Also switch the running session to that model | add `--now` (waits for the turn to end, then sends `/model`; run in the background) |
| Decide like `check` and start the detached handoff when one is due | `python3 scripts/orchestrator_handoff.py precheck` (always exits 1; prints `nothing due` or `started handoff for <name>`) |
| Keep the monitor off one for a while | `python3 scripts/orchestrator_handoff.py hold <name> <minutes>` (`0` lifts it) |

## Orchestrator handoff

A handoff takes a few minutes per orchestrator and can wait up to `--wait-idle` minutes (default 30) for the session to finish its turn, so run it with `run_in_background: true` and wait for the completion notice.

What the script does, in order:

1. Finds the orchestrator's Claude session and waits until it is between turns.
2. Asks it to write a handoff document to `~/.claude/handoffs/<name>/<timestamp>.md`.
3. Launches a new session in the same Orca workspace, with the same model, told to read the document and take over the orchestration run with `orca orchestration run-use`.
4. Waits for the new session to write `<document>.picked-up`, containing only `ready` after the new session confirms it can take over.
5. Sends `/exit` to the old session and closes its tab.

If takeover fails after launch, the script leaves both sessions running. It never kills a process. The old conversation stays on disk and can be reopened with `claude --resume <old session id>`; the id is in the result line and in the log.

After a handoff, tell the user the old and new context sizes (run `status`) and where the document is.

If the name the user gives is not registered, find the workspace with `orca worktree ps --json` (the entry whose agent is the orchestrator; copy its `worktreeId`) and run `add <name> <worktree-id>` first.

### Files

| Path | Holds |
| --- | --- |
| `~/.claude/orchestrator-handoff/config.json` | registered orchestrators, `threshold_tokens` (250000), `cooldown_minutes` (180 by default) |
| `~/.claude/orchestrator-handoff/log.jsonl` | one line per handoff or failure |
| `~/.claude/orchestrator-handoff/auto.out` | progress output from automatic runs |
| `~/.claude/handoffs/<name>/` | the handoff documents |

## The automatic monitor

Create an Orca automation named **Orchestrator context monitor** and schedule it
every 20 minutes. In a Claude Code workspace, use the handoff script as the
precheck and set a manual fallback prompt. Replace the two placeholders with
the workspace selector and the absolute path to the installed script.

```sh
script='/absolute/path/to/orchestrator_handoff.py'
orca automations create \
  --name 'Orchestrator context monitor' \
  --trigger '*/20 * * * *' \
  --provider claude \
  --workspace '<workspace selector>' \
  --precheck "python3 \"$script\" precheck" \
  --prompt "Run python3 \"$script\" auto --detach, then stop."
```

The installed cache path changes with each plugin version. After updating,
find the script in the new installation and update the automation's precheck
and fallback prompt.

A handoff is due when a registered orchestrator exceeds `threshold_tokens`,
is between turns, and is outside `cooldown_minutes`. When a handoff is due,
`precheck` starts the same detached job as `auto --detach` and prints
`started handoff for <name>`. Otherwise it prints `nothing due`. In both
cases it exits 1, which keeps the automation from starting an agent session.

`check` is the older form: exit 0 when due, 1 when not, no side effects.

- Change the threshold: edit `threshold_tokens` in the config file. The file is read on every check, so the change applies from the next one.
- Hold one orchestrator: `hold <name> <minutes>` makes the monitor skip that orchestrator until the time passes, then it resumes by itself. Use it when a handoff would land in the middle of something timed, such as a release or a deploy the session is watching. A manual `handoff` ignores the hold.
- Pause or resume the whole monitor: `orca automations list --json` for the id, then `orca automations edit --id <id> --disabled` or `--enabled`. The user can also toggle it in Orca's Automations view. A disabled monitor stays off until it is enabled again, so say that when pausing it.
- See what it did: `orca automations runs --id <id> --json`, and the log file.

## When a handoff fails

| Message | Cause and fix |
| --- | --- |
| `several Claude sessions in this workspace` | Run again with `--session <session id>`. The message lists each session id with its context size; the orchestrator is normally the largest. If two are close, ask the user which one. |
| `the session has a dialog open` | A menu is covering the prompt. Read it with `orca terminal read --terminal <handle> --screen --json`, close it (usually Escape), and run the handoff again. |
| `no handoff document after 25 min` | The old session never finished the request. Read its screen. Nothing else was changed. |
| `did not confirm takeover within 25 min` | Both sessions are running. Read the new session's screen. Verify takeover in the new session before retiring the old one with `/exit`. |
| `old session ... did not exit` | The new session is in charge. Close the old tab by hand after checking it is idle. |
| `another handoff is already running` | The monitor or another run holds the lock. Wait for it. |

A session's status in `status` is `idle`, `shell` (idle with a background command still running), `busy` (mid-turn), or `waiting` (a dialog or a question to the user is open). Handoffs start only from `idle` or `shell`.

## Verify the result

Before reporting completion, ask a fresh reviewer to verify the scope, script output, and final session status without changing Orca state. If delegation is unavailable, do a separate self-review and disclose it.
