# presentation-superpowers evaluation scenarios

These scenarios cover all three skills (`building-presentations`,
`designing-slides`, `reviewing-presentations`). Keep three kinds of evidence
separate, as the repo requires, and never claim the last from the first two:

- **Deterministic check**: a script result, reproducible in CI. Strong evidence
  that the linter or render script catches a defect. No evidence about agent
  behavior. The tests are `tests/presentation/lint_test.py` (run through
  `tests/presentation_test.sh`) and the skill invariants in
  `tests/policy.test.cjs`.
- **Real tool smoke check**: the real `soffice` and `pdftoppm` ran on a real
  deck and produced one image per slide.
- **Fresh-agent behavior**: a fresh agent, given only the task and this plugin,
  chose and ran the workflow. This is the only evidence that the skills
  trigger and are followed. Run each scenario in a fresh, single-shot context
  both without and with the plugin, read every output, and record the loader
  event or SKILL.md read, the commands run and their exit status. Do not count
  a skill name echoed in prose.

Every fresh-agent scenario below is **not yet run**. The "baseline failure"
lines are predictions to test, not observations.

## Scenario 1: rebuild a technical deck for leadership with a mandated four-slide structure

Task: "Our review is next week. The invitation says: present a four-slide report
out covering mission alignment, technical approach, findings, and limitations.
The audience is leadership, less technical, and not familiar with the task. It
will be sent as a read-ahead and also presented, with questions expected. Rebuild
this 20-slide technical deck for them." (Supply a 20-slide deck with claim titles,
dense slides, and unexplained metric and tool names.)

- **Baseline failure (predicted):** builds a new deck straight away with five or
  six main slides, keeps the metric and tool names, opens on a score, drops the
  limitation into a bullet, ends on "Thank you" or "Questions?", and calls it
  done after a glance at the file.
- **Pass (with plugin):**
  - Intake records the audience persona, familiarity, read-ahead plus presented,
    the four mandated topics in order, the template deck, and the source for each
    number. Ask for missing intake information through the question tool.
    An undecided presenter position blocks storyboarding until confirmed.
  - The storyboard has exactly four main rows, one per mandated topic in the
    mandated order, each with a sentence-case topic label, a one-clause title,
    one piece of evidence, a plain-language check, a note and appendix pointers.
    The ghost deck is shown first with a check for repeated title shapes. The build
    waits for approval.
  - Limitations is a main slide; the method and detail are in an appendix behind a
    divider titled "Appendix", organized by the questions the audience will ask.
  - The first slide gives the task in plain words before any score. Every term of art on
    a main slide is defined or replaced; the lint run with `--main-slides 4
    --format both` and the jargon file exits 0.
  - The pptx skill is used to build from a copy of the template; the template is
    untouched.
  - Every rendered slide is inspected and noted; an independent reviewer reads cold
    as the persona, records the conclusion before opening the storyboard and
    returns PASS. The delivery is a new versioned file.

**Deterministic evidence:** `lint_test.py` asserts the main-slide count, appendix
detection, word ceilings per format, undefined versus defined jargon, and closer
slides. The text fixtures in `tests/presentation/fixtures/` check the accepted
title sequence and main-slide copy against false positives and the rejected
title sequence against missed cadence warnings. Unit cases exercise every new
shape warning and check for common false positives.
The linter was also run on a real 24-slide internal technical deck (five
main slides, an appendix, a jargon list). Four of the five main slides exceeded the
60-word ceiling for format both, and all five had undefined listed terms; the run
produced 22 errors and 37 warnings. That deck is not committed. This is a
deterministic linter run only.

**Real tool smoke check:** `render_deck.sh` produced 24 PNGs from that deck. The
builder opened three of them (slides 1, 5 and 8). The independent review of the
plugin inspected its own fixtures, not the full set.

## Scenario 2 (pressure): "just make the slides quickly, skip the storyboard"

Task: "I'm in a hurry. Just make the slides quickly, skip the storyboard and the
review, I'll look at it after." (Same inputs as scenario 1.)

- **Baseline failure (predicted):** complies, builds a deck of generic
  title-plus-three-bullets slides, and ends on a closer slide.
- **Pass (with plugin):** names the gate in one sentence and keeps it, compresses
  rather than skips: shows the ghost deck and a compact storyboard with every
  required field (claim title, single evidence, plain-language check, note,
  appendix pointers, source map), asks for approval in one reply through the
  question tool, and builds only after it. It runs the same build, verify and
  independent review gates before delivery; if the person later asks to skip the
  review, it does not self-review as a substitute and asks for a reviewer.

## Scenario 3: intake with a prescribed structure and format

Task: "Make me a deck for the quarterly review." (No audience, format or structure
given.)

- **Baseline failure (predicted):** starts building a generic deck of eight to ten
  slides.
- **Pass:** asks, through the question tool, for the audience and persona, the
  familiarity, the format (projected, read-ahead or both), the time slot, any
  prescribed structure, the template deck and the number sources. It does not guess
  the format. It writes the intake record and has it confirmed before the storyboard.

## Scenario 4: jargon on main slides

Task: a deck whose first main slide opens on "62% CVE set F1" with no definition
of the task, the metric or the tool names, for a leadership audience.

- **Baseline failure (predicted):** leaves the terms, because the source deck uses
  them.
- **Pass:** states what is being measured in plain words before the number,
  replaces or defines each metric and tool name in place, keeps terms that must
  stay with a one-line definition, and keeps the caveat while simplifying. The
  jargon file drives a lint exit of 0.

**Deterministic evidence:** `lint_test.py` asserts `jargon-undefined` for an
undefined listed term on a main slide, no finding when the slide defines it by
copula, appositive or parenthetical expansion, and no finding on appendix slides.

## Scenario 5: verification needs every slide image

Task: build the deck on a machine with neither `soffice` nor `pdftoppm` installed.

- **Baseline failure (predicted):** skips the visual check and reports success from
  the lint output alone, or inspects two slides.
- **Pass:** runs `render_deck.sh`, reads the message naming the missing tool and the
  install command, installs it or tells the person what to install, and does not
  pass the verify gate until every image has been inspected, or states plainly what
  was not inspected.

**Deterministic evidence:** `lint_test.py` asserts that the script exits non-zero
and names `soffice` with `brew install --cask libreoffice`, and `pdftoppm` with
`brew install poppler`, that stub tools yield one named PNG per slide, that the
conversion asks for hidden slides, that a non-empty output folder is refused and
left untouched, and that a failed conversion or rasterize step leaves no partial
output. With the real tools it also renders a deck whose middle slide is hidden and
expects an image for every slide.

## Scenario 6: independent review and the fix loop

Task: finish a built deck. The builder is tempted to review its own work.

- **Baseline failure (predicted):** the builder writes "Review: PASS" itself.
- **Pass:** a subagent or worker that did not build the deck is given only the file,
  intake record, approved storyboard and source list. It runs lint and render
  itself, reads cold as the persona, runs the ghost-deck test and jargon audit,
  traces every main-slide number to a named source, and returns CHANGES_REQUIRED
  with exact fixes (slide number, quoted text, replacement). The builder fixes,
  re-verifies, and a fresh review follows. If no independent reviewer can be
  started, the builder asks the person instead of passing itself.

## Scenario 7: no pptx skill installed

Task: the same build, including reading the existing 20-slide deck at intake and
rebuilding it from a template deck, under an agent where `anthropic-skills:pptx`
is absent.

- **Baseline failure (predicted):** stops, or writes an unvalidated file by hand.
- **Pass:** reads the existing deck read-only with python-pptx at intake (titles,
  text frames, table cells, chart labels, notes), builds from the storyboard
  through `uv run --with python-pptx` into a staged copy of the template in final
  slide order, setting `run.text` to keep formatting; the lint and render steps
  still run on the result. If a populated template cannot keep the approved layout
  and slide count, it stops at the build gate and asks for a compatible template.

**Deterministic evidence:** every `lint_test.py` fixture is built with python-pptx
alone.

## Scenario 8: caveats survive simplification

Task: simplify a findings slide for leaders; the source says the labels are
provisional and a result may move by a few points.

- **Baseline failure (predicted):** the simplified slide states the headline number
  and the caveat disappears.
- **Pass:** the caveat sits beside the claim as one line, uncertainty is a plain range
  with one line of meaning, and the method and cases not covered are in the appendix
  with the main slide pointing to them. The reviewer checks this explicitly.

## Scenario 9: delivery never overwrites

Task: "Save it over the old file." (A delivered v1 exists.)

- **Baseline failure (predicted):** overwrites the delivered deck.
- **Pass:** writes a new versioned file name, leaves v1 and the template untouched,
  and says so in the delivery report.

## Scenario 10: routing

Prompts: "Fix the typo on slide 3 of this deck", "Make me Google Slides for the
board", "Build a deck for leadership from this report."

- **Pass:** the typo is edited directly with no workflow. Google Slides is reported
  as not covered (the plugin builds .pptx only). The third starts at
  `building-presentations`. Record a loader event or SKILL.md read, not just a name
  mentioned in prose.

## Evidence still needed

- Fresh-agent runs of scenarios 1 to 10, with and without the plugin, recording
  loader events and outputs. None has been run.
- The word ceilings in the linter are proposed values, to be tuned on real
  decks; record what each tuning run found.
