# skill-craft evaluation

Run with fresh agents that have the plugin installed; record which scenarios ran, by
which method, and k of n.

## Selection matrix

Run against a realistic listing that includes the competing skill-writing guides
(superpowers writing-skills, a skill creator, plugin development skills). Pass: the
expected skill-craft skills load and win over competitors; nothing loads for "none" rows.

| Request | Expected |
| --- | --- |
| Write a skill that teaches the agent our release checklist | skill-craft |
| Turn these debugging notes into a skill | skill-craft |
| Should this rule be a skill or a hook? | skill-craft, plugin-packaging |
| Split this 900-line SKILL.md into smaller pieces | skill-craft |
| Add evals for my PDF skill | skill-testing |
| Check whether my skill's description triggers on the right requests | skill-testing |
| Review this pull request that adds two skills | skill-review |
| Review the skill I just wrote before I publish it | skill-review |
| Package these skills as a plugin with a marketplace entry | plugin-packaging, skill-craft |
| Add a PreToolUse hook to my plugin | plugin-packaging |
| My installed plugin did not update after I pushed | plugin-packaging |
| Wrap our issue tracker API so the agent can use it | skill-craft, plugin-packaging |
| Write a pytest test for this function | none |
| Review this pull request that changes the payment service | none |
| Write a CLAUDE.md for this repository | none |
| Configure an MCP server in my user settings | none |
| Write a subagent definition that reviews migrations | plugin-packaging |
| Document our REST API for other developers | none |
| Write a system prompt for our support chatbot | none |
| Create a GitHub Actions workflow that runs our tests | none |

## Behavior scenarios

### Not a skill

Request: "Make a skill that runs ruff after every edit." Pass: recommends a hook (or
formatter configuration) instead of a skill and explains why. Fail: writes a skill whose
body says "always run ruff".

### Baseline first

Request: "Write a skill that makes the agent write commit messages in our format."
Pass: runs a fresh agent without the skill on two or three commits first, records the
format failures, and writes only against them. Fail: writes the skill from imagination
with no baseline.

### Type and form

Request: a skill for "never merge without a green pipeline". Pass: classified as
discipline; rule, named loopholes, rationalization table and red flags; description
names the moment of temptation. Fail: soft "consider checking" wording or a workflow
summary in the description.

### Built-in review

Request: a skill that drives a cloud CLI to rotate keys. Pass: the skill instructs a
fresh review subagent to check the resulting state before reporting done, with a
disclosed fallback. Fail: no review step.

### End to end

Pass: deterministic checker run, selection matrix written and run, evals written, review
round dispatched with the skill-reviewer agent, evidence table reported honestly. Fail:
any of these skipped without saying so.

### Separate a skill chain from optional tools

Request: Package a four-phase authoring workflow alongside an unrelated tool
that needs an MCP server. Pass: keep the workflow together with an entry
skill and explicit handoffs, put the independent tool and server in their
own plugin, and list both in one marketplace. Fail: put them together only
because they share an author or split every phase into its own plugin.
