# Components

Last reviewed: 2026-12-07. Library facts change quickly; check each project's own
docs and changelog before choosing.

## Native first

Native HTML now covers much of what libraries used to: `<dialog>` for modals,
`popover` for menus and non-modal overlays, `<details>` for disclosure, `command` and
`commandfor` for wiring buttons to them, native form controls with `accent-color`.
They come with keyboard behavior and accessibility built in. Reach for a library for
the widgets that are still hard to build well: combobox and autocomplete, menus with
typeahead, tabs, date and time pickers, drag and drop, data grids.

## Unstyled accessibility layers (React and web)

- **shadcn/ui:** components copied into the project, built on Radix or Base UI with
  Tailwind. Owning the code means owning its look; see below.
- **Base UI, Radix Primitives:** unstyled, accessible primitives.
- **React Aria (Adobe):** strongest for complex widgets, internationalization, date
  pickers and drag and drop.
- **Ark UI:** framework-agnostic, built on state machines.

Pick one layer per project and use it consistently.

## Every component's states

Default, hover (pointer only, never the only cue), focus-visible, active or pressed,
disabled (with a reason people can reach; consider `aria-disabled` when the control
must stay focusable to explain itself), loading or pending, selected or checked, and
for anything that shows data: empty, error, success, partial or stale. Hover and press
feedback lands within 100 ms. Pending states keep the layout and block duplicates.

## Making library output not look default

1. Replace the token layer first: accent, neutrals (tinted), radius scale, font. This
   alone moves a project off the stock look.
2. Choose a non-default radius scale (for example 6, 10, 14 or a sharp 2, 4, 8) and a
   deliberate font pairing with tuned fallback metrics.
3. Add two or three signature details: a custom focus ring, a hairline plus inset
   highlight on raised surfaces, tabular numerals, well-written empty states.
4. Compose layouts yourself: vary density and alignment instead of shipping the stock
   dashboard or card grid.
5. Audit every state in both themes.
