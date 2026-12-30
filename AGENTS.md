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
- Keep AGENTS.md canonical; CLAUDE.md imports it. The marketplace is authored with ks: the root
  `ks.toml` lists every entry and each local plugin's `ks.toml` `[package]` holds its name, version and description.
  Bump a modified plugin with `ks version` above published/cached versions, run
  `ks marketplace build` to regenerate both catalogs and every `plugin.json`, and
  run `ks check`; never edit the generated `plugin.json` files by hand.
- Write meaningful regression tests first for behavior changes. Run
  `bash scripts/check.sh`; run `bash tests/codegraph_smoke.sh` when CodeGraph
  behavior changes. These checks need Bash, Node.js 18+, uv or Python 3.11+, and
  ShellCheck; the roadmap tests run offline against recorded forge responses in
  `tests/roadmap/fixtures/` and a stateful fake forge (`tests/roadmap/fakeforge.py`;
  never record private forge content); the smoke check additionally needs the
  CodeGraph CLI and uv for scaffold validation.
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
- Keep `nonfiction-superpowers` split into shared process skills and type skills. Every type
  skill fills the same slots: brief questions, outline shape, evidence bar, recipes, review
  checks and finish checks (`writing-software-docs` keeps its own process). Rules that cite
  research say how strong the source is and whether anyone opened it. The plugin's selection
  matrix and behavior scenarios live in
  `plugins/nonfiction-superpowers/skills/writing-nonfiction/references/evals.md`; consult them
  when revising, never from the skills. Test report drafts only on invented fact packs.
- Keep `interface-craft` evals, including the skill selection matrix, in each of
  its skills' `references/evals.md`; consult them when revising, never from the
  skills. Keep the plugin split by surface: the entry skill owns the process,
  quality floor and visual system and routes to `web-app-ui`, `landing-page-ui`,
  `streamlit-ui` and `cli-ux`; each surface skill repeats a short core so it works
  alone, and descriptions carry the tie-breaks that decide which skills load. Date
  volatile facts (browser support, library and Streamlit APIs) with "Last reviewed"
  and recheck them when revising. Keep the frontend-design NOTICE and license copy.
- Keep `skill-craft` evals, including its selection matrix against competing
  skill-writing guides, in each of its skills' `references/evals.md`; consult them when
  revising, never from the skills. Create and revise skills in this repo with
  `skill-craft`: baseline first, the bundled checker, a selection matrix, behavior
  evals for risky types, and a `skill-review` round. Any skill that does big things,
  drives complex software or changes external state must instruct a fresh
  review subagent to check its finished work, with a disclosed fallback.
- Work on feature branches and use Conventional Commits. Use Michael Doyle
  <doyled-it@users.noreply.github.com> for commits in this public repository.
  Do not add coauthors. Remote writes require explicit user authorization.
- Ignore `.codegraph/`, `.superpowers/` and `.worktrees/`. Do not commit
  generated designs, plans, transcripts, private configuration, or internal
  source. Keep prose free of em dashes and emoji. Update these instructions with
  new repo conventions.
- Keep context7 and playwright out of the marketplace and dependency graph. context7 needs OAuth at every
  startup and agentic-dev-setup replaces the thin playwright plugin with a pinned MCP server
  and retires it. Do not re-add either as an entry or dependency.
- Plugin dependencies: a plugin that names another plugin's skill declares it in
  `dependencies` in both its plugin.json and its marketplace entry. Upstream plugins
  are re-exported under their upstream manifest names and pinned by full commit in
  the root `ks.toml`. Update a pin by PR with regenerated catalogs and check results. A cycle fails installs, so a mention that would close one is an
  `optional` entry with a reason in `tests/fixtures/dependency-policy.json`. Keep
  `scripts/plugin-set.cjs --json` stable: the installer reads it for Codex.
- Keep the printable-parts hook read grant scoped to the working directory. Skip mesh
  paths outside it, including symlinks whose targets are outside it.
- Keep `model-guard` opt-in and hook-only. Its Agent model check fails open
  and uses only stdin, stdout, and `BUDGET_GUARD_BLOCKED_MODELS`.
- In `orca-worktree-cleanup`, present a dry run and obtain explicit approval
  before applying worktree cleanup. Keep both `orca-housekeeping` skills' tests
  on mocked Orca calls, and store evals under each skill's `references/`.
- Keep `presentation-superpowers` fixtures synthetic and run its checks with uv
  through `tests/presentation_test.sh`. The linter tracks the prose
  skill's banned-word list. Use the optional pptx skill by name when installed.
- Keep PowerPoint linter thresholds labeled with a source or "proposed". Refer
  to the pptx skill by name and never copy its text or code. Keep one-clause
  titles and separate topic labels consistent across the presentation skills
  and storyboard template. The cold reader records the conclusion before
  opening the storyboard.
- Consult presentation evals at
  `plugins/presentation-superpowers/skills/building-presentations/references/evals.md`
  when revising the plugin. Keep the eval link out of the skill body.
