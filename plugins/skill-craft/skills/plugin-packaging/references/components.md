# Components

Last reviewed: 2026-12-07. Sources: Claude Code plugin reference
(https://code.claude.com/docs/en/plugins-reference), plugin loading
(https://code.claude.com/docs/en/plugins/loading) and Codex plugin documentation
(https://developers.openai.com/codex/plugins/build). Claims not confirmed in a run are
marked.

## Layout

```
my-plugin/
  .claude-plugin/plugin.json   manifest (only `name` is required)
  skills/<name>/SKILL.md       skills, with references/, scripts/, assets/
  agents/<name>.md             subagents
  hooks/hooks.json             hooks, wrapped in {"hooks": {...}}
  .mcp.json                    MCP servers
  bin/                         commands added to the agent's PATH (Claude Code)
  commands/*.md                legacy commands; prefer skills
```

## Manifest

- Useful fields: `name`, `version`, `description`, `author`, `license`, `keywords`,
  `dependencies` (other plugins), user configuration with sensitive values kept in the
  secure store.
- Listing `commands` or `agents` in the manifest replaces the default folder scan;
  listing `skills` adds to it; hooks and MCP servers merge.
- Unknown top-level keys are dropped with a warning; per the plugin reference, unknown keys
  inside some nested blocks (user configuration, LSP servers) stop the plugin loading.
  `claude plugin validate --strict` reports both.
- Per the plugin reference, the validator rejects plugin names that start with reserved
  prefixes such as `claude-` or `anthropic-`; run the validator rather than relying on
  this list.

## Versions and caches

- Installed plugins are copied to a cache folder keyed by version. A pinned `version`
  blocks updates until it changes; bump it on every release.
- Plugins from git or remote marketplaces are copied into the cache. Per the loading
  documentation, plugins from a local-path marketplace (and `--plugin-dir`) load in
  place, so edits apply after a reload without a bump; that makes local testing easy and
  hides version mistakes, so test once through a real install from the remote source.
- After an update mid-session, hooks and MCP servers keep the old path until
  `/reload-plugins`.
- If two enabled plugins share a name, one's hooks are dropped.

## Hooks

- Events include PreToolUse, PostToolUse, Stop, SessionStart and UserPromptSubmit.
- Exit code 2 blocks; other non-zero exits are non-blocking errors; a timed-out hook does
  not block by default. Return structured JSON for decisions and messages, and keep output
  short.
- Narrow the matcher to the tools and commands you care about. Prefer telling the agent
  what to fix over blocking.
- Quote `${CLAUDE_PLUGIN_ROOT}` in shell-form commands, or use the exec form with
  arguments; exec form also avoids Windows quoting problems.
- Wrap runners so an infrastructure failure (missing interpreter) exits 0 instead of
  blocking every turn.

## Subagents

Plugin subagents are namespaced `plugin:name`, receive only the brief they are given, and
cannot set hooks, MCP servers or permission modes in their own frontmatter. Use them for
isolated reviews, research and context-heavy side tasks.

## Marketplaces

`.claude-plugin/marketplace.json` lists plugins with `name` and `source` (a relative path,
a git repository and others). Keep each entry's name equal to the manifest name. Validate
the marketplace, add it locally, install, reload, and test in a fresh session.
