---
name: gathering-evidence
description: Use when a document's claims must be researched, sourced, cited or traced to evidence, when building or checking an evidence file, when facts come from run outputs, code, meetings or earlier reports as well as publications, or when checking that every number in a draft has support. Normally loaded by writing-nonfiction.
---

# Gathering evidence

Produces `evidence.json`, the record every sentence is later checked against.

## The evidence file

A list of entries:

```json
[
  {
    "id": "E1",
    "claim": "Reviewers approved none of the three drafts from 12 March.",
    "type": "internal",
    "source": "reviews/2026-03-12.md",
    "locator": "lines 14-22",
    "quote": "none acceptable as drawn",
    "status": "supported",
    "limits": "one reviewer"
  }
]
```

| Type | Use for | Locator |
| --- | --- | --- |
| `published` | Papers, laws, standards, web pages | Page, section or paragraph, and the link in `source` |
| `internal` | Earlier reports, notes, reviews | Page, heading or line |
| `run` | Output of an experiment or tool | File plus row, key or run id |
| `code` | How the system behaves | File and line, at a commit |
| `interview` | What someone said | Date, role and time in the recording |
| `calculation` | Arithmetic on other entries | The formula, naming the entries it uses |
| `person` | Confirmed by someone for this document | Who and when |

Status is `supported`, `partial` (then `limits` is required), `contradicted` or `unsupported`.

## Rules

- Open the source. A search result, an abstract or your memory is a lead. If the abstract is
  all you could open, say so in `limits`.
- Write the claim as narrowly as the source does: how many, which version, when. Keep its
  denominator.
- Copy the words or the value that support it into `quote`. If nothing in the source can be
  quoted, it does not support the claim.
- For each main point, look once for what would prove it wrong. Record that too.
- Causes, purposes and comparisons are claims. "The plan is to test X" does not support "X is
  being tested so that Y".
- When two sources disagree, record both and say which one you trust and why.
- Check claims taken from an earlier edition again. The system or the facts may have changed.
  Something that was true then and has changed is an update. It is not a correction.
- A score that a model assigned is evidence about the score. It supports a claim about quality
  only if someone has compared it with human judgment.
- Keep private details (names, account data, internal links) out of the claim text.

For a large search, send separate agents to separate questions. Give each one the questions, the
allowed sources and this entry format. Open the sources behind your most important claims
yourself before you rely on them. Keep the person's private details out of search queries.

## Tags in the draft

Put the tag after the sentence it supports: `Two of four drafts were reviewed. [E1]`. Use
`[E1, E3]` for two entries. A tag covers its own sentence or table row only. Use
`[none: reason]` for a sentence whose number is not a factual claim.

## The check script

Run it from this skill's folder with Node 18 or later:

```bash
node scripts/evidence.cjs check --dir <work folder> --phase outline   # after the first outline
node scripts/evidence.cjs check --dir <work folder>                   # after the evidence and draft phases
node scripts/evidence.cjs check --dir <work folder> --phase short     # short size: no brief or outline file
node scripts/evidence.cjs check --dir <work folder> --phase final     # before delivery; needs findings.md
node scripts/evidence.cjs strip --dir <work folder> --out final.md    # clean copy without tags
```

It finds numbers with no tag, tags with no entry, outline points with no evidence, and
requirements nothing covers. It exits with 1 when there are problems and 2 when a file is
missing or broken. Add `--list-untagged` to see every sentence with no tag.

A pass means the links exist. The script reads patterns, so it can miss a number written in an
unusual way, and it treats numbers after words such as Figure, Form or Section as references. Whether an entry supports its sentence is for the reviewer.

## Citations the reader sees

The type skill says what readers see. Whatever the style, every reference in the document was
opened by someone, its title, author, year and link match the source, and nothing is cited for
more than it says.

## Return to the writing workflow

After evidence gathering, return to `writing-nonfiction` and follow the chosen size.

- Full: revise the outline in phase 4.
- Standard: update the approved outline around the evidence, then draft in phase 6.
- Short: draft directly, then run the single review.
