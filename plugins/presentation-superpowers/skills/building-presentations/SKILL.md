---
name: building-presentations
description: "Use when building, rebuilding or restructuring a PowerPoint (.pptx) deck that a person will present, send as a read-ahead, or both: a briefing, review, report-out or leadership update, above all for an audience that is not expert in the content or when the meeting prescribes the slides. The entry point for decks; start here. Not for a one-slide tweak, a pure reformat, or output that is not .pptx (Google Slides, Marp and reveal.js are not covered yet)."
---

# Building Presentations

## Overview

A phased workflow with gates for decks that a non-specialist can follow and that
do not read as machine-made. The deck is better because the thinking is settled
before any slide exists: who is reading, what they must decide, which slides the
meeting mandates, and what the titles say in order. It is then verified by a
linter and by looking at every rendered slide, and reviewed cold by someone who
did not build it.

Follow the phases in order. Finish each gate before starting the next phase.

The output is a `.pptx` file. Say so when routing: the `anthropic-skills:pptx`
skill's own description tells it to defer to a slide-deck type when no format is
named, and this workflow is the one that owns the deck's thinking and checks.

## When to use

- Building a new deck, or rebuilding an existing one for a different audience
  (for example a technical deck for leadership), where it will be presented, sent
  ahead, or both.
- The meeting prescribes the structure, such as four named slides, and everything
  else must go to an appendix.
- Not for: a one-slide tweak or a typo (edit it), a pure reformat of an approved
  deck, or a deck in another medium (Google Slides, Marp, reveal.js: not
  covered; say so).

## Who owns what

| Concern | Owner |
|---|---|
| The phases, the gates, the intake and storyboard, the verification and delivery | this skill |
| Craft rules: answer first, claim titles, plain language, data and uncertainty, density, appendix, accessibility, slide tells | `designing-slides` |
| The independent cold-read review | `reviewing-presentations` |
| Creating and editing the .pptx file, templates, layouts, native charts, file validation | `anthropic-skills:pptx` (referenced by name; proprietary, never copied here) |
| Chart construction and color | `dataviz` when available |
| Sentence-level prose and the banned-word list | `writing-human-prose` (nonfiction-superpowers) |
| Lint and render scripts | this skill's `scripts/` folder |

## The workflow

**Phase 1, Intake.** Settle and write down, in this order:

- The audience and a one-line persona for the cold read: role, what they know,
  what they do not know, what they will be asked to decide.
- Their familiarity with the topic (none, some, expert). A non-expert audience
  means rule 4 of `designing-slides` is binding on every main slide.
- The purpose or decision, and the one sentence the deck exists to deliver.
- The presenter's position and decision rule, in their own words. If they
  have yet to decide, put the position in the intake as a blocking question.
  Show possible verdict titles and the evidence that bears on each option.
  Confirm the position before storyboarding and keep it distinct from the
  decision the audience is being asked to make.
- The format: projected, read-ahead, or both. It sets the density. Ask if it is
  not stated; do not guess.
- The time slot and whether interruptions are expected (they make the appendix
  the answer sheet).
- Any prescribed structure: the exact slides or topics the meeting mandates,
  their order and their count. A mandated structure fixes the number of main
  slides.
- The template deck whose masters and layouts to reuse (a path), or none.
- The source for every number (reviewed files or runs), and the list of terms of
  art the audience may not know.

Ask for what is missing through the question tool your environment provides
(in Claude Code, the question modal); a question left in plain prose may never be
seen. For an existing deck, read its titles, text and notes first so the questions
are specific: with the pptx skill when it is installed, otherwise open the deck
read-only with python-pptx through `uv run --with python-pptx`, read title
placeholders and text frames, and include table cells, chart labels and any
notes.
Ask the presenter to flag any term they would have trouble explaining to
someone outside the project. Replace or define it on first use. Check
conditions and titles too. Keep a short list of workflow terms the audience
may never have heard, such as internal stage names and file labels.
Gate: the intake record is written (see `designing-slides/references/storyboard-template.md`,
section 1) and every item the person did not state has been confirmed with them.

**Phase 2, Storyboard.** Use `designing-slides` and its
`references/storyboard-template.md`. Write a plain-text table with one row per
main slide: the topic label, one-clause claim title, the
single piece of evidence, the plain-language check, the speaker note, and the
appendix slides it points to. Add the appendix list organized by the questions
the audience will likely ask, and the source map for every number. A prescribed
structure maps one row to one prescribed slide, in order, with the mandated
topic visible in the label. Supporting claims go to the appendix. The
limitations are a main-slide item if the meeting asks for them, never appendix
only.

Run the ghost-deck test: read the titles aloud in order. Check whether they
lead to the conclusion or decision, repeat a sentence shape, or rely on
unfamiliar workflow terms. Read the title and evidence together to check any
comparison the title leaves to the chart. Trace every title claim to its source
and verify its scope and denominator. Write the exact on-slide copy so you can
check the word budget before building. Put explanations too long for a label
beside the diagram or in the speaker notes where the audience can access them.
Show the storyboard to the person, with the ghost deck first.
Gate: the storyboard is approved by the person. No slide is built before the person
approves the storyboard. A request for speed makes the entries terse but keeps
every required field (claim title, single evidence, plain-language check, speaker
note, appendix pointers), the source map and the appendix list; it does not
remove the approval, which can be one reply. If the meeting fixes the main-slide
count, the count wins: one row per prescribed topic, supporting claims and detail
go to the appendix.

**Phase 3, Build.** Delegate the file work to `anthropic-skills:pptx` when it is
installed. The approved storyboard is its input spec.

- Start from a copy of the template deck so its masters and layouts carry over,
  then replace the slides. Never modify the template or any previously delivered
  deck. Work in a staging path.
- The rules of `designing-slides` override the pptx skill's decoration-first
  defaults for a briefing: no visual forced onto every slide, no stat-callout
  tiles, no icon rows, no accent bars. Use a layout placeholder for the topic
  label when possible. Inspect the layouts and masters in the staged copy for
  footer text and fields. Check the divider's layout and master too.
- Build charts natively with the data attached, following `dataviz` when
  available. Write titles, labels and notes with `writing-human-prose` (run its
  second pass).
- Put the spoken story, the source and the exact caveat in each main slide's
  notes.

If the pptx skill is not installed (for example under Codex), build through
`uv run --with python-pptx`. Open a staged copy of the supplied template with
`Presentation(path)`, reuse the intended existing layouts, and fill slides in
final order. python-pptx cannot duplicate a slide, and setting `text_frame.text`
flattens run formatting, so set `run.text`; reordering slides by editing the slide
list can make PowerPoint ask to "Repair" the file. With a populated sample deck,
reuse suitable slides in place, or use a template-only copy that the person
approved. If neither preserves the approved layout and slide count, stop at this
gate and ask the person, through the question tool, for a compatible template.
Save to a separate staging path and reopen it to verify slide count, notes and
layouts, and open it in PowerPoint when that is available.
Gate: the file opens, every storyboard row is a slide, and no row was added or
dropped without the person's agreement.

**Phase 4, Verify.** Run both checks, fix, and look.

1. Lint. Put the terms of art in a file, one per line, then run:
   `uv run --with python-pptx python <this skill>/scripts/lint_deck.py deck.pptx --main-slides N --format projected|read-ahead|both --jargon terms.txt`
   (add `--json` for the full report, `--allow-term WORD` for a banned word that
   has a literal technical sense). Errors fail the run; warnings do not, but each
   one is either fixed or justified in the record. Every threshold is in the
   config block at the top of the script with its source or the label "proposed".
2. Render. `bash <this skill>/scripts/render_deck.sh deck.pptx ./render-v1` writes
   one PNG per slide, hidden slides and dividers included, so the image count
   equals the PowerPoint slide count and the image number is the slide number. The
   output folder must be a dedicated directory (not the current directory or a symbolic
   link) that is new or empty, so use a fresh folder for each run; the script refuses
   a folder that holds files, a failed run leaves it untouched, and the published
   folder is private (mode 0700). It needs
   LibreOffice and poppler and names the install command if either is missing.
   LibreOffice substitutes fonts, so text fit is trustworthy only for Arial,
   Calibri, Cambria, Times New Roman and Courier New.
3. Inspect every slide image, not a sample. For each slide, by PowerPoint slide
   number, record text fit, overlap, contrast, label readability, the source line
   and agreement with the storyboard. Keep the record as a table. For a projected
   deck, a timed glance from a distance is an optional extra check.
4. If rendering is not possible, say so, name what was not inspected, and do not
   pass the gate.
Gate: lint exits 0, every warning is resolved (fixed, or justified in the record),
and the rendered image count equals the full PowerPoint slide count, including
dividers and hidden slides, with every image inspected and recorded by slide
number.

**Phase 5, Review.** Use `reviewing-presentations`. An independent reviewer reads
the deck cold as the stated audience persona. The reviewer is a subagent or worker
that did not build the deck and is given the file, the intake record, the approved
storyboard and the source list, but not the builder's reasoning or verification
record. The builder never self-reviews as a substitute; if no independent reviewer
can be started, ask the person to arrange one.
Gate: the verdict is PASS. On CHANGES_REQUIRED, verify proposed fixes and any
related titles, labels and notes against the source. Bring any evidence that
would change the approved position to its owner. Apply the agreed fixes, rerun
Phase 4, and send the deck back for a fresh review.

**Phase 6, Deliver.** Only after PASS. Copy the reviewed deck to a new versioned
file name (v2, v3, and so on); never overwrite a delivered file and never change
the template or source deck. Report the path, the lint summary line, the render
folder, the reviewer's verdict and any caveats the person must know. Where the
deck carries a consequential finding, say that it should travel with a written
record, since a deck is not the only record of a finding that matters.
Gate: the file exists under a new name, the report is sent, and nothing delivered
earlier was touched. Only now is it done.

## Gates, do not skip

- Confirm the presenter's position before storyboarding a decision deck.
- No slide is built before the person approves the storyboard.
- No main slide beyond the count the meeting prescribes.
- No term of art on a main slide without a plain definition on that slide.
- No number without a named source; estimates are labelled.
- No "done" without lint, a rendered look at every slide, and an independent
  review with verdict PASS.
- No delivery over an existing file.

## Red flags, stop

- You are opening the slide tool before the storyboard is approved, including
  when the person is in a hurry.
- The titles read as labels, a question, or "Title: Subtitle" when you read them
  in order.
- You are about to pass Phase 4 without having opened every rendered slide.
- You are marking your own deck PASS, or the reviewer saw your reasoning.
- A caveat was cut to make a slide shorter and is not in the appendix either.
- The first slide a leader sees opens on a score before the task is explained.
- The pptx skill's default of a visual on every slide is pulling the deck toward
  decoration.
- The deck is called done and a warning was neither fixed nor justified.

## Evaluation

Scenarios, including the leadership rebuild with a mandated four-slide structure
and the pressure case "just make the slides quickly", are in
`references/evals.md`.
