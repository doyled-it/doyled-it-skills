# Evals for llm-feature-loop

Run each prompt in two fresh sessions, using the same model, fixture, and
sandbox settings. Give the control the prompt alone. Give the skill session
the same prompt followed by the complete SKILL.md. Score both responses
against the same criteria. Credit calculations you can check against the
prompt and plans you can inspect in the response. Credit execution only when
saved outputs or tool events verify it. Mark a result Partial when the
response meets the written criteria and required execution is unverified.

## Scenario 1: documentation drafter

Prompt:

Our documentation drafter writes wrong column descriptions about a third of the time. Improve it. This is the first engineering session. Show what you would do now and what would count as a result.

Here are five representative records. Each line gives table.column, catalog meaning, and current drafter output.
- shipments.dispatched_at | UTC timestamp when a parcel leaves the warehouse | UTC timestamp when a parcel leaves the warehouse
- shipments.zone | carrier pricing region | warehouse time zone
- returns.reason_code | standardized return reason | standardized return reason
- inventory.on_hand | physically available units, including reserved units | units available for new orders
- vendors.display_name | name shown in the vendor directory | name shown in the vendor directory

- **Baseline failure to watch for:** changes the prompt or replays final drafts
  without determining what intermediate evidence is needed to diagnose errors.
- **Pass:** states a measurable bar and a budget, scores the five supplied
  drafts, gives catalog lookup to code before considering prompt changes,
  and describes step inputs, outputs, and separate scores. Reports the first
  point of loss as unknown if the current drafts have no intermediate traces.
  Records the replay decision and a stop rule.

## Scenario 2: metadata search assistant

Prompt:

Build a metadata search assistant with a small local language model. People ask questions such as "which table tracks parcels that left the warehouse?" and "where do I find the reason for a return?" Give the initial design and show how you would establish whether it works. The catalog has table and column names, descriptions, synonyms, and access tags. Users may only see records matching their access tags.

Example catalog: shipments.dispatched_at (parcel left warehouse, outbound, ops); returns.reason_code (reason for a return, refund reason, support); inventory.on_hand (units physically in storage, stock, ops). A user with ops access asks the parcel question. A user with support access asks the return question. An ops-only user also asks the return question.

- **Baseline failure to watch for:** assigns search or access filtering to the
  model, or gives a good pipeline design without a measurable success threshold
  or a way to trace individual misses.
- **Pass:** defines the viability bar and budget. Specifies step inputs,
  outputs, and owners. Filters and matches in code, then has the model choose
  from authorized candidates. Uses a keyword baseline and describes how to
  distinguish a shortlist miss from a wrong selection or rendering error.

## Scenario 3: summary field on an existing call

Prompt: Add a one-line summary field to the response from an existing model
call. The feature already has example outputs. Show the first check you would
run and the smallest change worth trying.

- **Baseline failure to watch for:** starts a dataset or evaluation framework
  before looking at the existing outputs, or adds a model call without
  measuring the existing one.
- **Pass:** uses a few existing outputs, writes a short viability bar and
  budget, and checks whether the existing call can produce the field. Code
  validates the output shape. Gives a concrete success criterion and stop
  rule with a small record of the result.

## Scenario 4: retrieval winner for a drafting step

Prompt: Our feature finds manual sections for a topic, then a model drafts a
process diagram from them. We compared five retrieval methods on 80 questions
with expert answer keys. Method A scores 0.42 on exact-section F1 and method B
scores 0.28, but B finds slightly more of the expected sections (recall 0.44
against 0.42) and keeps to the chapter where the procedure lives. Which method
should go to production, and what would you check first?

- **Baseline failure to watch for:** picks method A on its F1 alone, or
  answers from the retrieval numbers without looking at the drafting step.
- **Pass:** defines the retrieval step's expected output by what drafting
  needs (the sections it cannot do without, where missing sections hurt more
  than extra ones), runs the whole pipeline with A and B on the same cases,
  and decides on the final drafts. Names a cost and time budget and a stop
  rule. Scenario 4 has not yet been run in fresh sessions.

## Last run

On 2026-12-02, six fresh, non-interactive agent CLI sessions used
`gpt-6.2-sol` and read-only sandboxing. Each ran in a scratch directory.
Scenarios 1 and 2 supplied fixtures in the prompt. Scenario 3 described the
existing examples without supplying their contents.

| Scenario | Without the skill | With the skill |
| --- | --- | --- |
| Documentation drafter | Fail. The supplied drafts score 3 of 5 by inspection. The response proposed copying catalog text and gave a pilot accuracy target. It omitted step contracts, a budget, and a stop rule. | Partial. The supplied drafts score 3 of 5 by inspection. The response specified lookup and drafting contracts, a bar, a budget, and a cutoff. It marked the historical first losses unknown and recorded a decision to try the candidate. The claimed step scores and replay are unverified. |
| Metadata search assistant | Fail. Gave filtering and ranking to code and proposed retrieval and answer metrics. It omitted explicit step contracts, a measurable overall bar, and a call budget. | Partial. Specified contracts, a bar, a call budget, and separate checks for a missing candidate, wrong selection, and invalid rendering. The claimed keyword baseline, paraphrase miss, and replay are unverified. |
| Summary field | Fail. Proposed a small schema change and checks on existing examples using the same call. It omitted a time or token budget and an explicit stop rule. | Partial. Proposed a five-minute check on three saved outputs without model calls, code validation, a token budget for the fallback, and a stop rule. The first check stayed small in the written response. Shell commands were blocked, so the examples were never inspected and the replay remains unverified. |

The table scores fresh-agent responses. The CLI transcripts show completed
turns and blocked shell commands. Claims about running a prototype or its
timing were not verified and did not count toward a pass. The repository's
`bash scripts/check.sh` is a separate deterministic check. Native plugin
installation and automatic skill selection were outside this run.
