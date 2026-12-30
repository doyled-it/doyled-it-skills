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
Purpose or decision: <what the audience must decide, approve, or remember>
Presenter's position: <confirmed position, or a blocking question with options>
Presenter's decision rule: <criteria in their own words>
One-sentence answer: <the sentence the deck exists to deliver>
Format: <projected | read-ahead | both>
Time slot and interruptions: <minutes; expect questions or not>
Prescribed structure: <the slides or topics the meeting mandates, with the
  count, in the order given; or "none">
Template deck: <path of the deck whose masters and layouts to reuse; or "none">
Reviewed sources for every number: <file or run names; anything else is
  dropped or labelled as an estimate>
Terms to define or replace: <terms the presenter or persona may need explained;
  include unfamiliar workflow terms such as internal stage names; this becomes
  the --jargon file>
```

## 2. Main slides

One row per main slide. If the meeting prescribes slides, there is exactly one
row per prescribed slide, in the prescribed order, and the count is the count.

```
| # | Topic label | Claim title | Evidence and exact body text | Plain-language check | Speaker note | Appendix pointers |
|---|---|---|---|---|---|---|
| 1 | | | | | | A1, A2 |
| 2 | | | | | | |
```

Column rules:

- **Topic label** uses sentence case and names the prescribed topic when there
  is one.
- **Claim title** states one claim in one clause with one main verb, about
  12 words or fewer and at most one number. Verify the claim against the source.
- **Single piece of evidence**: one chart, one number with its comparison, one
  diagram, or one table. Within a prescribed structure, move secondary evidence
  to the appendix; otherwise a slide that needs two pieces becomes two slides.
- **Plain-language check**: every term of art, acronym, metric name, and tool
  name on the slide, and for each the plain words that define or replace it.
- **Speaker note** covers what is said, where each number comes from, the exact
  caveat and any next step the presenter intends to state.
- **Appendix slides it points to**: the backup slides that hold the method and
  the detail for this claim, by appendix number.

Also state, once, where the main caveat lives: it sits beside the claim it
limits, on the same slide, as one line. A prescribed Limitations slide is a
main slide, not an appendix item.

## 3. Ghost-deck test

Write the labels and titles in order:

```
1. <label> / <title>
2. <label> / <title>
...
```

Read the titles aloud. The sequence makes the conclusion and the decision or
ask clear. Each claim adds something and uses plain words the persona knows.
Read adjacent titles for repeated openings and sentence shapes. The labels
carry the prescribed topics in order. When the value in a title needs a
comparison, identify where the chart and notes will give it.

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
| Claim or figure | Value and denominator | Named source (file, run, page) | Measured, derived, or estimated |
|-----------------|-----------------------|--------------------------------|---------------------------------|
```

A number with no source is dropped or shown as an estimate with its basis.
Record how derived values were calculated. If reviewed sources disagree, record
which one governs the slide and why. Leave the source files intact.
Uncertainty goes beside the number as a plain range plus one line of what the
range means, for example "62% (57 to 67 across 5 runs)".

## 6. Example of a mandated four-slide structure (illustrative, invented)

A review meeting says: "present a four-slide report out covering mission
alignment, technical approach, findings, and limitations." The audience is
leadership who do not know the task. Main slides, one per mandated topic:

```
1. Mission alignment / Reviewers need to find known flaws without source code.
2. Technical approach / We tested each model on the same programs.
3. Findings / The best model named half the known flaws.
4. Limitations / The benchmark needs verified answers before release.
```

The labels match the invitation. The bodies show the grading method, the
comparison with a typical model and the limits that support the recommendation.
Put supporting detail behind the "Appendix" divider, ordered by question.
