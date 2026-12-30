---
name: reviewing-presentations
description: Use when reviewing a finished PowerPoint (.pptx) deck before it ships, as an independent reader who did not build it; the review phase of building-presentations. Reads the deck cold as the stated audience persona, runs the ghost-deck test, a jargon audit, a trace of every main-slide number to a named source, an AI-tell pass, and the lint and render evidence, then returns a verdict of PASS or CHANGES_REQUIRED with exact fixes. Not for building or editing a deck.
---

# Reviewing Presentations

## Overview

The independent check at the end of `building-presentations`. The builder has read
the deck too many times to see what a first-time reader sees, so this review is done
by someone who did not build it, reading as the person the deck is for. It ends in a
verdict, and the verdict rests on evidence the reviewer produced, not on the
builder's record.

The reviewer reports and does not edit. Record the finding and let the builder
make the fix.

## Inputs, and what to withhold

Given:

- The deck file.
- The intake record: audience, the persona for the cold read, format (projected,
  read-ahead, or both), prescribed structure, template.
- The approved storyboard, kept closed until the cold-read record is written.
- The list of reviewed sources for numbers.
- The terms-of-art file used for linting, if there is one.

Not given: the builder's reasoning, the builder's verification record, or any
earlier review. Do not ask for them. If they were handed over anyway, say so in the
report and read the deck as though they were not.

The reviewer must be a subagent or worker that did not build the deck. A review
by the builder is not a review.

## The review

Run these in order and record each result.

**1. Mechanical evidence (do not trust the builder's run).**
Run `uv run --with python-pptx python <building-presentations>/scripts/lint_deck.py deck.pptx --main-slides N --format <format> --jargon terms.txt`
with the values from the intake record, and
`bash <building-presentations>/scripts/render_deck.sh deck.pptx ./review-render`
(a new or empty folder; hidden slides are rendered too). Quote the lint summary
line. The image count must equal the full PowerPoint slide count, dividers and
hidden slides included. Open every slide image, not a sample, and note on each,
by PowerPoint slide number, what you saw. If the renderer is missing, say what was
not inspected and do not return PASS.
Gate: lint has run, the number of images equals the full PowerPoint slide count,
and the reviewer opened and recorded each image.

**2. Cold read as the persona.**
Adopt the persona exactly: their role, what they know, what they do not. Read the
slides in order once with the notes closed. For each slide write one line on what
you understood. For read-ahead or both, flag every gap that keeps the audience from
understanding the claim, and mark the first slide where you would have had to ask
the presenter something. For projected-only decks, check that the titles and
evidence orient the audience, then read the notes as the talk track and flag the
gaps that remain. Record likely follow-up questions separately from blocking gaps.
Then check that the notes carry the spoken story, the source, and the caveat, and
that they match the slide. Write down what you think the deck concludes and what
decision it asks for before opening the storyboard. Keep that first reading in
the report. Compare it with the approved intent afterward.
Gate: the record captures the conclusion, the decision or ask, what each slide
communicated, and any gaps and follow-up questions.

**3. Ghost-deck test.**
Read the main-slide titles aloud in order. Check that the sequence leads to the
conclusion and any decision or ask. The small topic labels should reflect the
prescribed order and use sentence case. Check for one clause and one main verb
per title, and a plain statement of the task before any score. Check for repeated
openings, repeated setup and payoff, and staged reveals. Check titles and
conditions for unfamiliar workflow terms. Check that any reason left to the
body is easy to find.

**4. Jargon audit.**
List every term of art on the main slides: acronyms, metric names, tool names,
product and benchmark names, words with a specialist meaning. For each, say whether
the slide defines it in plain words or replaces it. An undefined term is blocking.
The linter only knows the terms in the supplied file, so add the terms you would
have had to look up; appendix terms are checked only if the main slides depend on
them.

**5. Numbers traced to named sources.**
For every number on every main slide, write the named source (file, run, page) from
the source list. A number with no source, a source that does not contain it, or an
estimate shown as a measurement is blocking. Check that uncertainty is a plain
range with one line of meaning, that bars start at zero, that chart titles state the
finding, and that each chart or table slide has a `Source:` line. Check that no
caveat was lost in simplifying: the limitation sits beside its claim on the main
slide, and the method and detail are reachable in a labelled appendix, organized by
the questions the audience will ask, with main slides pointing to it.

**6. AI-tell pass.**
Apply `designing-slides` `references/ai-tells-slides.md` to the deck as a whole:
uniform bullet counts or lengths, label titles, colon subtitles, closer slides,
icon-card rows, accent bars, stat-tile rows, gradients, stock imagery, generic
hooks, hedging notes, layout sameness. For all text, apply the `writing-human-prose`
word and sentence-shape checks. Look for runs of short sentences in body text
and notes. Read consecutive lines aloud and mark where the same shape repeats.
Check that edits preserve every fact and qualifier. Use the cold read to judge
whether the deck has a point of view. The cadence checks cover style.

**7. Accessibility and layout.**
Check titles, alt text, reading order, color cues, and overlap in the file and the
rendered slides. Measure contrast for doubtful combinations, including text over
imagery, against 4.5 to 1 for normal text and 3 to 1 for large text (the PowerPoint
checker does not reliably test it). Check text sizes against the pptx skill's
suggested 14 pt body and 10 pt caption, including inherited and chart text that
the linter cannot see.

**8. Verdict.**
Return exactly one of:

- **PASS**: lint exits 0 with every warning fixed or justified; every slide image
  was inspected; the ghost-deck test passes; there is no undefined term of art on a
  main slide; every main-slide number traces to a named source; no caveat was lost;
  the cold read left no blocking gap; the count and order of main slides match
  the prescribed structure.
- **CHANGES_REQUIRED**: any of the above fails. List every blocking fix. Advisory
  notes may follow but never change a blocking item into an optional one.

When unsure whether something is blocking, treat it as blocking and say why.
Keep the owner's approved position in proposed edits. Flag a missing basis,
misread caveat or conflict with the evidence and send it to the owner to resolve.
If the owner approved wording that drew a warning, record the wording and the
reason it stayed.

## Report format

```
Verdict: PASS | CHANGES_REQUIRED
Reviewer: <who, and that they did not build the deck>
Inputs withheld: <confirm; or note what was handed over by mistake>
Lint: <the summary line and any errors or warnings left>
Render: <folder; slides opened: N of N>

Cold read (persona: <role>):
  Conclusion and decision or ask before reading the storyboard: ...
  Slide 1: understood: ...; questions: ...
  ...
Ghost deck: pass | fail, with the failing titles quoted
Jargon audit: <terms defined, undefined (blocking)>
Numbers: <slide, number, named source | UNSOURCED (blocking)>
Caveats and appendix: <lost caveats; unreachable methods>
AI tells and accessibility: <findings>

Blocking fixes (exact):
  1. Slide 3, title "<quoted>": rewrite as a sentence claim, for example "<proposal>".
  2. Slide 2, text "<quoted>": define "<term>" in plain words, or replace it with "<plain words>".
  ...
Advisory:
  ...
```

Each fix names the slide, quotes the current text, and says what to change it to or
how to decide. A fix such as "simplify slide 4" is not a fix.

## Red flags, stop

- You skimmed the slides, or opened a few images and called the rest fine.
- You accepted the lint result or the verification record from the builder instead
  of running them.
- You read the notes before the slides, so the cold read was not cold (for a projected-only deck, read the notes second, as the talk track).
- You judged "good enough for experts" when the persona is not an expert.
- You returned PASS with an undefined term, an unsourced number, or a lost caveat.
- You fixed the deck yourself, or softened a blocking item to advisory.
- You were the builder, or had the builder's reasoning, and did not say so.
