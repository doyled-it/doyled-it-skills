---
name: skill-testing
description: Use when adding, running or reviewing tests and evals for an agent skill or plugin, including validating a skill's structure, checking that a skill loads for the right requests, comparing behavior with and without it, pressure-testing a discipline rule, or deciding what evidence a release needs. Load together with skill-craft when creating a skill.
---

# Skill testing

A skill is tested in layers, cheapest first. Each layer proves something different, and
none proves what a higher layer proves. Report exactly which layers ran.

## The layers

| Layer | Proves | Runs |
| --- | --- | --- |
| 1. Deterministic | Shape: frontmatter, limits, links, banned patterns, scripts work | Every change, no model calls |
| 2. Selection | The description loads the skill for the right requests and not for near misses | Every description change |
| 3. Behavior | The skill changes what the agent does, compared with a baseline | Before release; after behavior edits |
| 4. Regression | Earlier passes still pass after edits and model upgrades | After every behavior edit; on new models |

Minimum for any skill: layers 1 and 2, and at least three behavior scenarios written down
in an evals file under the skill's references folder, with pass and fail criteria. Run layer 3 for discipline,
pipeline, tool operation, file format and integration skills before release; for
reference, writing and design skills run at least one with-and-without comparison.

## Layer 1: deterministic

- Run the bundled checker: `node scripts/check-skill.cjs <skill-or-plugin-dir>` from this
  skill's folder (add `--house` for this library's style rules, `--json` for machines).
  It checks name, description limits, YAML pitfalls, body length, links one level deep,
  missing tables of contents and backslash paths. Exit 1 means fix before continuing.
- In a plugin, also run `claude plugin validate <dir> --strict` and record it in the
  evidence table.
- Put rules the agent depends on into the repository's own tests (for example a regex
  that the rule's sentence still exists), and test every bundled script like normal code.
- Passing this layer proves shape only.

## Layer 2: selection

See [selection](references/selection.md). Write about 20 requests: 8 to 10 that should
load the skill and 8 to 10 near-miss negatives that share its keywords, plus tie-break
cases against sibling skills and a few "none" rows. Include realistic detail (paths,
backstory, typos) and avoid naming the skill. Run them by the strongest method available:

1. `claude plugin eval` with a `tool_used` grader on the Skill tool (real sessions,
   isolated, three runs per case).
2. Scripted `claude -p` runs with stream-json output, detecting the Skill tool call.
3. A description-only check: a fresh agent given only the skill listing picks skills per
   request. Cheapest and weakest; label it as description-only.

## Layer 3: behavior

See [behavior](references/behavior.md).

- **Baseline first.** Run the scenario without the skill and record failures verbatim. If
  the baseline does not fail, there is nothing to fix.
- **Paired runs.** The same scenario with and without the skill (or old version versus
  new), at least three runs each; report k of n, not "passed".
- **Unbiased subjects.** The agent under test gets the task as real work, never the pass
  criteria, the graders or a hint that it is being tested.
- **Graders.** Prefer deterministic checks (files, commands, regexes); use a model judge
  only for judgment, with one dimension per rubric and an "unknown" option. Grade
  outcomes, plus order where order is the point.
- **Discipline skills:** pressure scenarios with three or more combined pressures; add a
  named counter for each new rationalization and re-run.

## Layer 4: regression

Re-run everything touching the changed section and the whole selection matrix after any
description change, since descriptions shift loading for siblings. Keep a copy of the old
version to compare against. Re-run on new model releases; graduate saturated scenarios to
the regression set and add harder ones.

## Evidence

Record a row per check and keep "not run" rows:

| Check | Layer | Method | Model | Runs (k of n) | With vs without | Verdict |
| --- | --- | --- | --- | --- | --- | --- |

Never claim fresh-agent behavior from deterministic or description-only checks, and never
claim a skill was invoked because its name appears in a plan.

Next, use `plugin-packaging` if the skill ships in a plugin, then use
`skill-review` with the verification evidence. For a standalone skill, go
straight to `skill-review`.
