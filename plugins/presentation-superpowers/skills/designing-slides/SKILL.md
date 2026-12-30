---
name: designing-slides
description: "Use when planning or building slides for a PowerPoint (.pptx) deck, or when judging whether slides are clear to a non-expert audience: claim titles, one idea per slide, plain language for terms of art, data and uncertainty on slides, projected versus read-ahead density, the appendix, accessibility, and slide-level AI tells. The craft rules used during the storyboard and build phases of building-presentations. Not for the file mechanics (use anthropic-skills:pptx), chart construction (use dataviz), or sentence-level prose (use writing-human-prose)."
---

# Designing Slides

## Overview

The craft rules for decks that a person who is not an expert can follow without
the presenter in the room, and that do not read as machine-made. They are used
twice: while writing the storyboard, and while building and fixing slides.

Each rule below says how strong its evidence is: **study** (measured, though
usually on students or survey samples), **guide** (a standard or an official
report), **practitioner** (a book or essay by someone who builds decks, which
records experience and not measured effect), or **inference** (derived from
those, not itself a finding). The citations, caveats and disagreements are in
`references/sources.md`. No study tests briefing decks for decision makers, and
no evidence-backed words-per-slide number exists. Treat the numeric limits in
this skill and in the linter as proposed.

Scope split, so nothing is done twice:

- `building-presentations` runs the phases and gates; this skill supplies the
  rules it applies.
- `anthropic-skills:pptx` creates and edits the file. Where its decoration-first
  defaults (a visual on every slide, large stat callouts, icon rows) conflict
  with these rules, these rules win for a briefing.
- `dataviz` builds charts when it is available. This skill says what a chart on
  a slide must do; it does not say how to draw one.
- `writing-human-prose` owns sentence-level rules and its banned-word list. Run
  its second pass on every title, label, bullet and speaker note. This skill adds
  only the slide-specific tells.

## The rules

### 1. Answer first, after one line of context

Open the deck, and every section, with the conclusion or the decision, after
one line that says what the audience already knows and what changed (Minto's
situation and complication, compressed; the Army's bottom line up front).
Evidence: practitioner consensus with weak experimental data, and one named
disagreement (Garner prefers problem first); one line of context is the
resolution. Never save the answer for the last slide.

### 2. One idea per slide, as an assertion with its evidence

Set a small topic label above the main-slide title. Use sentence case for the
label and the title. Put the meeting's prescribed topic in the label when there
is one. Write the title as one clause with one main verb, about 12 words or fewer
and at most one number. Give reasons, comparisons and lists in the body. Use a
chart, a diagram, a number with a comparison, or a small table to support the
claim. If the meeting fixes the slide count, keep one slide per prescribed
topic and move secondary claims to the appendix. Otherwise split distinct
claims across slides. Keep necessary qualifications even when a title exceeds
the target. Avoid questions and colon subtitles.

Read the titles aloud in order before building slides (the ghost-deck test).
The sequence should make the conclusion and any decision or ask clear. Check
for repeated openings, matching sentence shapes and unfamiliar workflow terms
such as internal stage names. Put the context for an isolated figure in the chart
and the opening of the notes. If the last prescribed topic is limitations, its
label can introduce a slide with the verdict in its title and limits in its body.

Garner and Alley's 2013 study supports the assertion-evidence form. It found
better comprehension and delayed recall in 110 students. Related studies from
the same group found weaker or non-significant effects. The one-clause format and word target are
editorial guidance. The ghost-deck test follows Knaflic's horizontal logic.

### 3. Coherence and signaling

Cut everything that does not help the point: decoration, extra detail, repeated
text (coherence). Direct the eye to what matters: gray for the rest and one
highlight color for the element the title is about (signaling). Evidence: study,
from lab work on instructional material (Mayer: coherence supported in 18 of 19
tests, signaling in 26 of 28), not on briefings. Mayer's redundancy principle is
weak (d about 0.10) and concerns narrated graphics, so it applies to a presenter
reading slides only by analogy; do not lean on it.

### 4. Plain language for non-experts

Every term of art on a main slide is defined in place in plain words, or
replaced by plain words. A term of art is any acronym, metric name, tool name,
product name, or word with a specialist meaning ("stripped", "cutoff",
"recall"). The first thing a leader meets must be what the task is, in words
anyone knows, before any score.

- State what is being measured before the number: "how many of the known flaws
  the model named" before "62%".
- Replace a metric name with what it rewards. Example of the move, not a
  definition to copy: a score such as F1 becomes "one score that is high only
  when the tool finds most real flaws and raises few false alarms".
- If a term must stay (the audience will meet it in the meeting), define it on
  the slide in the same sentence or the line beneath, then keep using it the
  same way.
- Terms that only the appendix needs stay in the appendix and are defined there.
- Keep the scope, size and denominator of a caveat when you simplify it. Check
  the title against the source and keep any qualifier that changes the claim.

Evidence: a program requirement from direct leadership feedback, with indirect
support from cognitive load theory; no study tests jargon on briefing slides
(see `references/sources.md`, entry 17). The cold-read review is how each deck
is tested. Put the deck's terms of art in a file (one per line) and pass it to
the linter with `--jargon`; the linter flags a listed term on a main slide that
the slide does not define.

### 5. Data on slides, and uncertainty

- The slide title states the finding; axis labels and units are present but
  minimal; annotate the key point on the chart; gray everything else and
  highlight one thing (Knaflic; practitioner).
- One color means one thing across the whole deck; one chart type per
  comparison; the same positions for title, evidence and takeaway (practitioner).
- When showing a maximum, give a typical comparison if the data support one.
  Define which cases qualify for each series. Use a common unit where possible.
  If bars use different denominators, mark the affected bars and state their
  denominators in the notes.
- Start quantitative bar charts at zero. Directly label series when the labels
  fit. The one-to-four-series cutoff is a proposed convention drawn from a
  practitioner example. Keep charts native and editable, with the data attached;
  never a picture of a chart with made-up numbers (practitioner).
- Every chart, table and number-heavy slide has a visible `Source:` line
  naming the dataset or run. Every number traces to a named source. Anything
  without one is dropped or shown as an estimate with its basis. Label measured
  against estimated against projected.
- Uncertainty is a plain numeric range plus one line of what it means, such as
  "62% (57 to 67 across 5 runs)". A single word like "estimated" goes
  unnoticed, and a long verbal hedge lowers trust more (van der Bles et al.,
  PNAS 2020; study, survey samples, about text and numbers and not chart
  glyphs). Explain an error bar or band once in a caption.
- Keep the main caveat beside the claim it limits, as one line. Explain how it
  was measured on the prescribed Approach slide, or in the appendix if the main
  deck has no method slot. Everything else goes to the appendix and is
  referenced by number (inference from the Columbia investigation, Mayer
  segmenting and the PNAS result; not itself a finding).
- A deck is not the only record of a consequential technical finding. Where the
  finding matters, pair it with a written note or report (guide: the Columbia
  Accident Investigation Board's findings on slides standing in for reports).

Delegate chart construction to the `dataviz` skill when it is available; this
skill sets what the chart must say, `dataviz` sets how it is drawn.

### 6. Projected, read-ahead, or both

Decide this at intake and write it down; it sets the density.

- **Projected**: use a short claim and one piece of evidence. Keep a visible
  source line for charts, tables and numeric claims, and put any caveat essential
  to interpreting the claim beside it. Put the full source, caveat and spoken
  explanation in the notes. Do not read the slide aloud.
- **Read-ahead**: self-contained. The slide must make sense with no presenter,
  so the title carries the argument, the evidence is labelled, and the caveat
  is on the slide. It may carry more words than a projected slide.
- **Both**: the hard case. Reynolds' "slideument" (one artifact used both ways)
  serves neither use unless each slide is held to one claim, a title that carries
  the argument, evidence that is labelled, the caveat on the slide, and the rest in
  the notes and the appendix. Expect interruptions: the appendix is the answer
  sheet.

Evidence: practitioner, with a real disagreement (Alley, Reynolds and Duarte
favor sparse slides; Tufte favors dense, self-contained documents). The
linter's per-format word ceilings are proposed values, labelled as such in its
config, and are to be tuned on real decks.

### 7. The appendix is organized by the audience's likely questions

Behind a divider slide titled "Appendix" (or "Backup"), put one slide per
question the audience is likely to ask: how it was measured, what a term means,
which cases are not covered, the exact numbers behind a chart. Title each slide
as the answer. Each main slide points to the appendix slides that back it.
Methods and caveats stay reachable here even when they are shortened on the
main slides. Evidence: inference and practitioner judgment (no source found for
question-ordered appendices specifically; see `references/sources.md`, entry
13). If the brief requires the question on the slide, put it in a small label
above the answer. Make visible appendix IDs match the IDs used in the notes.
If the meeting prescribes the main slides, everything else goes here.

### 8. Speaker notes

Notes carry what is said, where each number comes from, and the exact caveat.
State what the evidence supports and replace vague hedge words with the actual
limitation or interval.
For a read-ahead they are read too, so they follow the same plain-language and
sentence-shape rules as the slides. Put the timed talk track first, then mark
material to use only if asked. Name sources so the presenter can find them.
Remove references to draft files and unexplained source codes.

### 9. Accessibility

Guide-level rules (Microsoft, WebAIM, WCAG 2.1 AA):

- Every slide has a unique title; screen-reader users navigate by title.
- Alt text on every picture and chart, one or two short sentences saying what
  it shows. Check reading order.
- Contrast at least 4.5 to 1 for normal text and 3 to 1 for large text. The
  PowerPoint Accessibility Checker does not reliably test contrast, so measure
  doubtful combinations, including text over images.
- Never carry meaning by color alone: add a direct label or marker, and use a
  color-blind-safe palette (Okabe and Ito).

### 10. Type and layout

Use the template deck's masters and layouts and its typography. The pptx skill
suggests 14 pt for body text and 10 pt for captions. The linter warns on some
small main-slide runs and fails explicit sizes under 10 pt; it cannot see
inherited sizes or chart text, so check those in the rendered deck. No
gradients, accent bars, icon rows, stock imagery or animation.
Footers and slide numbers come from the layout, as fields, never typed on a
slide.

### 11. Slide AI tells

The slide-level tells (uniform bullet counts and lengths, label titles, colon
subtitles, closer slides, icon-card rows, accent bars, stat-tile rows, generic
hooks, hedging notes) and their fixes are in `references/ai-tells-slides.md`, each
with its evidence strength. No controlled study exists; the sources are vendor and
practitioner writing. Sentence-level tells belong to `writing-human-prose`. During
review, look for uniform bullet counts, repeated layouts, filler titles and
unsupported claims. Clean surface text does not fix a hollow argument, so write
each title as the sentence you would actually say.

## Using the rules

- During the storyboard, fill in `references/storyboard-template.md`: claim
  titles, single evidence, plain-language check, notes, appendix pointers, and
  run the ghost-deck test.
- During the build, apply rules 3, 5, 8, 9 and 10 to each slide, then run the
  linter and look at every rendered slide (see `building-presentations`).
- When reviewing, `reviewing-presentations` tests these rules cold.

## Red flags, stop and fix

- A title is a label, a question, or "Title: Subtitle".
- A slide carries two claims or two pieces of evidence.
- A term of art, acronym or metric name appears with no plain definition.
- A number with no named source, or an estimate shown as a measurement.
- A caveat was dropped to make a slide shorter.
- The first slide opens on a score before the audience knows the task.
- More main slides than the meeting prescribes.
- Decoration that carries no information (icons, accent bars, stock images).
- A closer slide that says Thank you or Questions.
