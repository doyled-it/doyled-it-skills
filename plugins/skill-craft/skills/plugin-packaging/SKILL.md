---
name: plugin-packaging
description: Use when packaging skills as a Claude Code or Codex plugin, or adding hooks, subagents, slash commands, bin commands, bundled scripts or software, or an MCP server to one, or when publishing it through a marketplace, bumping its version or debugging why an installed plugin did not update. Load together with skill-craft when creating a plugin.
---

# Plugin packaging

Last reviewed: 2026-12-07. Plugin features are gated by client version; check the client's
plugin reference before relying on a newer field.

A plugin bundles skills with the parts a skill cannot do alone: deterministic hooks,
isolated subagents, commands on the PATH, MCP servers. Default to a plain skill and add a
component only for a need the skill cannot meet.

## Choose components

| Need | Component |
| --- | --- |
| Guidance applied with judgment | Skill |
| Must hold every time, no model choice | Hook |
| Isolated context or restricted tools for a side task | Subagent (`agents/*.md`) |
| A command the person types | Skill with model invocation turned off (Claude Code only) |
| A command the agent runs by name | `bin/` (Claude Code only; not installed on chat apps) |
| Deterministic work the skill needs | Script inside the skill |
| Live access to an external system, auth, or state between calls | MCP server |

Details: [components](references/components.md). Bundling code:
[software](references/software.md). MCP: [mcp](references/mcp.md).

## Verify

For a Knacksack-authored plugin, follow [Knacksack authoring](references/ks.md)
before reporting the package ready. Run the plugin’s tests and validate the
generated catalog and manifests for the clients that use them.

## Rules that bite

- **Versions decide updates.** Installed plugins are copied into a version-keyed cache. If
  the manifest pins `version`, nothing updates until that string changes, however many
  commits land. Bump it on every release (or omit it everywhere to track commits), and
  keep the marketplace entry's name and description consistent with the manifest. A
  running session needs `/reload-plugins`.
- **Paths:** components live at the plugin root, never inside `.claude-plugin/`. Refer to
  bundled files through `${CLAUDE_SKILL_DIR}` (inside a skill) or `${CLAUDE_PLUGIN_ROOT}`
  (hooks, MCP, skill text). The Bash tool does not export these variables, so pass the
  substituted path in the command text. Scripts cannot read outside the plugin folder
  once cached.
- **State** goes in `${CLAUDE_PLUGIN_DATA}`, never in the plugin root, which changes with
  every version.
- **Hooks fail open.** A guard hook denies only on a positive, narrow match; errors and
  timeouts let the action proceed, unless the hook guards safety and is explicitly set to
  block. Hooks fire in every session with the plugin enabled, so stay silent and cheap
  when the project is unrelated.
- **No secrets** in any plugin file. Use the client's sensitive configuration or
  environment variables.
- **Repository instructions** in a plugin root are not loaded; guidance belongs in skills.
- **Codex** (per https://developers.openai.com/codex/plugins/build at the review date;
  recheck before relying on it): reads Claude-style marketplaces, sets the same root
  variables for hooks, treats hooks as needing user trust, and uses its own MCP file
  format. Write skills to the Agent Skills specification and state how the plugin degrades
  where hooks, `bin/` or local MCP are missing.

## Verify

1. `claude plugin validate <dir> --strict`.
2. The skill-craft checker on the plugin: `node <skill-testing dir>/scripts/check-skill.cjs
   <plugin-dir>`.
3. Tests for every script and hook: pipe sample input to hooks and assert exit codes and
   output.
4. Install from a local marketplace (`claude plugin marketplace add <path>`, then install)
   in a fresh session and confirm skills list, hooks fire and paths resolve.
5. Then the review round in `skill-review`.
