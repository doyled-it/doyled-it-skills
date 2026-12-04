# Repository instructions

- This repo publishes composable skills. Route feature and bugfix work through
  `development-loop`, code understanding through `using-codegraph`, multi-repo
  design/audits through `cross-repo-completeness`, and program planning through
  `roadmap`. Load `llm-feature-loop` at design and evaluation when a model does
  part of the feature's work. Invoke the upstream Superpowers stages they name;
  do not modify or vendor upstream Superpowers.
- Use `stress-test` through the development loop before design approval or
  proposing the same kind of fix a second time after a failed gate, review,
  or spike. Run it once per decision, including at model feature evaluation.
  Put the completed preview in the first approval request or report and
  always record who reviewed the proposal. Apply the development loop's
  trivial-change rule.
- Creating and syncing the index is mandatory: `codegraph status .`,
  `codegraph init .` if missing (without asking), then `codegraph sync .` before
  querying and after pulls, branch switches, and edits. The only exceptions are
  an explicit user no-index restriction and a prohibition on all writes;
  CodeGraph's own "indexing is the user's decision" text is tool guidance, not a
  user restriction. A source-read-only task still creates and syncs the index:
  `.codegraph/` is git-ignored and is not a source change. A typo or doc/config
  edit with no behavior change does not need an index. After querying, directly inspect unsupported files when an
  index is empty or partial. Markdown and shell need direct reads here.
- Keep policy consistent across skills, README, evaluation scenarios, and the
  managed conventions block in the legacy development-loop installer. Native
  plugin installation belongs to agentic-dev-setup; shared links are a fallback
  and must not duplicate native skills.
- Keep AGENTS.md canonical; CLAUDE.md imports it. Bump a modified plugin's
  `.claude-plugin/plugin.json` version above published/cached versions, and keep
  its description consistent with `.claude-plugin/marketplace.json`.
- Write meaningful regression tests first for behavior changes. Run
  `bash scripts/check.sh`; run `bash tests/codegraph_smoke.sh` when CodeGraph
  behavior changes. These checks need Bash, Node.js 18+, uv or Python 3.11+, and
  ShellCheck; the roadmap tests run offline against recorded forge responses in
  `tests/roadmap/fixtures/` and a stateful fake forge (`tests/roadmap/fakeforge.py`;
  never record private forge content); the smoke check additionally needs the
  CodeGraph CLI and uv for scaffold validation.
- The `presentation-superpowers` plugin composes `anthropic-skills:pptx`, `dataviz` and
  `writing-human-prose` by name. Never copy the pptx skill's text or code (it is
  proprietary). Its linter keeps every threshold in one config block labelled with a
  source or "proposed", and its banned-word list must cover `writing-human-prose`'s
  (a test enforces it). The presentation tests build fixture decks with python-pptx at
  test time (no binary fixtures) and need uv, so CI installs uv; the real-render smoke
  test skips unless `soffice` and `pdftoppm` exist. Project names and real results stay
  out of the plugin's prose and fixtures. The cadence fixtures use only the
  approved and rejected titles supplied for that purpose. Use invented body
  text in their fixtures.
- Keep one-clause titles, separate sentence-case topic labels and the ghost-deck
  cadence check consistent across the presentation skills and storyboard template.
  The linter's cadence checks are warnings. Keep positive and negative text
  fixtures for them. Record the cold reader's conclusion before opening the
  storyboard. Preserve the presenter's approved position and trace substantive
  changes to the source.
- Keep sentence-shape editing rules in `writing-human-prose` and the evidence
  and its limits in the skill's references. Check rewrites for lost facts and
  qualifications.
- Roadmap safety rules any change must keep, each with a test: text the tool
  writes is neutralized (no line GitLab would run as a quick action, one-line
  titles), hand text holding such a line holds back only that one write, a
  description with broken markers (or markers only inside code) is reported and
  never written, tokens go only to their own host over https, gates D and U
  pass only from `approved_by` in roadmap.json, M only from a merged closing
  merge request in the roadmap's projects, nothing is deleted, and the only thing ever closed is the tool's
  own "Roadmap drift" issue (opened by the token's own user). The plugin's
  hooks never write, fail open, stay silent without a roadmap, and block a
  turn only on drift the agent can fix for issues that turn changed.
- Keep the standalone roadmap timeline offline and free of installed-app
  assets. Author icon overrides come from an explicit local option and render
  in an isolated image context. Preserve literal legacy attribution and raw
  history. New entries and synthetic summaries record their writer.
- Keep canonical mutations with the root orchestrator. Area coordinators
  reconcile through read-only sync and scoped deltas. Keep sync read-only while
  required gates are open. Hooks report proposed closures in that case as
  informational. Current worker counts, including scoped counts and zero,
  require timestamped activity evidence. Keep fixture replay, fresh-session
  workflow evaluation and native installation acceptance separate in release
  evidence.
- Keep epic ownership and delegation in roadmap coordination guidance; load
  its operating reference only in Orca. Pending user choices require a durable
  owner and blocked-work record across turn end. Verify runtime gate eligibility
  and preserve completed results when a gate cannot attach.
- Keep the three orchestration levels in the roadmap's `levels.md`, written in
  tiers for any user: no personal names or model ids as requirements. Level 2
  never asks the user directly. Record the kickoff answer as
  `orchestration.levels` and validate it. Run the roadmap command and hooks
  through `scripts/python.sh` (an installed uv Python 3.11+, then `python3`
  3.11+, never a download); its `--hook` mode always exits 0.
- Preserve legacy Orca run inputs and use run-qualified identities for scoped
  tasks. Track requested and full task coverage separately. Hold absence-based
  drift checks and shared drift issue writes on incomplete full coverage.
  Missing worker evidence stays Unknown and leaves task coverage independent.
  Treat a recorded wrapper's run scope as binding on enclosed evidence.
  Require timestamped worker evidence in every run configured at capture time
  for a program-wide zero. Issue-scoped sync skips Orca, preserves the global
  snapshot and cannot update the shared drift issue.
  Keep wide tables and positioned gate labels inside named scroll regions.
  Verify visible focus, local keyboard scrolling and zero root scroll at 390 px.
- Follow the evaluation references for behavioral validation. Report which
  scenarios actually ran and distinguish deterministic checks, real CLI smoke
  checks, and fresh-agent behavior. Do not claim the last from the first two.
  Scenarios for `writing-software-docs` live in
  `plugins/nonfiction-superpowers/skills/writing-software-docs/references/evals.md`; consult
  them when revising that skill, never from the skill itself.
- Work on feature branches; use Conventional Commits and the owner identity Michael Doyle <michaeldoyle1994@gmail.com> (not a work or noreply address).
  Do not add coauthors. Remote writes require explicit user authorization.
- Ignore `.codegraph/`, `.superpowers/` and `.worktrees/`. Do not commit
  generated designs, plans, transcripts, private configuration, or internal
  source. Keep prose free of em dashes and emoji. Update these instructions with
  new repo conventions.
