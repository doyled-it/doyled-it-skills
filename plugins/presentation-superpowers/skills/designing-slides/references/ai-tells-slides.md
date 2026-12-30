# Slide AI tells and their fixes

This catalogue covers only what is specific to slides and decks. Sentence-level
tells (em dashes, "not just X but Y", summary kickers, rule-of-three padding,
trailing -ing clauses, the banned-word list, throat-clearing, puffery,
fake-strong copulas, synonym cycling) belong to the `writing-human-prose`
skill. Run that skill's second pass on all slide and note text. The linter's
word list is kept consistent with it, and a test enforces that.

## How much to trust this list

There is no controlled study of what makes a deck read as AI-generated. The
deck tells below come from vendor blogs and practitioner posts. They agree with
one another, which raises confidence a little, but the sources share market
incentives (many sell the cure). Evidence strength is labelled on every tell:

- **Study**: peer-reviewed or preprint with data.
- **Guide**: an authoritative editorial or reference guide.
- **Practitioner**: a vendor or practitioner opinion. Treat as a hypothesis.
- **Judgment**: no source found; kept as a house rule.

Prose evidence, and what it does not show: in a study of 300 nonfiction articles,
expert annotators often cited vocabulary cues (Russell, Karpinska, and Iyyer, ACL
2025, arxiv.org/abs/2501.15654). Kobak et al. found shifts in word frequencies in
biomedical abstracts (*Science Advances* 2025, arxiv.org/abs/2406.07016). A
separate experiment tested feedback and calibration of readers' beliefs about AI
style (arxiv.org/abs/2505.01877). None of these validates a deck classifier, so
use this checklist as an editing aid. The numeric lint thresholds are house
heuristics.

Limits. Word lists age with each model generation, so version the list and recheck
yearly. Single hits are weak evidence; the linter reports a cluster of three or
more word hits on one slide (scaled per 500 words on long text) as an error and a
single hit as a warning, a proposed threshold. Use the word list to find passages
worth rewriting, and read the slide titles in order to see whether the argument
holds.

## Structure and content

| Tell | Evidence strength | Fix | Linter |
|---|---|---|---|
| Uniform 3 to 4 bullets per slide, each opening with a verb | Practitioner (2Slides, vendor, uncited statistics) | Vary the shape: a slide with no bullets, a single chart, two points, one full sentence | `bullet-count-uniform` |
| Uniform bullet length | Practitioner (2Slides) | Let length follow content; start some bullets with a noun or a number | `bullet-length-uniform` |
| Title plus bullets on every slide | Practitioner (2Slides; Superdots on dev.to) | Vary layouts: one chart, two-column comparison, one large number | not checked |
| "Title Case, About Six Words: With a Colon Subtitle" titles | Practitioner (2Slides) | One sentence claim per title, sentence case | `title-colon-share`, `title-case` |
| Label titles ("Results", "Overview") instead of claims | Practitioner (Ball; Storytelling with Data), consistent with Alley | State the takeaway as a sentence with a verb | `title-not-sentence`, `title-generic` |
| Question titles | Practitioner (Storytelling with Data) | State the answer | `title-question` |
| All-caps topic labels above titles | Practitioner (Plus AI, vendor) | Set the small topic label in sentence case | `label-all-caps` |
| A comma before a pivot word, a reason after "because", or a final list of three items in a title | Briefing practice | Put reasons and lists in the body and state the claim in the title | `title-comma-pivot`, `title-reason`, `title-final-list` |
| Adjacent titles repeat a template or adjacent main-slide titles repeat a substantive opening | Briefing practice | Read the titles aloud in order and revise the claim wording where the repetition distracts | `title-repeated-opening`, `title-repeated-template` |
| A run of short sentences in a text frame or the notes | Editorial judgment | Restore the connection between related ideas and keep the facts | `short-sentence-run` |
| Generic title slide ("Quarterly Business Review"), generic hooks ("In today's fast-paced world") | Practitioner (2Slides, Superdots) | Put the real subject and the answer on the first slide | `opener-cliche` for the hook |
| Closer slide "Thank You" or "Questions?" | Practitioner (Superdots, 2Slides) | Close on the decision or the ask | `closer-slide` (error) |
| "Key Takeaways", "Summary", "Agenda" filler slides that restate or preview | Judgment (no source for "Key Takeaways"; the filler-slide idea is Superdots) | Cut, or say what the slide concludes | `title-generic` |
| Padding to hit a requested slide count; slides that restate the previous slide | Practitioner (Superdots) | Cut. If the meeting prescribes a count, move extras to the appendix | `main-count` |
| Bold lead-in plus colon on each bullet | Guide (Wikipedia, bold-label lists in prose) applied to decks by judgment | Plain sentences, no bold labels | `bold-lead-in-share` |
| Vague claims ("committed to driving results"), invented statistics, cliches (leverage, synergy, paradigm) | Practitioner (2Slides, Superdots) | One concrete number per claim, each traced to a named source; plain verbs | `ai-banned-word`, source-line check |
| Team or market slides that list credentials or market size with no reasoning | Practitioner (The Recursive) | State the judgment the numbers support | not checked |
| Speaker notes that hedge or reveal guessing ("may", "assuming", "placeholder") | Practitioner (Superdots) | Notes state the spoken claim, the source, and the exact caveat | not checked; reviewer reads notes |
| Flattened hierarchy: similar font sizes, weights, and spacing everywhere | Practitioner (Beautiful.ai, vendor, summary read only) | One type system from the slide master; title clearly larger than body | not checked |

## Visual

| Tell | Evidence strength | Fix |
|---|---|---|
| Italic serif flourish ending a sans title; small colored accent bar on every block; accent colors changing slide to slide | Practitioner (Plus AI, vendor) | Use the template's title style and keep the master palette |
| Dashboard-style row of oversized stat tiles of equal weight | Practitioner (Plus AI) | One number that carries the claim, large, with the reason beside it |
| Warm cream background with muted red accents; "mid-palette" colors; gradient title slides | Practitioner (Plus AI, 2Slides, Superdots) | Use the organization template's palette. No gradients |
| Row of three evenly sized icon cards; generic icons (lightbulb, handshake, gear); one icon style used identically throughout | Practitioner (Superdots, 2Slides) | Drop the icons; use a real screenshot, chart, or diagram when a visual is needed |
| Glossy 3D, over-saturated, or teal-and-orange images; too-perfect stock photos; decorative visuals that carry no information | Practitioner (2Slides, Superdots) | No decoration; Mayer coherence says cut material that does not help the point |
| Dramatic fly-in animations; inconsistent footers | Practitioner (Superdots, 2Slides) | No animation; footers come from the layout, never from the slide |
| Emoji bullets | Judgment (the house rule; no source found as a named tell) | Never use emoji; the linter fails them (`emoji`) |

None of the visual tells is linted: python-pptx cannot see them reliably.
They are checked by looking at the rendered slides.

## Charts

Evidence for chart tells specifically is thin; the design rules behind the fixes
are well established.

| Tell | Evidence strength | Fix |
|---|---|---|
| Library default styling, default palettes that fail color-blind checks, color as decoration, little annotation | Practitioner (Golden Software; search summaries) | Gray plus one highlight color; annotate the key point. Delegate to `dataviz` |
| Native editable charts replaced by images of charts | Practitioner (Velez, Storytelling with Data) | Native charts with the data attached, direct labels with values, solid lines for actuals and dashed for projections |
| Titles that describe ("Results by model") instead of state | Practitioner (Storytelling with Data, Ball) | Title states the finding |
| Rainbow palettes for ordered data | Study (Borland and Taylor 2007; Ware 2023 argues the real issue is irregular luminance) | Single-hue or perceptually ordered ramp |
| Truncated bar axis exaggerating a small difference | Practitioner (search summary, source not read) | Bars start at zero |
| Chart images with round invented numbers | Practitioner (Plus AI) | Supply real data; every number traces to a named source |
| Legend where one to four series could be directly labelled | Practitioner (Velez example) | Direct labels |

Chart checks are made by inspection in review, not by the linter. The linter
does check that a chart, table, or number-heavy slide carries a visible
`Source:` line (`source-line-missing`, a warning).

## What the linter checks, and what it cannot

Hard errors (a deck cannot ship with these): dash used as punctuation,
emoji, chatbot residue, generic AI openers, closer slides, words from the
banned list, a cluster of AI-vocabulary hits, a missing or duplicate title, a
main slide over its word ceiling, text below the caption floor, a wrong
main-slide count, a main slide with no notes (projected or both), and a listed
term of art with no definition on a main slide.

Warnings (fix or justify): label or long or title-case titles, all-caps labels,
title pivots and reasons, final lists and repeated adjacent openings or templates, short
sentence runs,
negative parallelism, trailing -ing clauses, fake copulas, vague connection
language, puffery, hedging disclaimers, summary closers, uniform bullets,
bold lead-ins, title-colon form, a single AI-vocabulary word, text below the
body floor on a main slide, an appendix slide over its ceiling, and a missing
source line.

The linter reads text and run-level formatting only. It cannot see layout
sameness, icon cards, accent bars, stock images, animation, contrast, overlap,
overflow, or whether the argument is hollow. Those are caught by inspecting
every rendered slide and by the independent review.

## Remedies that work (apply during storyboard and build)

1. Put the speaker's own claim in each headline: the sentence you would say to
   introduce the slide. (Plus AI; Ball.)
2. Swap abstractions for specifics: one concrete number per key point, each
   traced to a source. (2Slides; Superdots.)
3. Plain verbs for vendor verbs. Delete any phrase you would not say aloud to a
   colleague. (2Slides.)
4. Break rhythm on purpose: vary bullet counts and lengths, write a full
   sentence on some slides. (2Slides.)
5. Vary layout: a full-width chart, a two-column comparison, one large number.
   (2Slides; Plus AI.)
6. One type system and one or two accents from the template, enforced by the
   slide master. (Plus AI.)
7. Fewer slides: cut filler, restatements, and overview slides; move detail to
   the appendix. (Superdots.)
8. Close on a specific ask or decision. (Superdots; 2Slides.)
9. Include the human judgment the model cannot supply: which problem, what the
   numbers mean for this audience, what the team learned. (The Recursive.)
10. Read the text aloud and rewrite anything that sounds like a LinkedIn post.
    (2Slides.)

Not linted because the evidence is low confidence: the mid-2026 vocabulary
shifts listed on Wikipedia's "Signs of AI writing" page (quietly, steady,
dependable, prioritize, practical, matters as filler). Wikipedia's own unreliable
indicators also apply here: perfect grammar, mixed register, and transition
words in isolation are not evidence on their own.
