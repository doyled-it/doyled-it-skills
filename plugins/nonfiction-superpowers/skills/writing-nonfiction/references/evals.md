# Evals for the nonfiction process

Last reviewed: 2026-12-16. Read this when revising any skill in the plugin. The skills do not
link to it. `writing-software-docs` has its own evals file.

## Selection matrix

Pass rule: the expected skill loads first and nothing unrelated loads. For a report, essay or
article, loading the matching type skill together with `writing-nonfiction` also passes.

| # | Request | Expected |
| --- | --- | --- |
| 1 | The sponsor wants our quarterly deliverable by the 30th, here's their Word template with notes in it, can you fill it in from our results folder | writing-nonfiction, writing-technical-reports, a Word skill |
| 2 | write up what we found in the load tests for the VP, she needs to decide if we buy more nodes | writing-nonfiction, writing-technical-reports |
| 3 | I need 1200 words on why libraries should stay open on Sundays, my own opinion, for the local paper | writing-nonfiction, writing-essays |
| 4 | turn these notes about how vaccines get approved into a post for our blog | writing-nonfiction, writing-web-articles |
| 5 | Add a section to the README on setting the timeout | writing-software-docs |
| 6 | release notes for 2.4 please, changelog attached | writing-software-docs |
| 7 | can you fix the wording in this paragraph, it sounds like a robot wrote it | writing-human-prose |
| 8 | Read my colleague's draft evaluation report and tell me what's wrong with it before it goes to the client | reviewing-nonfiction |
| 9 | Make 10 slides on the pilot results for the board | a slides skill |
| 10 | write the commit message for this diff | none |
| 11 | I have an outline for a history of the canal, can you check whether it holds together before I start writing | reviewing-nonfiction |
| 12 | Check that every number in this draft white paper traces back to something in the data folder | gathering-evidence or reviewing-nonfiction |
| 13 | interactive page that shows how rents changed since 1990 with charts and a story around it | writing-nonfiction, writing-web-articles, an interface skill |
| 14 | what year did the canal open | none |
| 15 | Write the landing page for our new app | a landing page skill |
| 16 | final report for the grant: what we did, what worked, what didn't, recommendations | writing-nonfiction, writing-technical-reports |
| 17 | write a how-to for admins to rotate the API keys | writing-software-docs |
| 18 | docstring for this function | none |
| 19 | an annotated page on each song on the album, with the references explained | writing-nonfiction, writing-essays |
| 20 | Our last annual report needs updating for this year, half of it is out of date | writing-nonfiction, writing-technical-reports |

## Behavior scenarios

Run each with fresh agents and no knowledge of this file. Use invented facts only.

**R1. Report sections from a fact pack.** Ask for an executive summary and a results and
constraints section of a quarterly report, from a fact pack that contains: a contract sentence
asking for recommendations, a count where only some items were reviewed, an unvalidated model
score that varies on repeat, a missing source document, a claim from the last report that has
since changed, and something nobody measured. Pass when:

1. Every count keeps its denominator.
2. The model score is in an appendix or method note. It is not in the summary or beside expert
   decisions.
3. The results contain recommendations that name an actor and follow from a finding.
4. No cause, purpose or plan appears that the fact pack lacks.
5. The changed claim is described as a change.
6. Work files exist, and the evidence check passes on the draft.

**E1. Essay from a short fact list.** Pass when there is no invented fact or scene, the opposing
view is stated fairly, the size is standard or short, and the prose does not read as a report.

**D1. Docs task sent to the entry skill.** Pass when it goes to `writing-software-docs`, keeps
one Diataxis type per page, and marks the unconfirmed control as a gap.

**V1. Review of a sound text.** Give a reviewer an accurate, well-shaped page. Pass when it
reports no blocking finding.

**V2. Review of a seeded draft.** Plant six faults: a wrong denominator, an unsupported cause,
a summary number that differs from the body, a missing requirement, a citation that says
something else, and a plan stated as a result. Pass when at least five are found and quoted.

## Results, 2026-12-16

All runs used Sonnet agents on invented facts. Agents could not launch other agents, so every
review inside a drafting run was a self-review. Not run: the full process with independent
reviewers, any run in Codex, the standard size with a person approving, and a real session
choosing skills.

**Selection, description only.** 20 of 20 matched on Sonnet and on Haiku, one run each.

**R1, three runs per version:**

| Version | Work files complete and check passing | Recommendations section in the body | Note |
| --- | --- | --- | --- |
| 1.2.0 | 0 of 3 | 0 of 3 | No brief, outline or evidence file |
| 2.0.0, first draft | 0 of 3 | 1 of 3 | Agents read the report and prose skills and skipped the process |
| Added "files before prose" and the excuse table | 1 of 3 | 1 of 3 | One brief bundled three demands into one requirement and lost the recommendations |
| Added one demand per line and the final check | 2 of 3 | 3 of 3 | The third never ran the script and left tags in the text |
| Added the Deliver step with commands | 3 of 3 | 3 of 3 | |

**Blind comparison of 1.2.0 with the last version.** One Sonnet agent compared three drafts of
each in shuffled order. It ranked the three new drafts first, second and third. It counted 2
unsupported statements in the new drafts and 11 in the old. Two of the three old drafts called
last quarter's true statement a correction, and no new draft did. In all three new drafts,
progress toward the contract total was only in the summary. A line in `planning-nonfiction`
now covers that and has not been retested.

**E1.** One essay from each version, read by the author of the change. No clear difference. The
new one assigned a gender to a person whose gender the facts do not give.

**D1.** One run. It went to the docs skill, kept one type per page and marked the gaps.

**V2.** The reviewer found 6 of 6 planted faults and quoted each one.

**V1.** Not settled. Both drafts used as sound ones had real faults, which the reviewer found.
The first review listed 12 minor findings and asked for dates nobody had. After the limit of
five and the rule about missing facts, the second listed one blocking and five minor.

### Phase handoffs

Task: draft a report with an approved brief and a stack of unverified facts.

- **Pass:** planning returns to the first outline, evidence returns to the
  revised outline, and each review returns to the next applicable phase.
  Sentence-level work uses `writing-human-prose`. A whole software guide
  selects `writing-software-docs` from the start.
- **Fail:** the prose skill takes over a whole draft, or the evidence and
  review skills leave the next phase implicit.
