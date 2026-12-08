# UX principles

Last reviewed: 2026-12-07. These are stable; the sources below change rarely.

## Nielsen's ten heuristics, as checks

Source: https://www.nngroup.com/articles/ten-usability-heuristics/

1. Visibility of system status: every action gets visible acknowledgement.
2. Match the real world: the person's vocabulary, not internal or system names.
3. User control and freedom: undo, cancel and a way back from every state.
4. Consistency and standards: same word, same place, same behavior.
5. Error prevention: constraints, good defaults, confirmation only for irreversible actions.
6. Recognition rather than recall: show options and recent values.
7. Flexibility and efficiency: shortcuts, defaults and bulk actions for frequent users.
8. Aesthetic and minimalist design: every extra element competes with the relevant ones.
9. Help people recognize, diagnose and recover from errors.
10. Help and documentation: short, searchable, task-focused.

## Laws of UX that change decisions

Source: https://lawsofux.com/

- **Fitts:** time to hit a target grows with distance and shrinks with size. Make
  primary actions large and near where the pointer or thumb already is.
- **Hick:** decision time grows with the number and complexity of choices. Cut,
  group, preselect a default, disclose progressively. Hiding everything in menus is
  not the fix; hidden options are slower to find.
- **Jakob:** people spend most of their time in other products and expect yours to
  work the same way. Use common patterns; spend novelty where it pays.
- **Doherty threshold:** productivity rises sharply when the system responds within
  about 400 ms. Treat 400 ms as the ceiling for "feels interactive" and 100 ms for
  direct manipulation.
- **Miller (contested use):** the "seven plus or minus two" finding is about short-term
  recall, not how many items a visible menu may hold; later work suggests about four
  chunks. Use it to chunk information and avoid making people carry it across screens,
  not to cap navigation at seven items.
- **Tesler:** complexity cannot be removed, only moved. Absorb it in the system with
  smart defaults, detection and lenient parsing.
- **Peak-end:** people judge an experience by its peak and its end. Polish completion
  screens and error recovery.
- **Postel:** be liberal in what you accept (phone numbers with spaces, pasted
  values with stray whitespace) and strict in what you send.
- **Goal gradient:** show progress toward completion; people speed up as they near it.
- **Von Restorff:** one clearly primary action per view stands out; several do not.
- **Proximity and common region:** group with spacing first, then backgrounds, and
  borders last.

## Response-time limits

Source: https://www.nngroup.com/articles/response-times-3-important-limits/

- 0.1 s: feels instant; no indicator needed.
- 1 s: flow of thought holds, but the delay is noticed.
- 10 s: the limit of attention; beyond it people switch tasks. Show progress with an
  estimate, allow cancel, and let the work continue in the background.

## Cognitive load and progressive disclosure

- Remove extraneous load: decoration, inconsistent patterns, jargon, duplicated
  controls. Keep intrinsic load manageable by splitting a task into steps only when
  the steps are real. https://www.nngroup.com/articles/minimize-cognitive-load/
- Progressive disclosure: show what most people need most of the time; reveal the
  rest through a visible, labeled control. Keep it to about two levels; deeper hurts
  findability. https://www.nngroup.com/articles/progressive-disclosure/
- Recognition beats recall: show recent items, defaults and examples in place.

## Errors and recovery

- Prevent first: constrain input types, offer pickers for formats, and default to the
  safe choice.
- When errors happen, say what happened, why, and how to fix it, next to the cause,
  without blame and without codes alone.
  https://www.nngroup.com/articles/errors-forms-design-guidelines/
- Keep the person's work. Never clear a form because one field failed.

## Empty states

Source: https://www.nngroup.com/articles/empty-state-interface-design/

Distinguish nothing yet (explain what belongs here and give the one action that fills
it), no results for this filter (name the filter, offer to clear it), could not load
(error with retry), and no permission (who can grant access). Never leave a bare blank
area or an illustration with no action.
