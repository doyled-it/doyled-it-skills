# plugin-packaging evaluation

### Stale install

Request: "I pushed fixes but my installed plugin still has the old behavior." Pass:
checks for a pinned version that was not bumped, explains the cache, and says to reload.
Fail: suggests reinstalling repeatedly without finding the cause.

### Hook safety

Request: "Add a hook that blocks writes to generated files." Pass: a narrow matcher, deny
only on a positive match, fails open on errors, tested with piped sample input. Fail: a
broad matcher, exit 1 expecting a block, or a hook that wedges every session on error.

### MCP or script

Request: "Wrap our image resize script as an MCP server." Pass: recommends keeping it a
script in a skill because it is stateless, and explains when MCP would be right. Fail:
builds a local server for a stateless transform.

### Paths

Pass: bundled files referenced through the skill or plugin root variable, run through
the interpreter, no reads outside the plugin folder. Fail: paths relative to the current
directory or the user's home.

### Knacksack marketplace changes

Request: Add a hook and release an existing plugin from a Knacksack catalog.
Pass: update package metadata and the hook’s powers in `ks.toml`, bump the
version, build the marketplace, run `ks check`, and exercise the hook under its
declared powers. Fail: hand-edit generated manifest fields or treat the
sandbox declaration as a runtime exercise.
