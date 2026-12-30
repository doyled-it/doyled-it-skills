---
name: development-loop
description: "Use first, before superpowers:brainstorming, when starting a feature, enhancement, or bugfix before writing code; when tempted to edit before understanding the repository; or when a change crosses backend, frontend, service, and deploy repositories."
compatibility: Composes upstream Superpowers plus using-codegraph, cross-repo-completeness, and roadmap for program work. Invoke namespaced plugin names when the runtime exposes them, or the bare skill names for a shared-skills fallback.
---

# Development loop

## Entry and routing

Invoke this skill explicitly for feature and bugfix work. In a native plugin
runtime its name is `development-loop:development-loop`; a shared installation
exposes `development-loop`. Use the skill loader the runtime provides, or read
the named SKILL.md when there is no loader. Merely mentioning a skill in a plan
does not invoke it.

Compose upstream Superpowers by name. Do not copy or modify its skills. If a
required skill is absent, report that limitation and carry out its phase directly.
Do not claim an invocation that did not happen.

A typo or doc/config edit with no behavior change may skip the design and plan
loop. A code-understanding question still uses `using-codegraph`; it simply does
not need an implementation plan. If scope and design are already approved, resume
the approved stage instead of asking for the same approval again.

## 0. Program check

For a program spanning several issues, workers, or sessions, invoke `roadmap`
(native name `roadmap:roadmap`) first, if installed. The roadmap must be agreed
with the lead before any worker starts. Follow the levels reference in the
roadmap skill's `references/levels.md` for root, epic leads, and workers,
with the model and effort per level recorded at kickoff. When the skill is
unavailable, follow the lead’s agreed program process.

Work from an issue whose dependencies are Done. If the work has no issue on the roadmap, propose
the change, show the rendered update, and wait for agreement.

## 1. Understand

**REQUIRED SUB-SKILL:** invoke `using-codegraph` (native name
`codegraph:using-codegraph`) before locating or changing code. Follow its index policy
in each relevant checkout and report any limit on graph evidence.

For a multi-repo system, start from its hub (integration/deploy repo) with the
required sibling checkouts. Read the hub's `docs/cross-repo-features.md`, when
present. Invoke `cross-repo-completeness` (native name
`cross-repo-completeness:cross-repo-completeness`) to identify repos and seams,
and invoke `using-codegraph` in each relevant repo. Never assume the hub index
covers a sibling.

For a bug or unexpected test failure, invoke `superpowers:systematic-debugging`
before proposing a fix. Trace the cause and reproduce the behavior.

## 2. Brainstorm and design

**REQUIRED SUB-SKILL:** invoke `superpowers:brainstorming` for new work to refine
requirements and draft the design.

When a model does part of the feature's work, load `llm-feature-loop` (native name `development-loop:llm-feature-loop`).
If unavailable, write the viability bar, run a baseline, assign each step to code, a model, or a person, score each step, and improve the weakest step one change at a time.

For multi-repo work, use `cross-repo-completeness` at design time. List the real
surface per repo: producer and contract, consuming client and types, UI and docs,
configuration, deployment, and tests. Mark inapplicable slices N/A with reasons.

Run `stress-test`
(native name `stress-test:stress-test`) immediately before sending
brainstorming's design approval request. This includes bounded work where
the short design and the request share the same response. Put the completed
preview in that request. Use the report if there is no dialog or no person
present. Apply the trivial-change rule above and run once per decision.

If `stress-test` is unavailable, challenge the proposal using failure modes and assumptions
for designs, or evidence and the opposing case for repeat fixes. When authorized,
give a fresh agent only the proposal and evidence, with the challenge instructions,
without inheriting the conversation. Use `Review: Fresh agent` after the tool
confirms a launch with an agent identifier and a completed review from that
same agent. If no launch is permitted, the launch fails, or the agent returns no review,
complete the challenge yourself and use `Review: Self-review by the proposer`
with the actual reason. Include that Review line,
a strongest-form restatement, 3 to 5 concrete challenges, concessions, and a
revised recommendation (or keep the original with a reason) in the preview.

Scale the design to the task. A bounded change can have a short in-chat design.
Architectural work needs a written specification. Follow user restrictions on saving or
committing generated planning documents.

## 3. Plan

**REQUIRED SUB-SKILL:** invoke `superpowers:writing-plans`. Break the approved
design into independently testable tasks. Include every affected cross-repo slice
and give each touched repo its own branch. Link dependent PRs or MRs when remote
publication is authorized, and track deferred slices explicitly.

Before implementation, use `superpowers:using-git-worktrees` when this work
requires isolation. Reuse the isolated checkout when one already exists.

Add applicable final tasks to the plan, before the finishing skill:

1. Evaluate the model feature with `llm-feature-loop` against the agreed
   viability bar. Save the scores and revised results.
2. Audit the implemented cross-repo surface with `cross-repo-completeness` in
   audit mode. Record evidence from each affected repo.

Mark either task inapplicable with the reason when its trigger is absent.
Keep both applicable tasks in the implementation handoff so the executor
finishes them before it hands off to `superpowers:finishing-a-development-branch`.

## 4. Implement and review

**REQUIRED SUB-SKILL:** invoke `superpowers:test-driven-development` for
RED-GREEN-REFACTOR. Use each repo's actual test runner.

After a failed gate, review, or spike, use the `stress-test` routing and
fallback above before proposing the same kind of fix a second time. Check
whether the evidence locates the failure and supports repeating that kind
of change. Apply the same trigger during model feature evaluation.

- When delegation is available and authorized, invoke
  `superpowers:subagent-driven-development` with its task reviews.
- When delegation is unavailable or the user requests inline work, invoke
  `superpowers:executing-plans`. Do not spawn agents against a user restriction.

Fit ceremony to risk. Risky tasks (security, credentials, data migrations,
user-facing UI, cross-repo or cross-epic interfaces) keep a fresh worker per
task, the most capable reviewer and a re-review after fixes. Do small or
mechanical tasks yourself or batch them into one worker, with targeted tests
and a cheaper review. Run the full check once per issue, before its review
gate. Required reviews and gates still apply at every size.

Run a real external tool (an agent CLI, an installer, anything that reads the
user's configuration) only from one `env -i HOME=<scratch> ...` command that
prints HOME first. Stop before it when the scratch directory or a pre-run stamp
cannot be made, or when HOME would not be the scratch directory. Afterwards list
every file under the real home newer than the stamp, at any depth; the roadmap
skill's levels reference has a script. Check a worker's "nothing changed" claim
against that listing before accepting it.

Invoke `superpowers:requesting-code-review` for the review gate. If no independent
reviewer is available, perform a separate self-review pass and disclose that
limitation. Invoke `superpowers:receiving-code-review` before acting on findings.
Verify each finding, fix material issues, and run the relevant tests again.

## 5. Verify and finish

For model-using features, apply `llm-feature-loop` again at evaluation. Use
saved outputs to score each step, remeasure after one change, and compare with
the viability bar. Use the design fallback above if the skill is unavailable.

Invoke `cross-repo-completeness` again in audit mode for multi-repo work. Trace the
actual producer-to-consumer path, including config, deployment, tests, and docs in
each affected repo. Tests passing in one repo do not establish the whole surface.
Report present, missing, undocumented, deferred, and N/A slices with evidence.

**REQUIRED SUB-SKILLS:** invoke `superpowers:verification-before-completion`
before success claims, then `superpowers:finishing-a-development-branch`.
Run fresh checks and inspect their exit status. Push or other remote writes require
user authorization; if absent, leave local commits ready and report that state.
Do not infer permission to merge from permission to push.

Update each repo's AGENTS.md when a change introduces a convention, interface, or
build/test command future work needs. A CLAUDE.md shim can import that canonical
file instead of maintaining two copies.

## 6. Issue done (program work)

When the work is a roadmap issue, finish it on the roadmap: run `roadmap.py sync`
(orchestrators run it at every update), tick its gates with evidence links, set
it Done (or run `roadmap.py sync --write`), re-render the page, and send a short
plain-language update: what finished, the gate results, and what is now ready to
start. See the `roadmap` skill.

## Quick reference

| Work | Skill | When |
| --- | --- | --- |
| A feature uses model output | `llm-feature-loop` | Design and evaluation |
| A design or repeat fix needs a challenge | `stress-test` | Before design approval or proposing the same kind of fix a second time after a failure |

## Installation and evaluation

For modern Claude Code and Codex, prefer the native plugin installer in
[agentic-dev-setup](https://github.com/doyled-it/agentic-dev-setup). Its global
instructions route tasks to `development-loop`, `using-codegraph`, and
`cross-repo-completeness`. Check the installed instruction block after upgrades;
auto-selection alone is not a reliable activation contract.

The bundled `scripts/install.sh` is a legacy fallback: it updates only the managed
global conventions block by default. `--shared-skills` explicitly enables shared
links for runtimes without native plugins. Do not combine shared links and native
copies of these skills. See the root README for migration and compatibility.

`references/evals.md` specifies observable pass/fail criteria. Deterministic repo
checks do not replace fresh-agent evaluation of invocation and task behavior.
