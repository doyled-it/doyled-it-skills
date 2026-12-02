# Working notes templates

Keep these three files together in the feature's working-notes folder. A small
change may fit in a few lines per file. Store inputs and expected results for
each case alongside saved step outputs, with paths relative to that folder.

## Step contracts

Copy one block per step.

```markdown
## <Step name>

- Owner: <code, model, or person>
- Input: <schema or precise description, including where it comes from>
- Output: <schema or precise description>
- Saved example path: <input, observed output, and expected output>
- Scoring: <observable pass condition and how to replay the step>
```

## Step scores

Keep one table per round. Include the end-to-end baseline as its own round
even if it has only one row. Count each failed case once, at the first point of
loss supported by the saved evidence. Use the Unknown row if the first loss
cannot be located, as when only final outputs are available. Exclude those
cases from named steps' first-loss counts. Score a downstream step against the
input it actually received so earlier losses do not count against it again.
Where possible, replay with the expected input to see what would happen if
upstream steps passed.

```markdown
## Round <number or baseline> | <date> | <one change under test>

Cases and saved outputs: <paths>

| Step | Owner | Cases | Pass rate | First point of loss count | Cost and time | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| <step> | <owner> | <scored cases> | <passed / scored> | <count and case IDs> | <calls, tokens, elapsed time> | <observed output or repeat-run variation> |
| Unknown | N/A | N/A | N/A | <count and case IDs> | N/A | <missing evidence> |
```

## Tried-it log

Write the bar and budget before the baseline. Fill in the stop rules after
inspecting the baseline. Date any later rule change and record its reason.

```markdown
# <Feature> tried-it log

- Viability bar: <minimum acceptable result on representative cases>
- Budget: <time, calls, and tokens>
- Stop rules: <spike, cutoff, and reason from the baseline>

## <Date> | <attempt>

- Hypothesis: <which step loses cases, and why this change may help>
- Change: <the single change under test>
- Result: <observed output, score round, cost, and what failed>
- Decision: <kept or dropped, with reason>
```
