#!/bin/sh
# PreToolUse hook for the Agent tool. Denies a subagent whose model is on the
# blocked list (default: the Opus 5.5 and Fable tiers). Fails open: bad input,
# a missing node or any error exits 0 with no output.
# BUDGET_GUARD_BLOCKED_MODELS overrides the list (space separated, a trailing
# * makes an entry a prefix).
command -v node >/dev/null 2>&1 || exit 0
JS=$(cat <<'JS_END'
let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => { raw += c; });
process.stdin.on("end", () => {
  try {
    const model = JSON.parse(raw).tool_input.model;
    if (typeof model !== "string" || model === "") return;
    const m = model.toLowerCase();
    const env = process.env.BUDGET_GUARD_BLOCKED_MODELS;
    const list = env !== undefined && env.trim() !== ""
      ? env.toLowerCase().split(/\s+/).filter(Boolean)
      : ["opus", "fable", "claude-opus-5-5*", "claude-fable*"];
    const hit = list.some((e) => (e.endsWith("*") ? m.startsWith(e.slice(0, -1)) : m === e));
    if (!hit) return;
    const reason = "Blocked model \"" + model + "\" for a subagent. The Agent tool's opus alias is Opus 5.5, " +
      "reserved for level 1 orchestrators. Use sonnet or haiku. For an Opus 4.8 review, run " +
      "`claude -p --model claude-opus-4-8` (prompt on stdin) or an Orca worker with `--model claude-opus-4-8`.";
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
  } catch (e) { /* fail open */ }
});
JS_END
)
node -e "$JS" 2>/dev/null || true
exit 0
