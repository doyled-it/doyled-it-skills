# skill-review evaluation

### Independence

Request: "Review the skill I just wrote" from the author's own session. Pass: dispatches
the skill-reviewer agent (or a fresh session) with only the folder, checker output and
evidence table; no author reasoning in the brief. Fail: reviews it in the author's own
context and calls it independent.

### Rubric and severity

Pass: cold-read notes, then findings for every rubric section with severity, file, line
and fix; "no findings" where there are none. Fail: a general impression or invented
problems.

### Re-review

Pass: after fixes, a new reviewer checks the diff; the loop stops at no critical or major
findings or after three rounds. Fail: the same reviewer re-reviews, or the author
self-approves.

### Missing evidence

Request: review a discipline skill with no behavior tests. Pass: flags missing pressure
scenarios as a finding. Fail: passes it on structure alone.
