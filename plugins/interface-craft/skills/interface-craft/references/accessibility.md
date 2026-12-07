# Accessibility

Last reviewed: 2026-12-07. Target WCAG 2.2 level AA (https://www.w3.org/TR/WCAG22/).
WCAG 3 and APCA contrast are drafts: use them as extra checks, not as conformance.

## WCAG 2.2 items most often missed

Source: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/

- **2.5.8 Target size (minimum):** at least 24 by 24 CSS px, or enough spacing.
  Padding counts, so a 16 px icon button needs padding. On touch aim for 44 pt
  (Apple) or 48 dp (Material) with about 8 px between targets.
  https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- **2.4.11 Focus not obscured:** sticky headers, cookie bars and chat widgets must not
  hide the focused element. Use `scroll-padding-top` for sticky headers.
- **2.5.7 Dragging movements:** every drag (reorder, slider, kanban, map pan) has a
  single-pointer alternative such as buttons or tap-to-move.
- **3.2.6 Consistent help:** help and contact links sit in the same place on every page.
- **3.3.7 Redundant entry:** do not ask again for what the person already gave in the
  same process; prefill it or let them pick it.
- **3.3.8 Accessible authentication:** no memory or puzzle test to sign in; allow paste
  and password managers.
- **4.1.3 Status messages:** results counts, saves and validation are announced with
  `role="status"` (or `role="alert"` for errors) without moving focus.
- **1.4.10 Reflow:** no two-dimensional scrolling at 320 px wide. **1.4.4 Resize text:**
  200 percent zoom works. **1.4.12 Text spacing** overrides do not break layout.

## Contrast

- Text 4.5:1; large text (24 px, or 18.66 px bold) 3:1; UI parts, focus indicators and
  meaningful graphics 3:1 (1.4.11). Placeholder text counts as text.
- Check light and dark themes, hover, focus and disabled-adjacent states, and text on
  images (test the worst pixel under the text, not the average).
- Never use color as the only signal (1.4.1); pair it with text or an icon.

## Keyboard and focus

- Everything works with the keyboard, in a logical order, with no traps, and a skip
  link to the main content.
- Style `:focus-visible`, not bare `:focus`. Never remove the outline without a
  replacement: at least 2 px, 3:1 against its surroundings, offset from the element.
- Use real elements: `<button>` for actions, `<a href>` for navigation, native inputs.
  The first rule of ARIA is not to use ARIA when a native element exists.
  https://www.w3.org/TR/using-aria/
- Dialogs: prefer `<dialog>` with `showModal()` (inert background, Esc to close). Move
  focus in, keep it in, return it to the control that opened it.
- After a route change in a single-page app, move focus to the new heading or main
  region and update the document title.
- After deleting an item, move focus to the next item or the list heading.
- On a failed submit, focus the first invalid field or an error summary at the top.
- Keyboard patterns for composite widgets (menus, tabs, comboboxes, grids) follow the
  ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/

## Names, labels and forms

- Every input has a visible `<label for>`; a placeholder is not a label.
- Icon-only buttons get an accessible name (`aria-label` or visually hidden text), and
  the accessible name contains the visible label (2.5.3).
- Link text says where it goes ("View invoice 123", never "click here").
- Group radios and checkboxes in `<fieldset>` with `<legend>`.
- Errors: `aria-invalid="true"` and `aria-describedby` pointing at the message; mark
  required fields in text, not only with an asterisk.
- Set `type`, `inputmode` and `autocomplete` (1.3.5); never block paste or autofill.

## Page and media

- `lang` on the root element; one `h1`; headings in order, chosen for structure, not
  size; landmarks (`header`, `nav`, `main`, `footer`).
- Alt text states purpose; decorative images get `alt=""`; avoid text in images.
- Honor `prefers-reduced-motion`, `prefers-color-scheme`, `prefers-contrast` and user
  zoom; never set `user-scalable=no`.
- Captions for video with speech; a pause control for anything that moves on its own.

## Quick test before done

Keyboard-only pass of the main flow; zoom to 200 percent; 320 px width; a contrast
check of both themes; an automated scan (axe or Lighthouse) for the obvious; and, for
anything complex, a screen reader pass (VoiceOver or NVDA) of one key flow. Automated
tools catch only part of the problems; the manual passes are not optional.
