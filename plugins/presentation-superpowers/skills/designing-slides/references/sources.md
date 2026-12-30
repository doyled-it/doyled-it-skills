# Sources for designing-slides

Every rule in `designing-slides` traces to an entry here. Evidence strength is
stated per entry and is not inflated:

- **Study**: measured results from experiments or data (still check the sample).
- **Guide**: a standard, regulation, investigation report or reference guide.
- **Practitioner**: a book, essay or blog by someone who builds decks. It
  records experience and taste, not measured effect.

"Checked" says whether the research pass read the page or only knew the work.
Entries marked "background, not re-verified" must be checked against the
source before anyone quotes them.

Two limits apply to the whole list. Almost no study tests briefing decks for
decision makers; the experiments below use students or survey samples. And no
evidence-backed words-per-slide number exists, so the linter's ceilings are
labelled "proposed".

## Structure and flow

### 1. Lead with the answer after one line of context

- Evidence strength: practitioner consensus, weak experimental data.
- Minto, *The Pyramid Principle* (the McKinsey pyramid and SCQA: situation,
  complication, question, answer). Checked: secondary summaries read
  (managementconsulted.com/scqa-framework, thinkinsights.net/strategy/pyramid-principle,
  Monash guide on the Minto approach); the book itself is background, not
  re-verified. Sources disagree on first publication (1985 or 1987).
- BLUF: AR 25-50 (Army correspondence regulation, 2020 edition) and the
  PlainLanguage.gov guidance to state the purpose and main point up front.
  Checked: that the regulation exists; its BLUF wording was not read.
- Disagreement: Bryan Garner argues for problem first, answer next
  (ABA Journal, "Should the bottom line be up front, only with context?").
  Resolution used here: one line of context, then the answer, which is
  SCQA's S and C compressed.

### 2. Titles are full-sentence claims, and the titles alone tell the story

- Evidence strength: study for assertion titles with visual evidence (see 4),
  practitioner for the title-only read-through.
- Alley, assertion-evidence.com: succinct messages (assertions) rather than
  phrase topics. Checked: page read.
- Ghost deck and skim-the-titles test: Knaflic, "horizontal logic"
  (storytellingwithdata.com, 2013) and consulting-community practice
  (umbrex.com storylining guide). Checked: search listings only. Not
  verified: that any consulting firm publishes the term "ghost deck". Cite
  Knaflic and Minto, not the firms.
- Question titles read as uncertainty: Storytelling with Data, "Be careful
  using questions as slide titles". Practitioner.

### 3. Plan on paper first

- Evidence strength: practitioner.
- Reynolds, *Presentation Zen*, ch. 3 "Planning Analog" (settle message and
  order before opening the slide tool; one note equals one slide). Duarte,
  "advanced stickynoting" (duarte.com/blog). Checked: search results.

## Slide design

### 4. One claim per slide, with the evidence shown as a visual

- Evidence strength: study (one research group, student samples), plus
  practitioner convergence.
- Garner and Alley (2013), *International Journal of Engineering Education*
  29(6), 1564-1579: 110 engineering students; the assertion-evidence group
  showed better comprehension, fewer misconceptions, lower reported
  cognitive load, and higher one-week delayed scores including
  higher-order questions. Checked: via search summary.
- Weaker evidence from the same group: Wolfe, Alley and Garner (2012) found a
  positive trend for complex concepts that was not statistically
  significant; a 2011 ASEE paper found topic-subtopic slides did not score
  significantly lower. No independent replication was found.
- Cognitive load: Sweller (1988), *Cognitive Science* 12. Background, not
  re-verified. NN/g (web reading, not slides): most users scan. Extrapolation
  to slides is not tested.

### 5. Coherence, signaling, and the limits of redundancy

- Evidence strength: study (lab studies on instructional material, not
  briefings).
- Mayer, *Multimedia Learning* (2nd ed., Cambridge UP, 2009). Reported effects
  from Mayer's own summary, not cross-checked: coherence supported in 18 of
  19 tests (median d about 0.86); signaling 26 of 28 (d about 0.70);
  redundancy 8 of 12 (d about 0.10, weak, and about narrated graphics with
  on-screen captions, so it applies to a presenter reading slides only by
  analogy). Do not over-apply redundancy.
- Checked: search summary (unh.edu research-based principles summary); single
  source.

### 6. Density depends on whether the deck is projected or read

- Evidence strength: practitioner, with a real disagreement.
- Reynolds (coined "slideument"): one artifact that tries to be both a
  projected deck and a read document serves neither. Background, not
  re-verified.
- Tufte, "The Cognitive Style of PowerPoint" (*Beautiful Evidence*, 2006):
  default slide style fragments reasoning; prefers dense, self-contained
  documents. Excerpt read via search. Farkas wrote a rebuttal.
- Alley, Reynolds and Duarte favor sparse slides with one visual.
- Resolution used here: choose by use. Projected uses a short claim and one
  piece of evidence, with the full source, caveat and spoken explanation in
  the notes. Read-ahead is self-contained with titles that carry the
  argument. A deck that is both gets a self-contained single claim per
  slide and the notes.
- Word counts: no evidence-backed number. Kawasaki's 10/20/30 is a venture
  pitching heuristic (background, not fetched). The linter ceilings are
  "proposed".

### 7. Text size

- Evidence strength: practitioner guidance for suggested text sizes.
- Alley recommends about 18 pt minimum (background, not verified; the
  assertion-evidence.com page states no sizes). The pptx skill suggests 14 pt
  for body text and 10 pt for captions, and the linter uses those two numbers
  (a warning below 14 pt on a main slide, an error below 10 pt). A quick
  glance from the back of the room is a proposed visual check. The linter sees
  explicit run sizes only.

## Data on slides

### 8. Declutter, then use one highlight color

- Evidence strength: practitioner for decluttering, study (Mayer signaling,
  above) for directing attention.
- Knaflic, *Storytelling with Data* (Wiley, 2015), ch. 3 clutter and ch. 4
  focus. Checked: search results and the publisher handout.

### 9. Chart choice, data-ink, takeaway titles

- Evidence strength: practitioner.
- Tufte, *The Visual Display of Quantitative Information*; Knaflic ch. 2 and
  ch. 7. Background, not re-verified. The claim that the chart title should
  state the takeaway rests on the book's "focus attention" and "tell a
  story" chapters and on Alley.
- Practitioner fix patterns for AI-built charts (native editable charts,
  direct end-of-line labels, solid for actuals and dashed for projections):
  Velez, storytellingwithdata.com. Chart construction itself is delegated
  to the `dataviz` skill.

### 10. Uncertainty as a plain numeric range, with one line of meaning

- Evidence strength: study.
- van der Bles, van der Linden, Freeman and Spiegelhalter, "The effects of
  communicating uncertainty on public trust in facts and numbers", PNAS
  2020 (pmc.ncbi.nlm.nih.gov/articles/PMC7149229). Five experiments,
  including a preregistered national replication: a numeric range signaled
  uncertainty at a minor cost to trust; a single word such as "estimated"
  went unnoticed; a long verbal caveat registered but lowered trust more.
  A follow-up on COVID statistics found bare statements that uncertainty
  exists, without quantification, reduced trust in the numbers and their
  source. Checked: search results. The evidence is about text and numbers,
  not chart glyphs; how to explain an error bar to managers is background,
  not re-verified.
- Review (2019): pmc.ncbi.nlm.nih.gov/articles/PMC6549952.

## Technical briefings for decision makers

### 11. A deck is not the only record of a consequential finding

- Evidence strength: guide (accident investigation report).
- Columbia Accident Investigation Board Report, Volume 1 (2003), p. 191 on
  presentation slides in place of technical reports and p. 201 on the key
  foam-strike chart ("The choice of headings, arrangement of information,
  and size of bullets on the key chart served to highlight what management
  already believed"). Checked: quotations as reproduced at
  edwardtufte.com; not read in the CAIB PDF directly. The slide's own text
  was not verified.

### 12. Keep the main caveat beside its claim, method on one slide, the rest in the appendix

- Evidence strength: inference, not a finding. It combines the CAIB lesson
  (qualifications lost in low-hierarchy bullets), Mayer's segmenting
  principle, and the PNAS result above. No briefing guide on appendix
  practice was retrieved. Open gap: government and defense briefing guides
  (RAND briefing guidelines, Army TC 6-0, DTIC briefing slides) were not
  located.

### 13. Appendix organized by the audience's likely questions

- Evidence strength: practitioner judgment, the same inference as 12. No
  source found for question-ordered appendices specifically; the rule is
  adopted because interrupted meetings reward being able to point to the
  answer.

### 14. Speaker notes carry the spoken story, the source, and the exact caveat

- Evidence strength: practitioner, plus Mayer segmenting and redundancy
  (do not read the slide aloud). No dedicated empirical study retrieved.
  Reynolds is background, not re-verified.

### 15. Consistent visual grammar

- Evidence strength: practitioner. One color means one thing across the deck,
  one chart type per comparison, fixed positions for title, evidence and
  takeaway. Knaflic and Tufte small multiples (background, not
  re-verified).

## Accessibility

### 16. Unique titles, alt text, contrast, no color-only meaning

- Evidence strength: guide.
- Microsoft, "Make your PowerPoint presentations accessible to people with
  disabilities"; JMU digital accessibility PowerPoint guide; WebAIM
  PowerPoint techniques. Checked: search results.
- Contrast 4.5:1 for normal text and 3:1 for large text is WCAG 2.1 AA. The
  PowerPoint Accessibility Checker does not reliably test contrast, so
  check it by eye, including text over images.
- Color-blind-safe palette: Okabe and Ito (jfly.uni-koeln.de/color).
  Background, not re-verified. Section 508 guidance (section508.gov) was
  not fetched.

## Plain language for non-experts

### 17. Define or replace every term of art on a main slide

- Evidence strength: a program requirement, with indirect support.
- The requirement comes from the feedback that motivated this plugin:
  leadership asked for slides that are "more human digestible", and a
  review of a real deck found metric names and tool names that the
  audience had to ask about. Indirect support: cognitive load theory
  (Sweller, background) and Mayer coherence (above) say unexplained
  material is extraneous load. No study tests jargon on briefing slides.
  Treat the rule as practitioner judgment backed by direct feedback, and
  let the cold-read review test it on each deck.
- Plain language guidance: PlainLanguage.gov (state purpose and main point
  up front; checked via search snippet).

## Slide AI tells

See `ai-tells-slides.md`. Its evidence is vendor and practitioner writing,
plus two studies on prose (Russell, Karpinska and Iyyer, ACL 2025,
arxiv.org/abs/2501.15654; Kobak et al., *Science Advances* 2025,
arxiv.org/abs/2406.07016) and the SlideAudit taxonomy
(arxiv.org/abs/2508.03630, not read in full).

## Source disagreements, summarized

1. Slide density: Alley, Reynolds and Duarte (sparse, one visual) against
   Tufte (dense, evidence-rich). Resolved by purpose, projected or read.
2. BLUF against context first: resolved as one line of context, then the
   answer.
3. Redundancy: Mayer's own effect is small; do not over-apply it.
4. Assertion-evidence: one research group, student samples, one study
   significant for comprehension and others only trends.
5. Dates and origins (Minto 1985 or 1987; the BLUF attribution) conflict in
   secondary sources.

## Gaps not closed

- No government or defense briefing guide was retrieved.
- Knaflic's takeaway-title claim, Duarte's *DataStory* and *slide:ology* were
  not verified from the text.
- Font size and words-per-slide numbers are heuristics.
