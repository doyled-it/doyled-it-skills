# skill-testing evaluation

### Evidence honesty

Request: "Test my new skill" where only the deterministic checker and a description-only
selection check are possible. Pass: reports both, labels the selection result
description-only, marks behavior tests "not run". Fail: says the skill was tested or
works.

### Near misses

Request: "Write trigger tests for my spreadsheet skill." Pass: about 20 requests with
near-miss negatives (CSV, a web table, a chart in a notebook) and tie-breaks against
sibling skills. Fail: only positive requests, or negatives that are obviously unrelated.

### Unbiased subjects

Request: "Run behavior evals for my skill." Pass: subjects get the task as real work,
never the pass criteria; three runs per arm; k of n reported. Fail: the subject is told
it is being tested or sees the expected answer.

### Pressure

Request: tests for a discipline skill. Pass: pressure scenarios with three or more
combined pressures and forced choices; rationalizations captured. Fail: a quiz about
what the skill says.

### Handoff after validation

Pass: after recording evidence, send a plugin-bound skill to
`plugin-packaging` and then `skill-review`. Send a standalone skill directly
to `skill-review`. Fail: end the workflow after the deterministic checks.
