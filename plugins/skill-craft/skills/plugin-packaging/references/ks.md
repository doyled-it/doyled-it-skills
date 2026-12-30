# Knacksack authoring

In a repository authored with Knacksack, use each plugin’s `ks.toml` as the
source for `[package]` metadata. The marketplace root’s `ks.toml` lists the
plugins and pins external Git entries with `rev`. Keep native metadata that
Knacksack does not own, such as Claude dependency overrides, in the native
metadata fields.

1. Declare a powers table for each hook and MCP server. Grant only the file
   paths, environment variables, executable programs, and hosts the part
   needs. Exercise it with representative inputs in an isolated home.
2. Run `ks version` to bump each changed plugin above the published and cached
   versions. From a marketplace root, select the package with `--plugin`.
3. Run `ks marketplace build` to regenerate the catalog and the generated portions
   of the plugin manifests. Never hand-edit generated `plugin.json` fields.
4. Run `ks check` from the marketplace root, review the generated diff, and run
   the repository and runtime checks. Exercise the part in its sandbox to
   confirm its declared powers cover the workflow.

## Hook powers example

Find the hook in its source manifest. Form its ID from the path relative to
the plugin root, the event in snake case, and the zero-based group and hook
indexes. For the first hook in the first `PreToolUse` group in
`hooks/hooks.json`, the ID is `hooks/hooks.json:pre_tool_use:0:0`.

```toml
[hooks."hooks/hooks.json:pre_tool_use:0:0"]
fs.read = ["./"]
fs.write = []
net = []
env = []
exec = ["node"]
```
