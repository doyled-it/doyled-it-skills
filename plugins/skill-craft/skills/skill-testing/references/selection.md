# Selection tests

Last reviewed: 2026-12-07. `claude plugin eval` details change between Claude Code
releases; check `claude plugin eval --help` before writing cases.

## Writing the matrix

- About 20 requests: 8 to 10 should load the skill, 8 to 10 should not.
- Negatives must be near misses that share keywords (a CSV for a spreadsheet skill, a
  commit message for a prose skill), not obviously unrelated tasks.
- Tie-break rows for every sibling skill that competes for similar requests, with the
  expected winner, and rows where two skills should load together.
- "None" rows for nearby work no skill should claim.
- Realistic phrasing: paths, backstory, typos, short and long requests. Requests must be
  substantive; agents skip skills for one-step tasks they can do alone.
- Do not name the skill unless you are deliberately testing explicit requests.
- Hold some requests back: tune the description on part of the set and report results on
  the rest, so the description is not overfitted to its own test.

Write it as a table in the skill's evals file: request, expected skills, and a one-line
pass rule (expected skills load; nothing unrelated loads).

## Running it

1. **`claude plugin eval`.** Cases live in the plugin's `evals/` folder (or the folder
   the manifest names), one folder per request with `prompt.md` (the request as a person
   would type it) and `graders/*.md`. `claude plugin eval init` drafts a suite. Runs are
   isolated (no personal CLAUDE.md, memory or other plugins) and repeated three times by
   default. With the default no-plugin baseline arm, a `tool_used` grader on the Skill
   tool is reported only as an indicator, not scored; for selection runs use
   `--ablation none` so it counts, and check `claude plugin eval --help` for the grader
   fields your version supports for "must not load" rows (verified against Claude Code
   2.1.333). A prose table in a skill's evals file documents the matrix; runnable cases
   belong in `evals/`.
2. **Scripted real sessions.** `claude -p "<request>" --output-format stream-json` with the
   plugin loaded (`--plugin-dir`) and an isolated HOME, then detect the Skill tool call
   naming the skill. Count tool calls made before the skill loaded as premature action.
3. **Description-only.** Give a fresh agent only the realistic skill listing (the other
   installed skills too) and the requests, and ask which skills it would load. Label the
   result description-only: real sessions have other context and may answer directly.

Run each request three times where the method allows and report the load rate.

## Reading results

- A miss on a substantive request: add the missing trigger words or situation to the
  description.
- A false load on a near miss: add the boundary ("not for X; use Y") rather than removing
  triggers.
- Two skills loading where one should: sharpen both descriptions' tie-breaks.
- After any change, re-run the whole matrix, not just the failing row.
