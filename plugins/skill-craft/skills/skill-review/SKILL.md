---
name: skill-review
description: Use when reviewing an agent skill or plugin before release, merge or publication, including your own just-finished skill, someone else's pull request that adds or changes skills, or an installed skill that behaves oddly. Runs an independent review round. Load together with skill-craft when creating a skill.
---

# Skill review

The author is the worst reviewer of a skill: they read what they meant, not what is
written, and they know context the agent using it will not have. A review round gives the
skill to a reviewer with no authoring history and a fixed rubric.

## Run a round

1. **Gather the inputs.** The skill or plugin folder, the deterministic checker output
   (`node <skill-testing dir>/scripts/check-skill.cjs <dir> --house`), `claude plugin
   validate` output for plugins, and the evidence table from `skill-testing` (which
   checks ran, with what result, and which did not run).
2. **Dispatch a fresh reviewer.** Use the bundled `skill-reviewer` agent
   (`skill-craft:skill-reviewer` in Claude Code). Give it only the inputs above and the
   [rubric](references/rubric.md). Never give it the author's reasoning, your own verdict
   or "I think this is fine"; a reviewer handed a hypothesis tends to confirm it.
   When the bundled reviewer is unavailable, including on Codex, dispatch a
   fresh generic subagent with the same inputs and rubric. If no subagent tool
   is available, try a separate fresh session. If neither can run, do a separate
   self-review pass and disclose why.
3. **The reviewer works in two passes.**
   - Cold read: from each description alone, when would it load the skill and what would
     it expect to happen? Then read the body and list what is unclear, missing or
     contradictory for an agent that has only this text.
   - Rubric audit: every rubric item, with each finding given a severity (critical,
     major or minor),
     each with file, line, what is wrong and a suggested fix.
4. **Act on findings.** Verify each finding before changing anything; fix critical and
   major ones, re-run the tests that cover the changed parts, and update the evidence
   table.
5. **Re-review with a new reviewer** on the diff and the remaining findings, never the
   same reviewer, whose context now holds the first draft. Stop when a round returns no
   critical or major findings and the evidence table is complete. Cap the loop at three
   rounds; if it is still finding critical problems, the design needs rethinking, so
   take it back to the person.

## Report

Give the person: the reviewer's identity (fresh agent or self-review, and why), the
findings and what was done about each, the evidence table, and anything left open. Do not
self-approve and do not call a skill reviewed when only the checker ran.

## Reviewing someone else's pull request

Same round, with the pull request diff as an extra input and comments written for the
author: what is wrong, why it matters for an agent using the skill, and a concrete fix.
Distinguish problems the change introduces from problems that were already there.
