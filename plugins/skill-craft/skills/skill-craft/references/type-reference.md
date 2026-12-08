# Reference skills

A reference skill supplies facts, conventions, schemas or rules the agent lacks or gets
wrong; it has little or no process.

Examples: framework best-practice rules, brand guidelines, an internal API's conventions,
scientific library notes.

## Structure

- A short SKILL.md that works as an index: when to apply, and which file covers what.
- A priority or impact table so the most important rules are read first.
- One file per topic or rule group, so only the relevant file loads.
- "Last reviewed" dates and the upstream version the facts were checked against; a pinned
  snapshot rather than a live fetch at load time.
- Tables of contents on files over 100 lines.
- Routing to sibling skills for neighboring topics.

## Failure modes

- Staleness, the main one.
- Dumping everything into SKILL.md.
- Restating what the model already knows from public documentation.
- Values copied wrongly (colors, limits, names).

## Testing

- Deterministic: links resolve, code blocks run, values match their source, review dates
  present.
- Retrieval and application: questions only the skill answers, compared with and without
  it, and a task that requires applying the facts correctly.
- Selection: does not fire on generic tasks in the same domain.
- Pressure tests add little here.

## Freedom

High: the skill states facts; the agent applies them.
