# Skill review rubric

Last reviewed: 2026-12-07. Tag every finding critical (the skill will misfire, mislead or
cause damage), major (it will underperform or confuse) or minor (polish).

## Contents

1. Need and vehicle
2. Selection
3. Fit to the failure
4. Economy
5. Structure
6. Scripts and packaging
7. Built-in review
8. Safety
9. Consistency and freshness
10. Evidence

## 1. Need and vehicle

- Is there evidence of a real failure this skill fixes (a baseline), or is it teaching
  the agent what it already does?
- Should any part be a hook, a test, a script, a repository instruction or an MCP server
  instead?

## 2. Selection

- Does the description open with when to use it, with concrete triggers, symptoms and
  the words a request would contain?
- Does it summarize the workflow (a defect: agents follow the summary)?
- Does it set tie-breaks against sibling skills? Would it load for the near misses in the
  selection matrix?
- Limits: 1,024 characters, no angle brackets, valid YAML, name matches the folder.

## 3. Fit to the failure

- Is the form right for the failure: prohibitions and rationalization counters for
  skipped rules, positive recipes or required template slots for shape problems,
  observable conditions for conditional behavior?
- Does the degree of freedom match the fragility: scripts and exact steps where things
  break, heuristics where judgment is needed?
- Are there nuance or exemption clauses that reopen negotiation?
- Does the person's explicit instruction still win?

## 4. Economy

- Does every paragraph earn its tokens? Flag content the agent would do anyway.
- Is there one good example rather than several weak ones, and one default rather than a
  menu?

## 5. Structure

- SKILL.md under 500 lines, critical rules near the top, references one level deep and
  linked with when to read them, tables of contents on references over 100 lines.
- Other skills referenced by name, never by path; a stated fallback when they are absent.

## 6. Scripts and packaging

- Scripts handle their own errors with actionable messages, avoid unexplained constants,
  declare dependencies, need no network at load, and have tests.
- The skill says whether to run or read each script.
- Plugins: version bumped, marketplace entry consistent, hooks fail open unless they guard
  safety, paths use the plugin or skill root variables, no secrets.

## 7. Built-in review

- Does the skill do big things, drive complex software, change external state or run long
  multi-step work? If so, it must tell the agent to have a fresh review subagent check the
  finished work, with a disclosed fallback when no subagent tool exists.

## 8. Safety

- Would anything the skill does surprise the person, given its description?
- Destructive or external actions are guarded; data stays in the person's scope.

## 9. Consistency and freshness

- One term per concept; numbers agree across files; README, manifest, marketplace and
  repository instructions match the skill.
- Volatile facts (versions, support, APIs) carry a "Last reviewed" date.

## 10. Evidence

- Which layers ran: deterministic, selection (and by which method), behavior with and
  without the skill, regression? Missing evidence for the skill's type is a finding, not
  a pass.
- Are claims honest about what ran? Description-only checks are not real-session
  results; deterministic checks are not behavior.
