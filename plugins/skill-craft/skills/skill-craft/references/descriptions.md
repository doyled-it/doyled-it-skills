# Descriptions

Last reviewed: 2026-12-07.

The agent sees every installed skill's name and description and nothing else when it
decides what to load. The body is invisible until after that decision, so "when to use"
lives in the description and nowhere else.

## The shape

1. Open with "Use when" and the situations that should load the skill: the task, the
   symptoms ("tests are flaky", "the build hangs"), error text, file types and the words
   a person would type, including requests that never name the domain.
2. Add what makes it distinct from its siblings and the tie-breaks ("for slide decks use
   X instead"; "load together with Y").
3. Stop. Do not summarize the workflow or list the steps. Agents follow a summary in the
   description instead of reading the body (observed in superpowers' testing). A short
   capability noun phrase is fine; a process summary is not.

Example: "Use when a test passes locally but fails in CI, or fails intermittently, before
changing the test. For a consistently failing test use systematic-debugging instead."

## Limits

- At most 1,024 characters (Agent Skills specification). Claude Code truncates each
  listing entry, description plus `when_to_use`, at 1,536 characters and drops
  descriptions of rarely used skills when the listing budget is exceeded; Codex shortens
  and then omits skills past its budget. Front-load the key triggers.
- No angle brackets; quote the value or use a `>` block if it contains ": ".
- Third person or imperative "Use when"; never "I can help" or "you can use".

## Names

- Lowercase letters, digits and hyphens, up to 64 characters, matching the folder name.
- Say what it does (a verb or gerund for processes, a noun for references); avoid
  `helper`, `utils`, `tools`, `documents`.
- Make it unique on its own: Claude Code shows `plugin:skill`, but Codex and shared
  installs can show the bare name.

## Undertriggering and overtriggering

- Agents tend to undertrigger, and they skip skills for tasks they can do in one step. Be
  a little insistent about the situations, and test with substantive requests.
- Overtriggering shows up as the skill loading for nearby but wrong tasks; add the
  boundary ("not for X") rather than deleting triggers.
- Check both with the selection matrix in `skill-testing`, including the sibling skills
  that compete for the same requests.
