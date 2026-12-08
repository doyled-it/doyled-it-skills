---
name: web-app-ui
description: Use when building or changing product UI such as web apps, internal tools, admin panels, dashboards, forms, tables and lists, settings, navigation, onboarding or other data-heavy screens. Load together with interface-craft. For a Streamlit or other Python UI also load streamlit-ui; for marketing or landing pages use landing-page-ui instead.
---

# Web app UI

Product UI is used repeatedly, often under time pressure, to get work done. Optimize
for speed of use, clarity of state, and never losing someone's work.

## Load the foundations first

Load `interface-craft:interface-craft` first (`interface-craft` in a shared install)
for the design process, quality floor, visual system and shared UX rules. If it is
unavailable, this core still applies:

- Ground the design in the product, its users and their main task; plan tokens,
  layout and states before code; review the plan against generic defaults (identical
  cards everywhere, stock library styling, "Submit" buttons); build with native
  elements; critique from screenshots at phone and desktop widths in light and dark,
  and walk the main flow by keyboard.
- Acknowledge every action within 0.1 s through the control's own state, keep
  interactions under about 400 ms, and add no separate indicator for waits under
  1 s. Every view has distinct loading, empty, no-results and error states.
- Keep input through errors and navigation; prefer undo to confirm; label actions
  by outcome; WCAG 2.2 AA, visible focus, 24 px minimum targets (or equivalent
  spacing), reduced motion.

## Navigation and structure

- Convention: apps with many destinations put primary navigation in a left sidebar
  with text labels; websites and apps with a few flat sections put it on top. Do not
  hide primary navigation behind a menu button on desktop, and do not ship an
  icon-only sidebar without labels. https://www.nngroup.com/articles/menu-design/
- Breadcrumbs show hierarchy, not history, and supplement navigation; the last crumb
  is the current page and not a link. Skip them in flat apps.
  https://www.nngroup.com/articles/breadcrumbs/
- Tabs switch views of the same object; use a stepper for sequences and links for
  separate places.
- A command palette (Cmd+K on macOS, Ctrl+K elsewhere) suits apps with many actions:
  the same shortcut opens and closes it, Esc closes, every command shows its
  shortcut, and every command is also reachable by mouse and Tab. Scope it so it does
  not collide with "insert link" in editors.
- Put view state in the URL: filters, sort, search, tab, page and the open record. Use
  replace for typing-level changes and push for discrete view changes, so Back,
  reload and sharing work.

## Forms

- Labels outside the field and always visible; a placeholder is never the label.
  https://www.nngroup.com/articles/form-design-placeholders/
- Mark required (or optional) fields consistently, in text; pick one convention per
  product.
- Validate when a field loses focus, not while someone is typing it the first time;
  once a field shows an error, re-check it on every change so a fix clears the
  message. Validate on submit too, and on the server. Public-service flows may
  validate on submit only (GOV.UK practice). This timing is contested; be consistent.
  https://baymard.com/blog/inline-form-validation
- On a failed submit: an error summary at the top linking to each field, focus moved
  to it, the same text inline next to each field.
  https://design-system.service.gov.uk/components/error-summary/
- Be lenient: strip spaces and dashes from numbers and codes instead of rejecting them.
  Set `type`, `inputmode` and `autocomplete`; never block paste.
- One column. Multi-step only for long or rare tasks: show all steps, name buttons by
  action, allow save and resume. https://www.nngroup.com/articles/wizards/
- Autosave long forms and show "Saved" in a status region; warn before leaving with
  unsaved changes.
- Settings: choose one save model per screen (autosave per control, or one save bar
  with a dirty indicator and discard) and never mix them.

## Tables and lists

Source: https://www.nngroup.com/articles/data-tables/ and https://primer.style/product/components/data-table/guidelines/

- Use a table, not cards, for records people compare. The first column is the
  human-readable identifier; order columns by importance.
- Right-align numbers with `tabular-nums` and consistent decimals; left-align text;
  align headers with their columns.
- Sticky header row (and identifier column when wide). Sortable headers are buttons
  with an indicator and `aria-sort`; the default sort means something.
- Active filters are always visible and clearable.
- One or two row actions inline, the rest in an overflow menu. Bulk actions through
  checkboxes and a select-all, with a bar that states the count.
- Edit in place only for narrow tables; otherwise a side panel that keeps the list
  visible, not a modal.
- Pagination (about 20 to 50 rows) for anything people search or return to; infinite
  scroll only for browsing feeds; virtualize thousands of rows while keeping the
  header, keyboard navigation and a way to find a row.
  https://www.nngroup.com/articles/infinite-scrolling-tips/
- Offer compact density for scanning-heavy tools.

## Overlays and feedback

- Modal only for a short decision or something required to continue; a drawer to
  inspect a record while the list stays visible; a popover for small contextual
  controls; inline or a full page for everything else. Avoid long create or edit flows
  inside a modal, and never put content people will want to link to in one.
  https://www.nngroup.com/articles/modal-nonmodal-dialog/
- Toasts are a last resort (contested). Often no confirmation is needed because the
  result is visible. Errors and anything with an action (such as Undo) stay until
  dismissed. If you use toasts: a `role="status"` region, keyboard reachable, pause on
  hover and focus, at least about 5 s and longer for longer text.
  https://primer.style/accessibility/toasts/
- `role="status"` for results and saves, `role="alert"` only for errors and urgent
  warnings.
- Long jobs run in the background with step counts ("3 of 50"), cancel, survival
  across navigation, and a notice on completion.

## Dashboards

- Start from the three to five questions the viewer must answer. Most important at
  top left: KPIs, then trend, then breakdown, then a detail table.
- A KPI is a value with its unit, a comparison (previous period or target) with
  direction, the time range, and an "as of" time. A bare number is not a KPI.
- One global time-range control in the header, stored in the URL.
- Charts (load a data-visualization skill too when one is installed, for chart design):
  line for time, bar for comparing categories (sorted, axis at zero), a table
  when exact values matter. Avoid pie, donut, gauge and 3D charts for comparison;
  never encode a quantity by color alone; label directly instead of legends where
  possible; remove gradients, heavy borders and decorative icons.
  https://www.nngroup.com/articles/dashboards-preattentive/
- Drill down from a KPI or chart element to a filtered, linkable detail view.
- Live data updates in place without reflow (reserved heights, tabular numerals),
  batched every few seconds, paused while someone interacts, with "Updated 12 s
  ago" and a refresh control. Each widget has its own loading, empty, stale and error
  state so one failed query does not blank the page.

## Permissions, onboarding, empty states

- Show unavailable actions disabled with a reachable reason, or hide them only when
  the person can never have them. A permission error names who can grant access.
- Teach in context (empty states, inline hints) rather than product tours.
- Empty states: what belongs here, one primary action, optional sample data or a
  link to learn more. No-results states name the filters and offer to clear them.

## Gotchas

- Identical card grids for comparable records; walls of equal tiles.
- Buttons labeled "Submit", "OK", "Next" or "Confirm".
- Modals for every form and detail view.
- No keyboard path: clickable divs, missing focus rings, row clicks with no keyboard
  equivalent, overlays without Esc and focus return.
- Clearing input on error; losing state on navigation or when an overlay closes.
- Layout shift as data arrives; "No records" shown while loading.
- Validation on every keystroke or on page load.
- Pagination, filters and sort not in the URL; infinite scroll in admin tables.
- Fake data presented as live with no units, range or timestamp.

## Before calling it done

Screenshots of every view in loading, empty, error and populated states, light and
dark, at 320 px and desktop widths; a keyboard pass of the main task; Back and reload
keep the view; long and missing values do not break layouts; INP stays under 200 ms
on the busiest interaction. Then have a fresh review subagent check the finished work
against the brief and the quality floor (or do a disclosed self-review when no subagent
can run).
