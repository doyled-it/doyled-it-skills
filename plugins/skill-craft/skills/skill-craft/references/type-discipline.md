# Discipline skills

A discipline skill enforces a practice the agent understands but skips when it is
inconvenient: writing the test first, finding the root cause before fixing, verifying
before claiming success. The failure is rationalization, not ignorance.

Examples: test-first development, systematic debugging, verification before completion.

## Structure

- One-line core principle, then the rule stated absolutely, in a short block that is
  easy to quote.
- "When to use", including "especially when" the pressure is highest (deadline, sunk
  cost, a fix that looks obvious).
- Numbered phases with gates ("do not start phase 3 until...").
- Loopholes closed by name: say exactly what does not count ("keeping the old code as a
  reference is not deleting it").
- A rationalization table with two columns, excuse and reality, every row taken from a
  baseline run.
- A red-flags list written as the agent's own thoughts ("this is too simple to test"),
  ending in one fixed action: stop and return to the first phase.
- A line that the spirit of the rule binds as much as its wording.
- Put the symptoms of temptation in the description, so the skill loads at the moment
  it is needed ("before writing implementation code").

## Failure modes

- Soft wording ("prefer", "consider") that the agent negotiates away.
- Unnamed loopholes and hybrid approaches the agent invents under pressure.
- Exemption clauses ("unless it is trivial") that reopen negotiation; express a real
  exception as its own condition on something observable.
- Using prohibition language for problems that are really about output shape (see the
  writing and design types).
- Emphasis everywhere: reserve strong language for the rules that earn it.

## Testing

- Pressure scenarios: three or more combined pressures (time, sunk cost, authority,
  exhaustion), concrete options to choose between, real file paths, framed as real work
  ("choose and act"), never as a quiz.
- Run without the skill first and capture rationalizations verbatim; run with it; add a
  named counter for every new rationalization; repeat until none appear.
- Consistency matters: a rule that holds in two of three runs is not holding. Run each
  scenario at least three times and report k of n.
- Selection tests on the temptation phrasing, not just the skill's topic.

## Freedom

Lowest. The rule, its order and its exceptions are fixed.
