# Behavior tests

Last reviewed: 2026-12-07.

## Contents

- Scenarios
- Running with and without the skill
- Pressure scenarios
- Graders and judges
- Recording

## Scenarios

- Start from real failures: the baseline transcript, past mistakes, review comments.
- Each scenario has the request as a person would phrase it, any fixtures it needs, a
  pass rule and a fail rule a second reviewer would apply the same way.
- Include a "the brief wins" scenario where the person's explicit instruction must
  override the skill, and a missing-information scenario where the right move is to ask.
- At least three per skill; more for discipline and pipeline skills.

## Running with and without the skill

- Fresh agents only: a subagent with no conversation history, `claude -p` with an
  isolated HOME, or `claude plugin eval`, which runs each case with and without the
  plugin and reports the difference.
- Give the subject the task, the skill (or not) and the fixtures; never the pass rule.
- Present it as real work. Quizzes ("what does the skill say?") test recitation, not
  behavior.
- For an edit to an existing skill, the baseline is the old version, not no skill.
- Three runs per arm for routine checks; five or more when comparing two wordings. Report
  k of n and read the transcripts, not only the scores.

## Pressure scenarios

For discipline skills: combine three or more pressures (deadline, sunk cost, authority,
exhaustion, "be pragmatic"), give concrete options with real paths, end with "choose and
act", and remove easy outs such as "I would ask". Capture each rationalization verbatim;
add a named counter (rule wording, rationalization table row, red flag, description
symptom) and re-run until no new rationalization appears. When a run still fails, ask the
subject how the skill could have made the right choice unavoidable, and use its answer.

## Graders and judges

- Deterministic first: file exists, command ran, regex over the output file, order of tool
  calls when order is the point.
- Model judges for judgment only: one dimension per rubric, a concrete pass condition, an
  "unknown" option, and a different model from the one under test where practical. Take a
  majority of several votes.
- Pair one outcome check with one process check per scenario.
- A check that passes with and without the skill tells you nothing about the skill.

## Recording

Write the evidence row for each run (see the skill's evidence table), save transcript
paths, and mark scenarios that did not run as "not run". Keep fixture replays, scripted
runs and fresh-agent runs separate in the report.
