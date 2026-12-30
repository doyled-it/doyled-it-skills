# File format skills

A file format skill produces or edits a structured or binary file (word processing,
spreadsheets, slides, PDF, images, archives) where silent corruption is the main risk.

## Structure

- A table that routes the task: create, edit or read, each with its approach.
- A short list of the library's footguns ("the model knows the API; these are the traps").
- A mandatory verification step: render to an image or PDF and look at it, or reopen it
  with a validator, before reporting done.
- An unpack, edit, repack pipeline with a validator script for edits of existing files.
- Sub-guides loaded only for the branch in use (forms, tracked changes, charts).
- Dependencies stated; untrusted input handled safely (for example, extracting archives
  without following symlinks).
- Routing rules against sibling format skills ("not for PDFs; use the PDF skill").

## Failure modes

- Output that opens in one viewer and breaks in another.
- Cosmetic fixes that hide a problem (shrinking type to fit a page limit).
- Edits that drop tracked changes, comments or styles.
- Trigger clashes between format skills.

## Testing

The most deterministic type: round-trip validation (schema or XSD validators, reopen in a
second application), golden-file diffs, render and inspect for layout. Fixtures must
cover editing existing files, not just creating new ones. Selection tests use near-miss
negatives (a plain-text table, a web page, another office format).

## Freedom

Low for file mechanics, high for content.
