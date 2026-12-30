---
name: writing-nonfiction
description: Use when writing, drafting, filling in or substantially rewriting nonfiction for people to read, such as a technical or status report, client or sponsor deliverable, white paper, findings write-up, essay, argument, blog post, article, explainer, data story or guide. Start here for any of these; it picks the type of writing and runs the process. Not for software documentation, READMEs, changelogs or release notes (use writing-software-docs), slides, code comments, commit messages, short chat replies, or fixing the wording of a few sentences (use writing-human-prose).
---

# Writing nonfiction

One process for every kind of nonfiction. The type of writing plugs into it: each type skill
says what to ask, how to shape the outline, what counts as evidence, how to write each section
and what reviewers should check.

Three rules hold throughout:

- **Files before prose.** Make the work folder first. Do not write a sentence of the document
  until the files its size calls for exist and the check script passes.
- **No evidence, no sentence.** A fact goes in the text only when the evidence file supports it.
- **Someone else reads it.** The text is not finished until an agent that did not write it has
  reviewed it.

Final text with no work files beside it is an unfinished job, however well it reads.

| Thought | Answer |
| --- | --- |
| "It's only two sections" or "only 800 words" | The type sets the size. Part of a report is still a report. |
| "All the facts are already in one file" | Then `evidence.json` takes minutes, and it shows which facts you left out. |
| "Nobody is here to approve anything" | Write the files anyway. See "When the person is not available". |
| "I read the skill, I can apply it as I write" | In our tests, three of three drafts written that way left no record to check, and two had no recommendations section although the contract asked for one. |
| "I only need the type skill and the prose skill" | Those cover wording. Load each phase's skill when you reach that phase. |

## 1. Pick the type

| The request | Load |
| --- | --- |
| A report for a sponsor, client, manager or mixed technical readers; a contract deliverable; a status, findings or evaluation report; a white paper | `writing-technical-reports` |
| Docs for people who use or build software | `writing-software-docs`, and follow its own process |
| An essay, personal argument, narrative or history; an annotated cultural archive | `writing-essays` |
| A blog post, explainer, data story, topic page or practical guide, usually on the web | `writing-web-articles` |

Break ties in this order. A named sponsor, manager or requirement means a report. A software
subject whose reader uses or builds it means docs. A personal line of argument means an essay.
Anything else on the web is a web article. If no type fits, use the nearest one and tell the
person which parts you dropped.

## 2. Pick the size

| Size | Use for | Phases | The person approves |
| --- | --- | --- | --- |
| Full | Reports, and anything with contractual, legal or public consequences | 1 to 8 | Brief, outline, final text |
| Standard | Essays and web articles | 1, 2, 3, 6, 8, then edit | Brief, outline |
| Short | Under about 800 words with low stakes. Never a report | Brief in one message, `evidence.json`, draft, one review | Brief |

Say which size you chose. The person can change it. In the standard size the
person approves the first outline. Update it after the evidence phase so every point has support,
and ask again only if the message changed.

## 3. Run the phases

Keep the state in a work folder so it survives a long session: `brief.md`, `outline.md`,
`evidence.json`, `draft.md`, `findings.md`. Put it near the deliverable and say where it is.
Keep it out of public repositories.

| Phase | Do | Done when |
| --- | --- | --- |
| 1. Brief | Load `planning-nonfiction`. Agree on the reader, their decision, the requirements and what is off limits | The person approves `brief.md` |
| 2. First outline | Each point is a claim to support or a question to answer | `outline.md` covers every requirement |
| 3. Evidence | Load `gathering-evidence`. Look for support and for what would prove each point wrong | Every entry has a status |
| 4. Revised outline | Rebuild the outline around what the evidence supports. Drop or narrow the rest | The outline check passes |
| 5. Outline attack | Load `reviewing-nonfiction`. A fresh agent attacks the outline | The person approves the outline with the findings beside it |
| 6. Draft | Write to the type skill's recipes with evidence tags. Load `writing-human-prose` for sentences | The draft check passes |
| 7. Section review | One fresh agent checks facts, another reads as the target reader | No blocking finding is open |
| 8. Whole-document review | A fresh agent checks the story, requirements, citations and consistency from start to finish | No blocking finding is open, and the person approves where the size calls for it |

## 4. Deliver

After the last review, run the edit pass in `writing-human-prose` once. Then, from the folder of
the `gathering-evidence` skill:

```bash
node scripts/evidence.cjs check --dir <work folder> --phase final    # --phase short for the short size
node scripts/evidence.cjs strip --dir <work folder> --out final.md
```

Fix what the check reports until it prints PASS. `strip` makes the copy without evidence tags;
do not write that copy by hand. Last, do the type skill's finish checks on the finished file
itself, rendered the way the reader will see it.

## When the person is not available

Run every phase and write every file. Where a phase needs approval, write down the choice you
made for the person, take the cautious option and go on. List those
choices at the top of your hand-off message, never inside the document.

If you cannot launch another agent, review the text yourself in a separate pass with the same
brief, and say in the hand-off that the review was not independent.

## Pieces that are also software

For an interactive page, this process owns the words, the evidence and how honestly the charts
present the data. Use `superpowers` for the build if installed. Share one brief.

## Stop if

- You are writing prose and `brief.md`, `outline.md` or `evidence.json` does not exist (full and
  standard sizes), or nobody approved the outline and the person is available.
- A sentence states a cause, purpose, comparison or consequence that no evidence entry contains.
- You are about to call the work done and no fresh agent has read it, you have not seen the check
  print PASS, or the final text still has tags such as `[E3]`.
