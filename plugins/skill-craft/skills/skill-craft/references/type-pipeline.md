# Pipeline and meta skills

A pipeline skill sequences phases, other skills or subagents; it owns state between steps
and has gates. Meta skills (skills that build skills, plans or roadmaps) have the same
shape.

Examples: subagent-driven development, a program roadmap, deep research with dispatched
researchers, a skill creator.

## Structure

- A numbered process with explicit gates and the artifact each phase must produce.
- A thin SKILL.md that routes to references per phase or per role.
- Subagent briefs as separate template files with placeholders the dispatcher fills.
- A deterministic script for bookkeeping (state, validation, rendering) so the agent does
  not hand-maintain JSON or tables.
- State kept in files in a known location, never only in the conversation, so work
  survives context compaction and handoff.
- Terminal handoffs that name the next skill ("then load X and no other").
- What each level owns, decides alone and escalates, when several agents take part.
- A built-in review: a fresh subagent reviews the finished work against the requirements
  before the pipeline reports done.

## Failure modes

- The coordinator does the work itself and floods its own context.
- Phases skipped because the description summarized them.
- Unbounded fan-out or retries.
- State lost on compaction; subagents given too little context to act.
- Claims of completion with no evidence of the side effects.

## Testing

- Unit tests for the scripts (schema validation, rendering, state transitions).
- Fresh-session runs that check side effects and artifacts, not prose: files written,
  commands run, gates respected ("no worker starts before agreement").
- Order assertions where order is the point (a plan exists before code).
- Report which runs were fresh-session and which were scripted replays.

## Freedom

Low to medium: order, gates and hand-off artifacts are fixed; work inside each phase is
free.
