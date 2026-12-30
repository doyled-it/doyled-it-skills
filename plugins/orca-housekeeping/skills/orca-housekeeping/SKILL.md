---
name: orca-housekeeping
description: Use when the user wants finished Orca worktrees cleaned up, or wants a long-running orchestrator or coordinator session moved onto a fresh session because its context is large or its token spend is high ("hand off the orchestrators", "start fresh sessions", "limit token spend", "context is huge"), or asks about the orchestrator context monitor that does this automatically.
---

# Orca housekeeping

Two chores, each a script that does the whole job. Run the script; do not redo its steps by hand.

Paths below are relative to this skill's base directory (the folder holding this SKILL.md).

| The user wants | Command |
| --- | --- |
| See what worktree cleanup would remove | `python3 scripts/cleanup_worktrees.py` |
| Remove the finished worktrees after confirmation | `python3 scripts/cleanup_worktrees.py --apply --worktree-id <id>` |
| See each orchestrator's context size | `python3 scripts/orchestrator_handoff.py status` |
| Move one orchestrator to a fresh session | `... orchestrator_handoff.py handoff <name>` |
| Move all of them | `... orchestrator_handoff.py handoff --all` |
| Register another orchestrator | `... orchestrator_handoff.py add <name> <worktree-id>` |
| Stop tracking one | `... orchestrator_handoff.py remove <name>` |
| Choose the model an orchestrator's next fresh session starts on | `... orchestrator_handoff.py model <name> <model-id>` (`same` clears it) |
| Also switch the running session to that model | add `--now` (waits for the turn to end, then sends `/model`; run in the background) |
| Decide like `check` and start the detached handoff when one is due | `... orchestrator_handoff.py precheck` (always exits 1; prints `nothing due` or `started handoff for <name>`) |
| Keep the monitor off one for a while | `... orchestrator_handoff.py hold <name> <minutes>` (`0` lifts it) |

## Worktree cleanup

Run the dry run with `--json` and report the worktrees marked SAFE, along with any REVIEW rows. Ask the user to approve the listed removals and wait for explicit confirmation before running `--apply`. Pass one `--worktree-id` for each approved worktree using its ID from the preview. The script rechecks safety and removes only approved worktrees that still qualify. Report which worktrees were removed or skipped.

A worktree is removed only when it has no live terminal, `git status` is empty, its work is preserved (PR merged, or already in the default branch, or HEAD on the remote with a merged PR), and it holds no git-ignored files beyond build output. Everything else is listed as KEEP or REVIEW with the reason. Report the REVIEW rows to the user and leave them in place.

If the user names a REVIEW worktree and says to delete it anyway, tell them what the reason column says could be lost. Wait for explicit confirmation before running `orca worktree rm --worktree "id:<id>" --force --json`. The id comes from the script's `--json` output.

To treat more git-ignored paths as disposable (fetched or generated files a project keeps only in its main checkout), list path prefixes in `cleanup_ignored_paths` in `~/.claude/orchestrator-handoff/config.json`, for example `"cleanup_ignored_paths": ["app/libs/"]`. The default list is empty beyond common build output.

Worktrees whose PR is merged but which still have an open agent tab show as KEEP. Whether those sessions are still wanted is the user's call.

## Orchestrator handoff

A handoff takes a few minutes per orchestrator and can wait up to `--wait-idle` minutes (default 30) for the session to finish its turn, so run it with `run_in_background: true` and wait for the completion notice.

What the script does, in order:

1. Finds the orchestrator's Claude session and waits until it is between turns.
2. Asks it to write a handoff document to `~/.claude/handoffs/<name>/<timestamp>.md`.
3. Launches a new session in the same Orca workspace, with the same model, told to read the document and take over the orchestration run with `orca orchestration run-use`.
4. Waits for the new session to write `<document>.picked-up`, containing only `ready` after the new session confirms it can take over.
5. Sends `/exit` to the old session and closes its tab.

If any step fails, the script stops there and leaves both sessions running. It never kills a process. The old conversation stays on disk and can be reopened with `claude --resume <old session id>`; the id is in the result line and in the log.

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

An Orca automation can run a periodic precheck for the orchestrator context monitor. Its precheck is `orchestrator_handoff.py precheck`, which costs no tokens. It decides what `check` decides: a handoff is due only when a registered orchestrator is over `threshold_tokens`, is between turns, and has not been handed off within `cooldown_minutes`. When one is due, `precheck` starts the same detached job as `auto --detach` and prints `started handoff for <name>`; otherwise it prints `nothing due`. It always exits 1, so the automation never launches an agent. The automation's prompt (a Haiku session that runs `auto --detach` and stops) is only a fallback. Run the automation's precheck as `python3 <skill base>/scripts/orchestrator_handoff.py precheck`.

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
| `did not confirm takeover within 25 min` | Both sessions are running. Read the new session's screen. If it is working normally, retire the old one by sending it `/exit`. |
| `old session ... did not exit` | The new session is in charge. Close the old tab by hand after checking it is idle. |
| `another handoff is already running` | The monitor or another run holds the lock. Wait for it. |

A session's status in `status` is `idle`, `shell` (idle with a background command still running), `busy` (mid-turn), or `waiting` (a dialog or a question to the user is open). Handoffs start only from `idle` or `shell`.

## Verify the result

Before reporting completion, ask a fresh reviewer to verify the scope, script output, and final worktree or session status without changing Orca state. If delegation is unavailable, do a separate self-review and disclose it.
