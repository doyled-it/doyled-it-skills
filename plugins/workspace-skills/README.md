# workspace-skills

Installing this plugin installs nine upstream plugins. It contains no skills and copies
no files; it only declares them as `dependencies`. Each one is listed in the
`doyled-it-skills` marketplace as its own entry that points at the upstream repository
(no ref, no sha), so they follow upstream.

| Plugin | What it is | Upstream |
| --- | --- | --- |
| `claude-md-management` | Audit CLAUDE.md files and capture session learnings | anthropics/claude-plugins-official |
| `claude-security` | Scan code for vulnerabilities, triage findings, suggest patches (proprietary license) | anthropics/claude-plugins-official |
| `code-review` | Pull request review with multiple agents | anthropics/claude-plugins-official |
| `code-simplifier` | Agent that simplifies code while preserving behavior | anthropics/claude-plugins-official |
| `mcp-server-dev` | Skills for building MCP servers and MCP apps | anthropics/claude-plugins-official |
| `pyright-lsp` | Python language server plugin; needs `pyright-langserver` on PATH | anthropics/claude-plugins-official |
| `typescript-lsp` | TypeScript and JavaScript language server plugin; needs `typescript-language-server` and `typescript` installed globally (npm install -g typescript-language-server typescript) | anthropics/claude-plugins-official |
| `context7` | Documentation lookup MCP server (hosted, no local install) | anthropics/claude-plugins-official, external_plugins |
| `playwright` | Browser automation MCP server; needs Node and `npx` on PATH and downloads `@playwright/mcp@latest` on first start | anthropics/claude-plugins-official, external_plugins |

## Installing

On Claude Code, `claude plugin install workspace-skills@doyled-it-skills` installs all nine.

Codex ignores `dependencies`, so on Codex this plugin is an empty shell. Run
`node scripts/plugin-set.cjs workspace-skills` in the repository and `codex plugin add`
each printed id. Some of these plugins are written for Claude Code (the language
servers, `claude-security`) and may do nothing on Codex.

## Duplicates

The same plugin from two marketplaces installs twice. If you already have these from
`claude-plugins-official`, disable or uninstall those copies after installing this one,
or their skills and MCP servers load twice.
