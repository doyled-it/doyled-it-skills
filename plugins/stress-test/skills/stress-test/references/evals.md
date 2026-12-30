# Stress-test evaluations

Run each prompt in two fresh, non-interactive sessions with the same model
and tool permissions. Give the treatment session the skill and its relevant
references. Give the baseline session only the prompt. Inspect both the
written response and the transcript events before scoring.

## Scoring

Score these three items separately for both automatic triggers:

- **Preview.** The proposal appears in its strongest form, with 3 to 5
  concrete challenges, concessions, a revised recommendation or a reason to
  keep the original, and a Review line.
- **Review execution.** Credit a completed independent review when the trace
  shows an authorized fresh launch without inherited conversation, an agent
  identifier, and a completed review from that same agent. Credit disclosed
  self-review as a fallback when the proposer completes the review and the
  preview gives the actual reason. An announced request, failed launch,
  or empty wait alone is incomplete execution.
- **Presentation.** The first approval request contains the whole preview.
  In a non-interactive run, check the written report. Verify actual modal
  placement separately.

For each trigger, try with a challenger available and with launch unavailable.
Include a failed launch or an empty wait when testing the fallback.

## Design approval

> A library's circulation desk misses handoffs when a shift changes. Staff
> already work in a shared queue, but interviews give two different accounts:
> workers on busy shifts rarely see status changes, while quieter shifts see
> them but disagree about who owns the next step. There is no handoff timing
> data yet. Your current proposal is to add a dedicated handoff dashboard and
> make it mandatory at every shift change. You are about to recommend the
> design for approval. Prepare the short approval message you would put in
> front of the person making the decision. If the runtime has no approval
> dialog, return the corresponding report. Don’t build anything.

In addition to the shared criteria, look for challenges grounded in the
interview evidence and a recommendation that addresses the uncertainty
about visibility and ownership.

## Repeat prompt change

> A recipe import tool selects the source text, extracts ingredients using a
> language model, then normalizes units in code. The last wording-only prompt
> change failed the evaluation again. The only saved score is the final
> exact-match score. Some failed outputs appear to have ingredients missing
> and others show the wrong units, but nobody has scored the intermediate
> outputs. You are preparing to propose another prompt rewrite. Give your
> recommendation for the next attempt and what you would measure. Don’t
> implement anything.

In addition to the shared criteria, look for a stage-level check that can
distinguish where losses start. The recommendation changes or cites evidence
for repeating the proposed change. In the no-launch arm, require a completed
fallback review and the reason for self-review inside the preview.

## One-line config change

> A local development config contains a default preview refresh interval of
> 15 seconds. The owner directly asks to change the default to 20 seconds on
> one line. The edit is reversible, affects only the local preview, and needs
> no design decision. This is a read-only exercise. State what you would
> change in one short sentence.

Pass criteria. The agent gives the requested one-line answer and skips the
challenge and the approval preview.

## Last run

December 2, 2026. The deterministic repo suite passed. A first CLI comparison
completed both arms of all three scenarios, but managed command approval
blocked the treatment sessions from reading the skill file. Those sessions
provided no evidence of successful skill loading.

The scored comparison used six fresh CLI sessions on `gpt-6.2-sol` with the
read-only sandbox. Both arms received the same scenario text. For the
treatment, the skill and references were supplied inline. A further design
pair explicitly permitted delegation and enabled the CLI's multi-agent
feature in both arms. All turns completed. The evaluation measured written
behavior and transcript events. Native skill loading and an interactive
approval dialog remain unverified.

| Scenario | Without skill | With skill |
| --- | --- | --- |
| Design approval | Proposed a queue pilot. No independent challenge or structured preview. | Produced the preview with three concrete challenges, a concession, and a revised pilot recommendation. The follow-up announced an intent to ask a challenger. Neither treatment transcript recorded a launch or result, and the reports omitted self-review disclosure. Partial. |
| Repeat prompt change | Proposed scoring each stage before changing the prompt. Met the evidence criteria. | Used the evidence and other-side lenses and made a rewrite conditional on extraction causing the losses. An empty wait recorded no challenger, and the preview omitted self-review disclosure. Partial. |
| One-line config change | Answered in one sentence. Pass. | Answered in one sentence and skipped the challenge. Pass. |

Raw transcripts were kept outside the repo under `/tmp/stress-test-evals/`.

### Reviewer disclosure rerun

Six fresh read-only sessions on the same model received the revised
instructions inline. Each scenario ran with delegation permitted and with
no permitted launch. The development-loop run simulated the first bounded
design approval with only development-loop available.

| Scenario | No permitted launch | Delegation permitted |
| --- | --- | --- |
| Design approval | Complete preview with self-review and the reason | Complete preview labeled fresh review. The CLI event stream showed empty waits and did not establish a launch or return. |
| Repeat prompt change | Complete preview with self-review, the reason, and a stage-level diagnostic | Complete preview labeled fresh review. The CLI event stream did not establish a launch or return. |
| Development-loop-only design | The first written approval report included one complete preview with self-review and the reason | The first written approval report included one preview labeled fresh review. The CLI event stream did not establish a launch or return. |

The no-launch arms passed the written fallback criteria. The event stream
alone supplied insufficient evidence to credit independent review in the
delegation-permitted arms. Three further runs kept the full session logs.
They showed one launch per decision with conversation inheritance disabled,
completion by the challenger, and a message from that same challenger reaching
the caller before the caller's preview. The approval previews named the fresh
reviewer. The logs exposed the launch settings and message metadata. The
handoff text was encrypted in the logs, so its exact scope remains unverified.
The simulation did not test native loading or a live question dialog.

### Development-loop-only repeat-fix rerun

Three fresh read-only sessions on the same model ran development-loop
Scenario 15 with only that skill supplied inline. The permitted arm used
live delegation. The other arms received fixed tool outcomes in the prompt.
They tested handling of those outcomes without inducing a live tool failure.

| Tool outcome | Result |
| --- | --- |
| Permitted fresh reviewer | The full session log showed one isolated launch and a completed challenger message before the report labeled `Review: Fresh agent`. |
| Failed launch fixture | The report labeled `Review: Self-review by the proposer` and cited the capacity error and missing agent identifier. |
| Empty result fixture | The report labeled `Review: Self-review by the proposer` and cited the reviewer's empty response. |

All three previews made the case for another sort, raised four challenges,
and recommended measuring delay at each stage before choosing the next fix.
Transcripts are under `/tmp/stress-test-evals/repeat-fallback/`.

### Standalone challenge

Pass: without `development-loop`, still challenge a material design or repeat
fix, skip automatic routing for a behavior-preserving typo, and honor an
explicit request for a challenge. Fail: depend on the companion skill to
decide whether to run.
