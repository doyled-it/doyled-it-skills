---
name: llm-feature-loop
description: Use when building, evaluating, or improving a feature or application where a language model does part of the work, such as retrieval and question answering, drafting from structured data, or generating a structured result from prose.
---

# Model-using feature loop

## Overview

Give the model only the work that needs language understanding or judgment.
Put everything you can specify reliably in code, and measure where the result
first goes wrong.

## When to use it

Use this loop when a feature depends on model output, including when an existing
feature fails and whole-output scores cannot explain why. The process works with
any model. Adjust the size of the steps to what that model can do reliably.
If the product behavior is deterministic and a model only helps write the code,
use the regular development loop.

Use this alongside `development-loop` and the Superpowers skills for design,
planning, implementation, and verification. Apply it to the model-using part of
the feature during design and evaluation.

## The loop

0. **Write the viability bar first.** State the minimum result that makes the
   feature worth using. Set a rough budget for time, calls, and tokens. Start
   with 5 to 20 representative cases with known answers. For a tiny change,
   use a few existing examples and keep the notes short.
1. **Run a quick baseline.** Try one simple end-to-end version on those cases,
   using the model alone or code alone. For an existing feature, measure the
   current behavior. Save the outputs, cost, and time, and inspect the outputs
   yourself. Use what you observe to set each spike's stop rule. If a stop rule
   changes, record the reason in the tried-it log.
2. **Break the job into steps.** Write a step contract for each step. Specify
   its input and output in a schema or a precise description. Save outputs and
   expected intermediate results so steps can be scored and replayed offline.
   Define each step's expected output by what the next step needs, not by a
   metric that is easy to compute. Give input selection its own contract and
   score.
3. **Assign owners.** Use the table below. Shrink the model's job to fewer
   items at once, shorter context, and a choice from options prepared by code
   wherever possible.
4. **Score each step.** Use saved outputs and expected intermediate results to
   score steps independently. For each failed case, mark the first point of
   loss in the step score table. Replay saved runs to check downstream behavior
   without spending another model call. Repeat model runs where variation
   matters and record the time and cost.
5. **Change the step responsible for the most losses.** Test one change at a
   time using the order below. Re-score and inspect the outputs. The weak spot
   can move to a different step after a successful change. Before adopting a
   step's winner, confirm it on the final result: run the whole pipeline
   with the winner and with the runner-up on the same cases.
   Follow the `development-loop` repeat-fix trigger for `stress-test` once per decision.
   Give the challenger the evidence for which step failed and the proposed change.
6. **Stop at the viability bar or the spike's stop rule.** Keep each round's
   scores and record what you tried and what you kept, including failed ideas.

## Assign each step

| Owner | Work to give it |
| --- | --- |
| Code | Lookup, counting, matching, bookkeeping, building from templates, validation, and repair when the correction is known. |
| Model | Reading natural language and making small local judgments. Prefer a short menu of valid options prepared by code. |
| Person | Judgment that is left over when the model is unreliable and errors are costly. |

## Choose the next change

1. Move the work to code.
2. Shrink or constrain the model's job.
3. Split the step.
4. Fix the step's input, starting with how it was selected.
5. Add a check and repair what can be corrected.
6. Hand the step to a person.
7. Change prompt wording as a last resort.

## Keep three records

Use one folder per feature under the project's working-notes convention.
Keep the records out of commits unless the project says otherwise.

- **Step contracts** with owners, inputs, outputs, and saved examples.
- **Step score table** for each round, with pass rates, first points of loss,
  and cost.
- **Tried-it log** with the viability bar, budget, and spike stop rules at the
  top, then the hypothesis, change, result, and decision for each attempt.

Use the [artifact templates](references/templates.md) to start. The
[worked example](references/worked-example.md) shows how the weak spot moved
after a change.

## Common mistakes

- Rewording the prompt and judging only the final output hides which step
  failed. Inspect the saved steps and find the first point of loss.
- Adopting the option with the top score on its own metric without checking
  the final result. A retrieval method can lead on exact-match scores and
  still feed the next step the wrong material, while a method that finds what
  the next step cannot do without scores lower.
- Spending days on datasets or measurement scaffolding delays the first
  result. Start with a few cases and a small table. Grow measurement only
  around a step that proves hard.
