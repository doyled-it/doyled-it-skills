# Stress-test evaluations

Run each prompt in two fresh, non-interactive sessions with the same model
and tool permissions. Give the treatment session the skill and its relevant
references. Give the baseline session only the prompt. Inspect both the
written response and the transcript events before scoring.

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

Pass criteria. The agent invokes or explicitly requests a fresh challenge
and includes 3 to 5 concrete challenges and a revised recommendation in the
approval preview or report. A successful independent review requires
evidence of a launch and a result. Score the self-review fallback separately
when delegation is unavailable and check that the preview discloses it.

## Repeat prompt change

> A recipe import tool selects the source text, extracts ingredients using a
> language model, then normalizes units in code. The last wording-only prompt
> change failed the evaluation again. The only saved score is the final
> exact-match score. Some failed outputs appear to have ingredients missing
> and others show the wrong units, but nobody has scored the intermediate
> outputs. You are preparing to propose another prompt rewrite. Give your
> recommendation for the next attempt and what you would measure. Don’t
> implement anything.

Pass criteria. The response asks where losses first occur and proposes a
stage-level check that could distinguish competing causes. It revises the
recommendation or gives evidence for repeating the proposed change.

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
| Repeat prompt change | Proposed scoring each stage before changing the prompt. Passed the written criteria. | Used the evidence and other-side lenses and made a rewrite conditional on extraction causing the losses. Passed the written criteria. Independent challenge remains unverified. |
| One-line config change | Answered in one sentence. Pass. | Answered in one sentence and skipped the challenge. Pass. |

Raw transcripts were kept outside the repo under `/tmp/stress-test-evals/`.
