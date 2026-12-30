# Knacksack authoring

In a repository authored with Knacksack, use each plugin’s `ks.toml` as the
source for `[package]` metadata. The marketplace root’s `ks.toml` lists the
plugins and pins external Git entries with `rev`. Keep native metadata that
Knacksack does not own, such as Claude dependency overrides, in the native
metadata fields.

1. Declare a powers table for each hook and MCP server. Use the part name from
   `ks check`, and grant only the file paths, environment variables, executable
   programs, and hosts it needs. Exercise those parts with representative inputs
   in an isolated home.
2. Run `ks version` to bump each changed plugin above the published and cached
   versions. From a marketplace root, select the package with `--plugin`.
3. Run `ks marketplace build` to regenerate the catalog and the generated portions
   of the plugin manifests. Never hand-edit generated `plugin.json` fields.
4. Run `ks check` from the marketplace root, review the generated diff, and run
   the repository and runtime checks. Exercise the part in its sandbox to
   confirm its declared powers cover the workflow.
