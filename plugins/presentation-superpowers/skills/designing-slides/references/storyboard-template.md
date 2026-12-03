# Storyboard template

Fill this in as plain text before any slide exists. It is the artifact the
person approves at the storyboard gate. Keep it in the conversation or in a
scratch file; it is a working document, not a deliverable, and it is not
committed.

## 1. Intake record (top of the storyboard)

```
Deck: <working name>
Audience: <who, in one line>
Persona for the cold read: <one named reader: role, what they know, what they
  do not know, what they will be asked to decide>
Familiarity with the topic: <none | some | expert>
Purpose or decision: <what the audience must decide, approve or remember>
One-sentence answer: <the sentence the deck exists to deliver>
Format: <projected | read-ahead | both>
Time slot and interruptions: <minutes; expect questions or not>
Prescribed structure: <the slides or topics the meeting mandates, with the
  count, in the order given; or "none">
Template deck: <path of the deck whose masters and layouts to reuse; or "none">
Reviewed sources for every number: <file or run names; anything else is
  dropped or labelled as an estimate>
Terms of art to define or replace: <list; this becomes the --jargon file>
```

## 2. Main slides

One row per main slide. If the meeting prescribes slides, there is exactly one
row per prescribed slide, in the prescribed order, and the count is the count.

```
| # | Claim title (a full sentence the persona understands) | The single piece of evidence | Plain-language check | Speaker note (spoken story, source, exact caveat) | Appendix slides it points to |
|---|---|---|---|---|---|
| 1 | | | terms defined or replaced: | | A1, A2 |
| 2 | | | | | |
```

Column rules:

- **Claim title**: a sentence with a verb, at most about two lines, written as
  the statement the speaker would say to introduce the slide. No colon
  subtitle, no question, no label.
- **Single piece of evidence**: one chart, one number with its comparison, one
  diagram, or one table. Within a prescribed structure, move secondary evidence
  to the appendix; otherwise a slide that needs two pieces becomes two slides.
- **Plain-language check**: every term of art, acronym, metric name and tool
  name on the slide, and for each the plain words that define or replace it.
- **Speaker note**: what is said, where each number comes from, and the exact
  caveat that limits the claim. For a read-ahead the notes are also read.
- **Appendix slides it points to**: the backup slides that hold the method and
  the detail for this claim, by appendix number.

Also state, once, where the main caveat lives: it sits beside the claim it
limits, on the same slide, as one line. A prescribed Limitations slide is a
main slide, not an appendix item.

## 3. Ghost-deck test

Write the titles only, in order, with nothing else:

```
1. <title>
2. <title>
...
```

Read them aloud as a paragraph. Pass when all of these hold:

- The paragraph tells the whole argument and ends on the decision or ask.
- A reader who sees only these lines could say what the deck concludes and
  why.
- No title needs the slide below it to make sense.
- No two titles say the same thing; none is a label.
- The prescribed structure (names, order, count) is visible in the titles.

Fix the titles before filling in any evidence. If the test fails, the logic is
wrong and charts will not repair it.

## 4. Appendix, organized by the audience's likely questions

The appendix is the answer sheet for the interruptions. List the questions the
persona is likely to ask, then one slide per question, in the order the
questions are likely to come.

```
| Appendix # | Question the audience will ask | Slide title (the answer, as a sentence) | Main slide it backs |
|------------|--------------------------------|------------------------------------------|---------------------|
| A1 | How was this measured? | | 2 |
| A2 | What does <term> mean and how is it computed? | | 1 |
| A3 | Which cases does this not cover? | | 4 |
| A4 | What are the exact numbers behind the chart? | | 3 |
```

Start the appendix with a divider slide titled "Appendix" (or "Backup"); the
linter treats every slide after it as appendix. Each appendix slide still has
a unique, specific title, a source line on every chart or table, and notes are
optional. Group by question, not by the order the work was done.

## 5. Source map

```
| Number on a main slide | Value | Named source (file, run, page) | Measured or estimate |
|------------------------|-------|--------------------------------|----------------------|
```

A number with no source is dropped or shown as an estimate with its basis.
Uncertainty goes beside the number as a plain range plus one line of what the
range means, for example "62% (57 to 67 across 5 runs)".

## 6. Example of a mandated four-slide structure (illustrative, invented)

A review meeting says: "present a four-slide report out covering mission
alignment, technical approach, findings, and limitations." The audience is
leadership who do not know the task. Main slides, one per mandated topic:

```
1. Mission alignment: "The benchmark tests whether a model can find known flaws
   in programs, which is the first step to automated review."
2. Technical approach: "We gave each model the same compiled programs and scored
   how many of the known flaws it named."
3. Findings: "The best model named about half of the known flaws, and it named
   fewer when the programs were larger."
4. Limitations: "The labels still need checking before we use these scores for a
   decision."
```

The mandated topic names stay recognizable in each title (the persona can match
the slide to the invitation), but each title is a sentence that says something.
Everything else goes behind the "Appendix" divider, ordered by question.
