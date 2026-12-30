---
name: skill-craft
description: Use when creating, editing, splitting or restructuring an agent skill (a SKILL.md and its references or scripts) or a plugin for Claude Code or Codex, when turning notes, a checklist or a workflow into a skill, when giving an agent a reusable way to use an API, service or tool, or when deciding whether something should be a skill, hook, script or MCP server. Start here for skill and plugin authoring, in place of other skill-writing guides; it routes to skill-testing, skill-review and plugin-packaging.
---

# Skill craft

A skill is instructions plus resources an agent loads on demand. The agent already writes
well-formed skill files, so the value here is the discipline around them: building only
what fixes an observed failure, shaping it to that failure, proving it works, and getting
an independent review. Work through the steps below in order; each ends with something
you can show.

## 1. Is a skill the right tool?

Pick the lightest vehicle that holds:

| Need | Use |
| --- | --- |
| Judgment, procedure or knowledge applied on demand | A skill |
| A rule that must hold every time, without the agent choosing | A hook (deterministic, fails open unless it guards safety) |
| A convention for one repository | A line in its AGENTS.md or CLAUDE.md |
| A check a regex, schema or test can enforce | A script or test, not prose |
| Deterministic computation, rendering or validation | A bundled script the skill runs |
| Live access to an external system or a stateful tool | An MCP server, plus a skill that teaches its use |
| A context-heavy side task returning a summary | A subagent |
| Something the person starts by typing a command | A skill with model invocation turned off (`disable-model-invocation`, Claude Code only) |

Details and trade-offs: load `plugin-packaging`. Do not write a skill for a one-off, for
practice the agent already follows, or to restate documentation it already knows.

### Pick the skill, plugin, and marketplace boundaries

- Give each skill one job. Its description says when to load it.
- A plugin is what installs together. Keep a chain in one plugin when its skills
  serve the same workflow. Choose an entry skill and end each phase with an
  explicit “Next, use X” handoff where another skill takes over.
- Use a marketplace as one catalog of separately installable plugins. Keep hooks
  and MCP servers with the features that need them.
- Declare a dependency when directing the agent to use another plugin’s skill.
  If that would create a cycle, make the handoff conditional with “if installed.”

## 2. Classify the skill by the failure it prevents

Ask: what goes wrong without this skill? The answer picks the type, and the type decides
structure, freedom and tests. Read the matching reference before writing.

| Without the skill, the agent... | Type | Reference |
| --- | --- | --- |
| Knows the rule but skips it under pressure | Discipline | [type-discipline](references/type-discipline.md) |
| Mis-sequences a multi-step flow or loses state between steps | Pipeline or meta | [type-pipeline](references/type-pipeline.md) |
| Misuses a CLI, app or API | Tool operation | [type-tool-operation](references/type-tool-operation.md) |
| Corrupts or mis-renders a file format | File format | [type-file-format](references/type-file-format.md) |
| Lacks facts, conventions or schemas | Reference | [type-reference](references/type-reference.md) |
| Writes generic or wrong-shaped prose | Writing | [type-writing](references/type-writing.md) |
| Cites badly, or reviews without independence | Research and review | [type-research-review](references/type-research-review.md) |
| Produces generic visuals or UX | Design | [type-design](references/type-design.md) |
| Damages or misroutes data in an external service | Integration | [type-integration](references/type-integration.md) |

A skill can have a primary and a secondary type (a test-first workflow is discipline and
pipeline); follow the primary type's structure and borrow the secondary's tests.

## 3. Baseline first

Before writing the body, run a fresh agent (a subagent or `claude -p` with no knowledge of
the skill) on two or three realistic tasks the skill should change, and record what it
does wrong, verbatim. If the baseline already behaves, stop: there is nothing to fix.
Write the skill only against observed failures. Load `skill-testing` for how to run this
so the agent is not biased.

## 4. Write the description

The agent chooses skills from names and descriptions alone; the body is invisible until
then. See [descriptions](references/descriptions.md). In short:

- Open with "Use when" and the situations, symptoms and words a request would contain,
  including requests that do not name the domain.
- Add tie-breaks against sibling skills ("for X use Y instead").
- Never summarize the workflow; agents follow the summary and skip the body.
- Stay under 1,024 characters (Claude Code truncates listings at 1,536 including
  `when_to_use`); no angle brackets; quote it if it contains ": ".
- Name the skill for what it does, lowercase with hyphens, unique enough to stand alone
  without a plugin prefix (Codex can show bare names).

## 5. Write the body

Match the form to the failure (from the type reference):

- **Skipped rules:** state the rule, close loopholes by name, add a rationalization table
  (excuse and reality, from the baseline) and a red-flags list.
- **Wrong-shaped output:** give a positive recipe or a template with required slots, not a
  list of prohibitions; prohibitions backfire on shape problems.
- **Conditional behavior:** a condition on something observable, not a rule plus
  exemptions.

Then keep it lean. See [structure](references/structure.md):

- Under 500 lines; critical rules and gotchas near the top (after compaction only the
  first part of a loaded skill may survive).
- Detail in references one level deep, each linked with when to read it; tables of
  contents on references over 100 lines.
- Scripts for anything fragile or repeated; say whether to run or read each.
- One good example over several weak ones; one default with one escape hatch, not a menu.
- No time-sensitive facts without a "Last reviewed" date; one term per concept.
- Reference other skills by name with "load X" (never by file path or force-load link).

## 6. Build in a review of the work, where it matters

A skill that does big things, drives complex software, changes external state, or runs
long multi-step work must tell the agent using it to dispatch a fresh review subagent of
the finished work before reporting it done: the subagent gets only the result, the
requirements and the evidence, never the author's reasoning, and reports findings with
severity. Say what happens when no subagent tool exists (a separate self-review pass,
disclosed as such). Small reference and writing skills usually do not need this.

## 7. Test it

Load `skill-testing`. The floor for every skill: the deterministic checker
(`node <skill-testing dir>/scripts/check-skill.cjs <skill-or-plugin> --house` in this
library), a selection matrix of about 20 requests with near-miss negatives, and behavior
scenarios with pass and fail criteria in an evals file under the skill's references
folder. Run the behavior
scenarios with and without the skill for discipline, pipeline, tool, file-format and
integration skills. Report which checks actually ran.

## 8. Package it

If it ships in a plugin, or needs hooks, scripts, a `bin/` command or an MCP server, load
`plugin-packaging`. Bump the plugin version on every change, or installed copies never
update.

## 9. Review it

Load `skill-review` and dispatch the `skill-reviewer` agent (`skill-craft:skill-reviewer`
in Claude Code) on the finished skill or plugin with the evidence table. If that agent is
not installed, dispatch any fresh subagent with the `skill-review` rubric and the same
inputs; only when no subagent can run at all, do a separate self-review pass and disclose
it. The review applies to whatever you built in place of a skill too (a hook, a script, an
MCP server). Fix the findings, re-run the affected tests, and send the diff to a new
reviewer. Do not self-approve.

## References

- [descriptions](references/descriptions.md): writing descriptions that load at the right time.
- [structure](references/structure.md): layout, length, progressive disclosure, scripts, portability.
- Type references: linked in the table in step 2.
- [NOTICE](references/NOTICE.md): the work this plugin builds on.
