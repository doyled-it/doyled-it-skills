# doyled-it skills

A Claude Code marketplace of personal skills. The skills follow the Agent Skills open standard
(agentskills.io), so the same `SKILL.md` runs in Claude Code, Codex, and opencode.

## Writing

### nonfiction-superpowers

One process for writing nonfiction, with a skill for each type of writing that plugs into it.

Start with **writing-nonfiction** for reports, essays, articles and posts.
For software documentation (docs pages, READMEs, guides, reference, changelogs, release notes),
start with **writing-software-docs**.

The process: agree on a brief, outline, gather evidence, rebuild the outline around the evidence,
have a fresh agent attack the outline, draft, review the sections, then review the whole document.
Reports run all of it. Essays and articles run a shorter version, and short pieces shorter still.

Shared skills:

- **writing-nonfiction**: the entry point. Picks the type and size and runs the process.
- **planning-nonfiction**: the brief, the requirements and the outline.
- **gathering-evidence**: research, the evidence file, citations and `evidence.cjs`, a script
  that finds numbers with no evidence, outline points with no support and requirements nobody
  covered (Node.js 18 or later).
- **writing-human-prose**: sentence craft and the single edit pass.
- **reviewing-nonfiction**: briefs for independent reviews of the outline, the sections, the whole
  document and software docs.

Type skills:

- **writing-technical-reports**: sponsor, client and management reports. Summaries, findings,
  constraints, recommendations, limits and Word accessibility checks.
- **writing-software-docs**: docs organized by reader need with the Diataxis framework. Keeps its
  own process: a placement plan first, one type per page and visible markers for gaps.
- **writing-essays**: essays, arguments, narrative history and cultural archives.
- **writing-web-articles**: posts, explainers, data stories and guides. Ledes, scannability and
  honest charts.

For an interactive data-story site, run `writing-nonfiction` for the research and words and
`superpowers` for the build if installed, with one brief.

### presentation-superpowers

Build PowerPoint decks for non-specialists. Start with **building-presentations**
to capture the audience and decision, get storyboard approval, and verify the
finished deck. Use **designing-slides** to shape the evidence, claim titles, and
speaker notes. **reviewing-presentations** checks what a cold reader takes away
and traces slide numbers to their sources.

The workflow uses the pptx skill if installed and falls back to python-pptx.
The linter checks titles, density, notes, sources, and repeated phrasing.
LibreOffice and Poppler render the deck for slide-by-slide inspection.

## Development

The **development-loop** skill coordinates feature work with the upstream
Superpowers skills and the companion skills described below.

### development-loop

A disciplined loop for any feature or bugfix, single-repo or multi-repo: understand (codegraph) ->
brainstorm and design -> plan -> implement with TDD -> finish and verify the whole surface. It
does not fork the superpowers skills, it sequences them (so their updates flow through) and adds
two always-on habits plain prompting drops: ground understanding in codegraph, and verify a
change's full cross-repo surface. Invoke **development-loop** explicitly; it routes code
understanding to **using-codegraph**, multi-repo design and finish to
**cross-repo-completeness**, and the implementation stages to upstream Superpowers.
It includes inline execution when delegation is unavailable or prohibited.
When a model does part of the feature's work, it uses **llm-feature-loop**
at design and evaluation.
It calls **stress-test** before design approval and before proposing the
same kind of fix a second time after a failed gate, review, or spike.
Its effort rule is to fit ceremony to risk: security, credentials, data migrations, user-facing UI
and cross-repo or cross-epic interfaces keep fresh workers and the most capable
reviewer, small or mechanical tasks are done by the lead or batched with targeted
tests and a cheaper review, and the full check runs once per issue. Program work
goes through **roadmap** and its levels reference (root, epic leads, workers). A
real external tool runs only from one `env -i HOME=<scratch> ...` command that
refuses to start without a real scratch HOME, and a worker's "nothing changed"
claim is checked against a listing of newer files at any depth before it is
accepted.

### codegraph

Creating and syncing the CodeGraph index is mandatory: run `codegraph status .`,
`codegraph init .` if missing (without asking), then `codegraph sync .` before querying.
The only exceptions are an explicit user no-index restriction and a prohibition on all
writes; CodeGraph's own "indexing is the user's decision" text is tool guidance, not a
user restriction. A source-read-only task still creates and syncs the index: `.codegraph/`
is git-ignored and is not a source change. A typo or doc/config edit with no behavior
change does not need an index. Prepare each relevant sibling repo and worktree separately, verify the
project binding, and re-sync after pulls, branch switches, and edits. An index can be
empty or partial for unsupported file types; after querying, use direct inspection of
unsupported source and report the coverage limit. Never invent graph results.
Invoke **using-codegraph** for this sequence, including code-understanding questions.

### llm-feature-loop

A second skill in the **development-loop** plugin (native name
`development-loop:llm-feature-loop`); there is no separate plugin to install.
Build or improve a feature that relies on a language model, such as a search
assistant or a drafter that uses catalog data. Set a viability bar, run a quick
baseline, and assign steps to code, a model, or a person. Score the saved
outputs to find the first point of loss, then change the weakest step.
Keep step contracts, round scores, and a tried-it log together in the
project's working notes.

### stress-test

Give a fresh agent the proposal and its evidence before a design goes for
approval or a failed attempt leads to the same kind of fix again. The
challenger returns the strongest concrete challenges and a recommendation
for the approval dialog or report. Use it on request for other proposals.
The preview names the reviewer and gives the reason when the proposer self-reviews.
The automatic triggers follow the development loop's trivial-change rule.

### skill-craft

Create, test, review and package agent skills and plugins. Start with **skill-craft**: it
decides whether a skill is the right tool at all (or a hook, a script, an MCP server, a
subagent or a line in AGENTS.md), classifies the skill by the failure it prevents (nine
types, from discipline rules to integrations, each with its own structure and tests),
runs a baseline before writing, and writes descriptions that load at the right time.
Three companion skills cover the rest:

- **skill-testing**: deterministic checks (a bundled `check-skill.cjs` validator),
  selection matrices with near-miss negatives, behavior tests with and without the skill,
  pressure scenarios and honest evidence tables.
- **skill-review**: an independent review round by the bundled `skill-reviewer` agent,
  with a rubric, severity-tagged findings and a fresh reviewer per round.
- **plugin-packaging**: components, versions and caches, hooks, bundled software, MCP
  servers and Codex portability.

Skills that do big things or drive complex software must build in a fresh review subagent
of their own work. It is meant to replace superpowers `writing-skills`, Anthropic's
`skill-creator` and `plugin-dev` as this library's skill-authoring guidance (credited in its
NOTICE); its evals record how well its descriptions win against them.

### cross-repo-completeness

Map and verify a change's full surface across a multi-repo system, so it does not ship wired in
one repo and missing in the others (the API contract, client + types, UI, config, deploy, and
docs per repo). Two modes: **setup** (scaffold a project's seam map + per-repo pointers + MR
checklist, partly scripted) and **audit** (read each repo for a named change, walk the
end-to-end seam, report present/missing/undocumented slices). Pairs with the **codegraph** skill
as its per-repo engine.

### roadmap

<!-- diataxis: explanation -->

For program work (several issues, workers or sessions toward one goal): keep one roadmap agreed
with the program lead and work only from it. `roadmap.json` is the source of truth; the forge
tracks the work for the team and Orca runs it. One standard-library Python 3.11+ command
(`scripts/roadmap.py`) validates the roadmap (schema, dependency loops, dangling dependencies,
and the glossary: never "milestone", no codes like T1.1), renders it as one page (epic lanes,
issue boxes with status and gates, dependency arrows, a "right now" panel, issue tables and the
timeline, in light and dark mode), publishes an agreed version to GitLab, GitHub or Forgejo
(Codeberg) as a dry run by default, and syncs read-only to report drift: open issues the roadmap
does not list, merge requests and Orca tasks with no roadmap issue, and issues with nothing
behind them. Each epic description gets a generated section with a Mermaid flowchart and a
status table; `epic-preview` shows it locally first. Enforcement comes in three layers: merge
request templates, a `check-mr` CI job and a scheduled pipeline that keeps one "Roadmap drift"
issue current (the only thing the tool ever closes); Claude Code hooks that run a read-only sync
after a merge and block a turn that leaves drift the agent can fix on work it changed (Codex gets
a notifier); and the rule that orchestrators run sync at every update. **development-loop** calls it at step 0
(program check) and step 6 (issue done). The forge mapping, including why Forgejo epics are
parent issues rather than Projects, is in the skill's `references/forges.md`.

The roadmap skill guides authors to group related events under short outcome
titles. The standalone renderer displays the supplied titles, nested events and
writer labels. It works offline with built-in geometric marks, and
`--author-icon-dir` opts into local SVG overlays. A roadmap can record shared
ownership and coordinator hierarchy. Sync reads configured Orca runs and
reports task coverage and timestamped worker activity. The skill covers
root-only canonical writes, area deltas, and preview reuse in Orca. Its
[branch map guide](plugins/roadmap/skills/roadmap/references/branch-map.md) and
template show how active, superseded, and proposed branches relate. See the
[command reference](plugins/roadmap/skills/roadmap/references/commands.md) and
[coordination guide](plugins/roadmap/skills/roadmap/references/coordination.md).

A program runs in three levels: the root session the user talks to, one epic
lead per active epic, and the workers each lead starts. The
[levels guide](plugins/roadmap/skills/roadmap/references/levels.md) says what
each level owns, decides alone and escalates, how it runs in Orca, and which
decisions reach the user. At kickoff, root asks for the model and effort per
level and the parallel epic cap, and records the answer in `roadmap.json` as
`orchestration.levels` for every later session. The command and hooks run
through `scripts/python.sh`: a Python 3.11 or newer that uv already has,
otherwise `python3` only when it is 3.11 or newer (macOS ships 3.9). It never
downloads Python.

Source checks, fresh-session workflow evaluation and native installation
acceptance each need their own evidence. Fresh-session and per-account host
acceptance for this workflow remain pending.

## Design

### interface-craft

Researched UX and UI guidance, split by surface so the right guidance loads for what
you are building. Start with **interface-craft**: it sets the design process (plan,
review against generic defaults, build, critique from screenshots), the quality floor
(accessibility, speed, states, never losing input), the visual system (tokens, OKLCH
color, type, spacing, radius, elevation, dark mode) and modern CSS with a support
rule. It hands off to four surface skills that each carry their own patterns and
gotchas:

- **web-app-ui**: apps, internal tools, dashboards, forms, tables, settings, navigation.
- **landing-page-ui**: marketing, landing, product and project pages.
- **streamlit-ui**: Streamlit and other Python web UIs (NiceGUI, Gradio, Dash, Panel, Reflex).
- **cli-ux**: command-line tools, installers, setup wizards, prompts and TUIs.

Each surface skill repeats a short core of the process so it still works when loaded
alone. It adapts Anthropic's frontend-design skill (Apache 2.0, notice included) and
is meant to replace it: install this plugin and disable or uninstall `frontend-design`.

## Fabrication

### printable-parts

Functional checks for 3D-printed parts, layered on
[text-to-cad](https://github.com/earthtojake/text-to-cad) and composed by skill name,
never vendored. The text-to-cad DFM check validates walls, overhangs, and supports;
it deliberately does not check function. That gap shipped real defects: an inverted
countersink so a screw head could not seat, and a clip slot cut to 22 mm when its
parameters asked for 27. Both passed a file-format test and a DFM check.

**printable-parts** makes every functional feature a number checked on the exported
mesh itself. Start with the **printable-parts** skill; it composes text-to-cad's
`cad` and `print3d` skills in order. Its workflow:

0. A prior-art search (MakerWorld, Printables, Thingiverse) before modeling, with the
   decision (use as is, remix, or design new) recorded with links and licenses.
1. A measurable intent list per part, written before modeling and kept beside the model.
   Whenever the part touches a device, a reference model of that device (a five-tier
   source order) and an assembly fit check come before modeling too.
2. Model with the `cad` skill.
3. Export, then check every intent on the exported STL or 3MF (not just the model
   code), plus the cad printing DFM check. A failed intent loops back to modeling.
4. A stale-file guard: the expected dimensions come from the parameters, the measured
   ones from the mesh, so a parameter changed without a re-export fails in CI.
5. Snapshots plus a cross-section through every hole, slot, and pocket, for a person
   with no CAD software.
6. A test-fit coupon: a small, fast print of just the critical fit.
7. A print sheet: orientation, filament, Bambu Lab profile, what to measure off the plate.
8. A reviewer re-runs the checks and opens the cross-sections.

Deterministic work lives in bundled standard-library scripts (`stl_measure.py`,
`check_part.py`) that run in any repo's CI with `uv run` or `python3`.

The ordering is enforced in three layers: the skill as the soft entry point, a Claude
Code PreToolUse hook (`guard-printable-mesh.js`) that gates mesh export on an intent
file whose prior-art and reference-hardware records are complete, and slicing or
sending on a passing check record whose hash matches the mesh, and
the checks in the host repo's CI. The hook is Claude Code only; the hard per-command
gate is unavailable on Codex, opencode, and other runtimes, which get the soft layer
and the CI layer. The hook fails open on any error, never wedging an unrelated session.

## Orca maintenance

The opt-in **orca-housekeeping** plugin provides two skills.
**orca-worktree-cleanup** previews finished worktrees and asks for confirmation
before removing them. **orca-orchestrator-handoff** moves long-running Orca
orchestrators to fresh sessions and checks when a handoff is due. The handoff
requires Claude Code.

## Tabletop

### dungeon-master-loop

A superpowers-style loop for running D&D 5e (2024) as a Dungeon Master. World-building
and session prep are two disciplines that feed each other: the world sets the initial
conditions, prep turns the current world state into a session that is fun to run, and what
happens at the table feeds back into the world. Most DM advice covers one step in
isolation. This plugin makes the loop explicit and passes named artifacts between the
steps, the way development-loop composes its phases.

Start with the **dungeon-master-loop** skill. It is the orchestrator: it defines the
artifact contract (setting canon, the Front, faction clocks, secrets and clues, hooks, the
party roster, the session plan, encounters, statblocks, the mini inventory, the print
manifest, and the session recap) and routes to nine sub-skills in a gated, two-pass order:

- **worldbuilding-initial-conditions**: set the world, the central pressure (the Front),
  the landing position, the cast, factions, and a pantheon, so play unfolds without a
  scripted plot. Carries a cited story-model reference (railroad versus sandbox).
- **session-zero**: safety tools and the bonds and wants that seed the world.
- **party-composition**: capture the roster and derive the encounter baseline, tactical
  gaps, and spotlight needs that everything downstream reads.
- **session-prep**: the Lazy Dungeon Master eight steps, plus non-combat (social,
  exploration, puzzle) challenge design, into a runnable session plan.
- **encounter-design**: planned fights tuned to party size and makeup with the 2024 XP
  budget, made interesting with objective, terrain, tactics, and pacing.
- **improvised-combat**: a fast path for a fight with no prep, reusing the combat core and
  preferring minis you own.
- **custom-monsters**: homebrew and reskinned statblocks for 5e 2024, with edition-labeled
  build math (the 2024 DMG has no create-a-monster table).
- **printable-minis-and-terrain**: tie prep to 3D printing on a Bambu Lab X2D, with a
  multi-session print lookahead, an owned-mini inventory, and proxy rules.
- **advancing-the-world**: after the session, capture the recap, write prep and table
  inventions into canon, tick clocks, roll secrets forward, and grow the Front.

The rules and research are system-agnostic methodology. A thin vault-binding reference maps
every artifact 1:1 to an example Obsidian vault layout. The suite ships as one plugin, so
install it project-scoped to keep the D&D skills out of unrelated sessions:

```bash
# run inside your D&D workspace (an Obsidian vault, a notes folder, or any repo)
claude plugin install dungeon-master-loop@doyled-it-skills --scope project
```

## Workspace tools

Install the workspace tools you need as individual entries. All seven come from
`anthropics/claude-plugins-official`: `claude-md-management`, `claude-security`,
`code-review`, `code-simplifier`, `mcp-server-dev`, `pyright-lsp`, and
`typescript-lsp`. Put `pyright-langserver` or `typescript-language-server` on
PATH before using the corresponding LSP plugin. For Codex, pass the desired
names to `scripts/plugin-set.cjs`.

If you installed the former `workspace-skills` bundle, uninstall
`workspace-skills@doyled-it-skills`. Then install each of the seven plugins you
still want by name so it stays installed when you prune unused dependencies.
For example, in Claude Code:

```
/plugin uninstall workspace-skills@doyled-it-skills
/plugin install claude-md-management@doyled-it-skills
```

### model-guard

An opt-in PreToolUse hook for Claude Code's `Agent` tool. It blocks `opus`,
`fable`, and matching model IDs by default. Set
`BUDGET_GUARD_BLOCKED_MODELS` to a space-separated list to replace the defaults.
Use `*` at the end of an entry to match a prefix. The hook requires Node.js,
works only in Claude Code, and fails open.

## Install with native plugins

For modern Claude Code and Codex, prefer
[agentic-dev-setup](https://github.com/doyled-it/agentic-dev-setup). It installs this
marketplace, upstream Superpowers, CodeGraph, and canonical global instructions. Use
its core install by default; its extended plugin set is optional. It does not crawl
unrelated workspaces. The agent closes index gaps in relevant repos during actual work.

For manual Claude Code installation, add this marketplace and install what you want.
Each plugin declares the plugins it needs as `dependencies`, and Claude Code installs
them with it:

```
/plugin marketplace add doyled-it/doyled-it-skills
/plugin install development-loop@doyled-it-skills
/plugin install roadmap@doyled-it-skills
/plugin install nonfiction-superpowers@doyled-it-skills
/plugin install presentation-superpowers@doyled-it-skills
/plugin install printable-parts@doyled-it-skills
/plugin install interface-craft@doyled-it-skills
/plugin install skill-craft@doyled-it-skills
/plugin install claude-md-management@doyled-it-skills
```

`development-loop` also brings `superpowers`, `codegraph`, `cross-repo-completeness`
and `stress-test`; `roadmap` brings `development-loop` and `interface-craft`;
`printable-parts` brings `text-to-cad`. The marketplace re-exports each upstream plugin at a pinned commit. To update a
pin, use `git ls-remote <upstream-url> HEAD`, review the upstream changes, update
`rev` in the root `ks.toml`, and regenerate the catalogs with `ks marketplace build`.
Run `ks check` and `bash scripts/check.sh`, then open a PR with the new commit and
check results. Claude Code updates a dependency through its own marketplace entry,
so enable marketplace auto-update to receive pins after they land. Because the same plugin reached through two marketplaces installs twice,
remove `superpowers@superpowers-marketplace` and other copies from other marketplaces
when you switch.

Codex ignores `dependencies`. Print the set to install there with
`node scripts/plugin-set.cjs [--json] [plugin ...]` (dependencies first, as
`name@doyled-it-skills` ids) and run `codex plugin add <id>` for each. Claude Code
reserves names that start with `claude-`, so `claude plugin validate --strict` reports
the re-export entries `claude-md-management` and `claude-security`; installing them
works, and `tests/validate_marketplace.sh` allows exactly those two.

The **dungeon-master-loop** plugin installs project-scoped instead (see Tabletop above),
so its ten D&D skills load only in your game workspace, not in every session.

Installing plugins exposes skills. Explicitly load the matching skill; mentioning a
name in a plan is not an invocation. Native names are
`development-loop:development-loop`, `codegraph:using-codegraph`,
`cross-repo-completeness:cross-repo-completeness`, `development-loop:llm-feature-loop`,
`stress-test:stress-test`, `roadmap:roadmap`, `interface-craft:interface-craft` (with
`interface-craft:web-app-ui`, `interface-craft:landing-page-ui`,
`interface-craft:streamlit-ui` and `interface-craft:cli-ux`), and `skill-craft:skill-craft`
(with `skill-craft:skill-testing`, `skill-craft:skill-review` and
`skill-craft:plugin-packaging`). Shared fallback installs expose
the bare skill names. Use the runtime's skill loader, or read the SKILL.md when no
loader exists. Report unavailable skills and carry out the phase directly.

The development loop names each Superpowers stage: `superpowers:brainstorming`,
`superpowers:writing-plans`, `superpowers:test-driven-development`, and
`superpowers:subagent-driven-development` (or `superpowers:executing-plans` inline).
It also routes diagnosis, requesting/receiving review, verification before completion,
and branch finishing. Remote writes still require user authorization.

### Legacy shared-skills fallback

For a runtime without native plugin support that discovers `~/.agents/skills`, the
legacy fallback creates shared links. It refuses installation when `claude` or
`codex` on PATH supports native plugins because shared skills could appear beside
native copies. Use one installation method for each skill across runtimes that
share discovery paths. Do not hide a runtime from detection to bypass this guard.

```bash
bash scripts/install-skills.sh             # fallback links into ~/.agents/skills
bash scripts/install-skills.sh --copy      # fallback for filesystems without links
```

This does not install upstream Superpowers; install it using the fallback runtime's
supported method. Existing manual directories and foreign symlinks are preserved.
Copies are not refreshed on re-run. Links point to this checkout and require it to
stay in place. Old absolute `~/.claude/skills` links owned by this checkout are
removed when fallback installation runs; directories and foreign links are kept.

The development-loop legacy entry point updates only its managed conventions block
by default. It no longer installs native plugins, shared links, or the CodeGraph
CLI automatically, and it does not upgrade CodeGraph or register every detected
agent. Use the native setup for CLI installation and targeted registration.
For a shared-only runtime, install `@colbymchenry/codegraph` with npm and follow
`using-codegraph` for telemetry and registration. The former wrapper's
`--skip-codegraph` and `--keep-codegraph-telemetry` flags are retired; the native
setup has its own `--skip-codegraph` option and disables telemetry by default.

```bash
bash plugins/development-loop/skills/development-loop/scripts/install.sh
bash plugins/development-loop/skills/development-loop/scripts/install.sh --print-only
bash plugins/development-loop/skills/development-loop/scripts/install.sh --global-file "$HOME/.codex/AGENTS.md"
bash plugins/development-loop/skills/development-loop/scripts/install.sh --shared-skills
```

`--shared-skills` explicitly opts into the guarded fallback. Updates preserve text
outside the managed block and replace both historical manager labels. Malformed
markers fail without changing the file. `--print-only` has no installation side
effects. The legacy block is distinct from the setup repo's canonical instruction
block: review and remove the old managed block when migrating to that setup.

Before switching to native plugins, inspect `~/.agents/skills` and
`~/.claude/skills`. Remove only links/copies you recognize as these skills after
checking their targets or contents. Never delete manual skills or foreign links.
The native setup does not automatically clean historical fallback installations.
Refresh marketplaces and the changed plugins after publication, then restart
the runtime to load their new versions. This branch is not installed by a remote
marketplace command until it is published; test a local plugin path for local edits.

## Validation

Run `bash scripts/check.sh` with Bash, Node.js 18+, uv or Python 3.11+, and ShellCheck
installed. It checks policy conflicts, plugin metadata, installer behavior in
disposable homes, plugin dependencies (`tests/deps.test.cjs`, marketplace validation and a
disposable-home install), the roadmap command against recorded forge responses, syntax,
and shell lint. No actual plugin installation or account configuration
is performed against your own accounts. `tests/deps_install_test.sh` installs the real
manifests into a disposable `HOME` with local stand-ins for the upstream sources.

Run `bash tests/codegraph_smoke.sh` with CodeGraph and uv installed for real CLI
fixtures: cold and stale indexes, a hub with sibling indexes, an unsupported-only
repo, and scaffold idempotence. All generated files stay in an ignored temporary
directory in this repo. The fixture checks verify commands and artifacts; they do
not prove that a fresh agent selects or invokes a skill correctly.

Run `bash tests/deps_smoke.sh` (network) to install every plugin from the real upstream
sources on Claude Code and Codex in a disposable home, `--check-upstream` to compare
upstream plugin names and skill lists with `tests/fixtures/dependency-policy.json`, and
`--bad-path` to see what a broken upstream path does.

Behavioral evaluation instructions are in each development skill's
`references/evals.md`. Record loader events or SKILL.md reads, commands, exit
status, actual symbol evidence, and user restrictions. Do not count a skill name
echoed in prose as a successful invocation or fabricate a fresh-agent run.

## Layout

```
.claude-plugin/marketplace.json
plugins/<plugin>/.claude-plugin/plugin.json
plugins/<plugin>/skills/<skill>/SKILL.md
scripts/install-skills.sh
```

## License

This repository is licensed under the GNU Affero General Public License v3.0 with the Commons
Clause condition prepended (see the `LICENSE` file). It is non-commercial, copyleft, and
source-available: you may read, run, modify, and share it, and any derivative you distribute must
stay under the same terms, but you may not sell it or offer it as a paid hosted service. The
Commons Clause makes it deliberately not OSI open source, because an OSI license cannot forbid
commercial use. Where a plugin's `plugin.json` sets `"license": "SEE LICENSE IN LICENSE"` it points to a copy of these terms in that plugin.
