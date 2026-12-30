---
name: orca-worktree-cleanup
description: "Use when the user wants to preview or remove finished Orca worktrees, check which worktrees can be removed, or review the files that prevent a worktree from being removed."
---

# Orca worktree cleanup

Paths are relative to the folder holding this skill. Run
`python3 scripts/cleanup_worktrees.py --json` to get the preview and worktree IDs.

## Worktree cleanup

Run the dry run and report the worktrees marked SAFE, along with any REVIEW rows. Ask the user to approve the listed removals and wait for explicit confirmation before running `--apply`. Pass one `--worktree-id` for each approved worktree using its ID from the preview. The script rechecks safety and removes only approved worktrees that still qualify. Report which worktrees were removed or skipped.

A worktree is removed only when it has no live terminal, `git status` is empty, its work is preserved (a merged PR, inclusion in the default branch, or a remote HEAD with a merged PR), and it holds no git-ignored files beyond build output. Everything else is listed as KEEP or REVIEW with the reason. Report the REVIEW rows to the user and leave them in place.

If the user names a REVIEW worktree and says to delete it anyway, tell them what the reason column says could be lost. Wait for explicit confirmation before running `orca worktree rm --worktree "id:<id>" --force --json`. The id comes from the script's `--json` output.

To treat more git-ignored paths as disposable (fetched or generated files a project keeps only in its main checkout), list path prefixes in `cleanup_ignored_paths` in `~/.claude/orchestrator-handoff/config.json`, for example `"cleanup_ignored_paths": ["app/libs/"]`. The default list is empty beyond common build output.

Worktrees whose PR is merged but which still have an open agent tab show as KEEP. Whether those sessions are still wanted is the user's call.

## Verify the result


Before reporting completion, ask a fresh reviewer to verify the scope, script output, and final worktree status without changing Orca state. If delegation is unavailable, do a separate self-review and disclose it.
