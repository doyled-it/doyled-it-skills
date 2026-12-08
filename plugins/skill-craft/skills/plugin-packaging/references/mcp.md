# MCP and skills

Last reviewed: 2026-12-07. Source: https://modelcontextprotocol.io and the Claude Code
and Codex MCP documentation.

## Does MCP belong in a skill?

Yes, in a narrow way. MCP gives the agent live, typed access to an external system: a
database, a tracker, a browser, a desktop app, a service behind OAuth, or anything that
keeps state between calls. A skill gives the judgment for using it well. They pair: the
server provides the connection, the skill teaches the workflow.

## Decide

| Situation | Choose |
| --- | --- |
| Live data or actions in an external system, with auth handled by the server | MCP server |
| A persistent connection or a stateful tool across calls | MCP server |
| A stateless local transform, validation or render | Script in the skill, not MCP |
| Teaching the agent how to use an existing server | Skill that names the server's tools |
| Read-only facts that rarely change | Reference file in a skill |

## Packaging

- Declare servers at the plugin level (`.mcp.json` or the manifest), not inside a skill
  folder. A remote HTTP server with OAuth is the most portable choice: it needs no local
  install, carries no secrets in the plugin, and also works as a connector in chat apps;
  local stdio servers run only in clients that spawn them.
- Codex uses its own MCP file format in portable plugins (a root `mcp.json` whose servers
  carry a `type`, per the Codex plugin documentation at the review date); do not just
  rename the Claude `.mcp.json`. A standalone Codex skill can declare tool dependencies in `agents/openai.yaml`.
- Some clients can now deliver skills from an MCP server; treat that as optional, not the
  baseline.

## Referencing MCP tools from a skill

- In prose, use the fully qualified name, `ServerName:tool_name`; bare names fail when
  several servers are connected.
- In configuration (permissions, `allowed-tools`, hook matchers, subagent tools), use the
  client's full tool identifier; in Claude Code a plugin server's tools are named
  `mcp__plugin_<plugin>_<server>__<tool>`.
- Do not restate tool schemas in the skill; they go stale and cost context. Add what the
  schemas lack: which tool to use when, safety rules, read-before-write, error handling.
- Say what the skill does when the server is not installed or not authorized.

## Context cost

Skills cost their description until used. MCP servers cost tool names and instructions up
front, with full schemas loaded on demand in newer clients but all at once in some
setups, and tool output can be large. Keep servers focused and tool output bounded.
