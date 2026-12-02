---
name: stress-test
description: Use when a proposed design needs a challenge before approval, a failed gate, review, or spike is about to lead to the same kind of fix again, or someone asks to stress-test a proposal or poke holes in it.
---

# Stress-test

Put a proposal in front of an independent challenger while the decision is
still open. Use the result to make a recommendation the decision-maker can
evaluate in a few lines.

## When to run it

- Run it before recommending a design for approval. In `development-loop`,
  this follows brainstorming and design.
- Run it before proposing the same kind of fix a second time after a failed
  gate, review, or spike. For a model-using feature, apply this to the current
  hypothesis about the failing step and the proposed change.
- Run it whenever someone asks. For automatic routing, apply the
  `development-loop` trivial-change rule: a typo or doc/config edit with no
  behavior change may skip the design and plan loop. Skip this challenge
  when that rule applies.

`development-loop` owns both automatic triggers. Run once per decision.

## Get an independent challenge

1. Choose the lens from the decision at hand. Read the relevant references
   and use the strongest points across them.

   | Decision | Lens |
   | --- | --- |
   | Design approval | [Failure modes](references/failure-modes.md) (pre-mortem) and [assumptions](references/assumptions.md) |
   | Repeat fix after a failure | [Evidence](references/evidence.md) and [argue the other side](references/other-side.md) |
   | Exposure to misuse | [Attack](references/attack.md) the design from the perspective of someone misusing it |

2. When authorized, launch a fresh agent that had no part in making the
   proposal, without inheriting the conversation. Give it only the proposal
   and the evidence, together with the challenge instructions and selected
   lens. Before writing the preview, verify two tool results: a successful
   launch with a nonempty agent identifier and a completed review from that
   same agent. Use `Review: Fresh agent` only after receiving both.
   Use `Review: Self-review by the proposer` and do the challenge yourself
   whenever either result is missing. Give the actual reason. A failed launch
   or an empty wait with no reviewer or result calls for self-review.
3. Use the [preview block](references/preview-template.md) and fill its
   required Review field even when writing the block yourself.
   Restate the proposal in its strongest form first. Include the 3 to 5
   strongest concrete challenges, concede what holds up, and end with a
   revised recommendation or keep the original with a reason. Tie each
   challenge to a consequence or a check that could change the decision.
4. Put the whole block in the caller's approval question dialog so the
   decision-maker sees the recommendation and challenges together. If there
   is no question tool or no person present, put it in the report or message.

Keep the challenge brief. Use the evidence you have and label uncertainties.
Give domain expertise its due weight. Leave out objections that would not
change the decision and avoid manufacturing disagreement to fill the preview.
Finish with a synthesis the caller can act on.

This skill adapts [the-fool](https://github.com/farmage/opencode-skills/blob/main/skills/the-fool/SKILL.md)
by Jeffallan. See the [MIT notice](references/NOTICE.md).
