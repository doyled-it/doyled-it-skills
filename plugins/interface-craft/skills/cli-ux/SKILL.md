---
name: cli-ux
description: Use when building or changing what people see and type in a command-line tool, installer, setup wizard, interactive prompt flow or terminal UI (TUI), including its help text, arguments, errors, progress output, colors and configuration. Not for a CLI's internal logic such as networking, retries or parsing. Load together with interface-craft. For web or Python UIs use web-app-ui or streamlit-ui instead.
---

# CLI UX

A command-line tool has two audiences: a person at a terminal and a script that pipes
its output. Serve the person by default, never break the script, and respond fast.
Main source: https://clig.dev/

## Load the foundations first

Load `interface-craft:interface-craft` first (`interface-craft` in a shared install)
for the design process and shared UX rules. If it is unavailable, this core still
applies: know who runs the tool and how often; acknowledge input within about 100 ms;
never lose the person's work; prefer undo or a dry run to repeated confirmation; write
errors that say what happened and how to fix it; never use emoji as icons or status.

## Help and arguments

- `-h` and `--help` work on every command and subcommand and win over other arguments.
  Running a command that needs arguments with none prints short help: a description,
  one or two examples, the key flags, and where to get more.
- Lead help with examples; put common flags and commands first; link to docs.
- Synopsis notation: `<placeholder>`, `[optional]`, `{a | b}` for required alternatives,
  `...` for repeatable. https://github.com/cli/cli/blob/trunk/docs/command-line-syntax.md
- Prefer flags to positional arguments except for the primary object. Every flag has a
  long form; single letters only for common ones; use standard names (`-f`, `-n`,
  `-q`, `--version`); support `-` for stdin and stdout. `-v` is ambiguous (verbose or
  version) across tools: choose one meaning, document it, and keep `--version` long.
- Subcommands keep one order (noun verb or verb noun) and avoid near-synonyms. No
  implicit abbreviations; offer "did you mean" suggestions but ask before running one.
- Never take secrets as flag values (they appear in `ps` and shell history); read them
  from a file, stdin or a hidden prompt.
- If a command expects piped input and gets a terminal, print help instead of hanging.

## Output

- Data to stdout, messages to stderr. Exit code 0 on success, non-zero on failure,
  with a few distinct codes for the main failure modes, documented.
- Human-readable by default when the stream is a terminal; `--json` for structured
  output and `--plain` for stable one-record-per-line text. Adding fields is fine;
  changing or removing them is a breaking change. Human text may change, so tell
  scripters to use `--json` or `--plain`.
- One color decision in one place, in this order: an explicit `--color` or
  `--no-color` flag wins; then `NO_COLOR` set and non-empty turns color off; then
  `FORCE_COLOR` turns it on; otherwise color only when the stream is a TTY and `TERM`
  is not `dumb`.
  https://no-color.org/
- Color carries meaning (red for errors, yellow for warnings), sparingly, from the 16
  ANSI colors so the user's terminal theme controls contrast. Never rely on color or a
  symbol alone; pair it with a word ("error:"). Keep a small symbol set with ASCII
  fallbacks.
- Tables: one record per line, no borders or interleaved headers, so `grep` and
  `awk` work; options to choose columns, sort and filter.
- `-q` for quiet, `-v` for verbose; developer detail behind `--debug` or `DEBUG`.
- Use a pager only when stdout is a terminal.
- After changing state, say what changed and the resulting state, and suggest the
  next command in a workflow. Be brief, not silent.

## Errors

- Rewrite errors for people: what happened, why if known, how to fix it, and a doc
  link; put the most important line last, where the eye lands.
- Name the flag or command that fixes it ("pass --name, or run setup --key").
- Validate input before changing anything.
- Unexpected failures: no stack trace by default; write details to a log or behind
  `--debug` and say how to report the problem.
- Group repeated errors under one heading.

## Progress and interrupts

- Print something within 100 ms, before any network call. Startup within about 100
  to 500 ms.
- Unknown duration: a spinner with a verb phrase ("Installing dependencies...") that
  resolves to "done" or "failed". Known total: a bar with count or estimate. Multi-step
  setup: a step list where each line ends done or failed.
- No spinners, bars or carriage-return redraws when the stream is not a terminal or in
  CI; print plain lines. Check the TTY of the stream you write to.
- Show the logs on failure even when progress output hid them on success.
- Ctrl+C exits promptly: print a message, clean up with a time limit, and say whether
  a second Ctrl+C forces exit. Be safe to kill at any time and resume or retry
  idempotently. Always restore the terminal (cursor, raw mode, alternate screen).
- Network timeouts are configurable, with a sane default.

## Prompts and setup wizards

- Prompt only when stdin is a TTY. Every prompted value can also be given as a flag;
  with `--no-input` or no TTY, fail with a message naming the flag to pass. `--yes` or
  `--force` skips confirmations for scripts.
- Hidden input for secrets; never echo or log them.
- Show the default in the prompt and make Enter accept it; the default for a
  destructive confirmation is No (common practice).
- Validate answers in place and ask again with the reason instead of exiting.
- Confirmation scales with severity: none for mild actions, a prompt plus `--dry-run`
  for moderate ones, typing the resource name for severe ones.
- A wizard shows its steps, summarizes what it will do before the point of no return,
  ends with the next commands, and prints the non-interactive command that would
  reproduce it.
- Save answers where the person can inspect them and say where; ask before editing
  configuration the tool does not own.
- Offer an accessible mode with static prompts and no redrawing spinners; screen
  readers handle redraws poorly.

## TUIs

Default to line-oriented commands. A full-screen TUI earns its place only for sustained
exploration of live or large data (logs, resource browsers, review queues), and the same
data stays available as plain commands. Show how to quit and get help in a footer
(`q` quit, `?` help); conventions are arrows and `j`/`k` to move, `/` to search, Enter to
select, Esc or `q` to go back. Re-lay out on resize, never assume 80 by 24, and never
start a TUI when stdout is not a terminal.

## Configuration

Precedence from highest: flags, environment variables, project config, user config,
system config. Follow the XDG base directory layout. Environment variables are upper
case and prefixed with the tool name; honor standard ones (`NO_COLOR`, `DEBUG`,
`EDITOR`, `PAGER`, proxy variables, `TERM`, `COLUMNS`). Update notices check in the
background, never block, skip CI and non-TTY runs, print to stderr once per interval,
and can be turned off. No telemetry without consent.

## Gotchas

- ANSI codes and carriage returns in pipes, files and CI logs.
- Emoji and wide characters break alignment; measure display width with a width
  library, and fall back to ASCII when the locale is not UTF-8.
- Legacy Windows consoles support few colors; test PowerShell, cmd and Windows Terminal.
- Hard-coded light or dark colors and dim gray text for important information.
- Hanging on stdin in CI; secrets in arguments.

## Before calling it done

`--help` with examples; `--version`; stdout and stderr split; exit codes checked; output
piped through `cat` contains no escape codes; `NO_COLOR=1` respected; every prompt has
a flag and `--no-input` works; Ctrl+C mid-run leaves a clean terminal and a safe state.

Then have a fresh review subagent check the finished work against the brief and the
quality floor (or do a disclosed self-review when no subagent can run).
