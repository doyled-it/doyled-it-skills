# Evidence

State the causal claim behind the proposed fix. Identify which observation
locates the first failure and which observations show only the downstream
result. Seek a comparison or replay that could distinguish the plausible
causes before spending another attempt on the same lever.

Prompts to use

- Which step first produces a result that differs from the expected one?
- What other step could produce the same visible symptom?
- Which saved intermediate result could rule out the current hypothesis?

A strong challenge distinguishes what has been measured from what is inferred
and identifies a check whose result would lead to a different decision.

Example. A catalog importer still assigns products to the wrong category
after a wording change. Final category labels alone leave two possibilities.
Score the labels before and after alias normalization to see whether the
extractor or the alias table introduces the errors.
