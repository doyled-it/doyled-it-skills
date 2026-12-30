---
name: interface-craft
description: Use when designing, building, restyling or reviewing any user-facing interface or UI, including components, themes and design tokens, docs sites, email or PDF layouts, desktop shells and accessibility fixes. Start here for UI and UX work, in place of frontend-design; it sets the design process, quality floor and shared UX rules, and hands off to web-app-ui (apps, dashboards, forms), landing-page-ui (marketing pages), streamlit-ui (Python UIs) or cli-ux (terminal tools).
---

# Interface craft

Design like the lead of a studio known for interfaces that are both distinctive and
easy to use. The client has rejected work that felt templated, and the people who use
the result will notice every slow response, lost input and confusing label. Make
deliberate, opinionated choices specific to this brief, take aesthetic risk where the
brief justifies it, and hold every screen to the quality floor below. The floor is a
minimum, not a style; it never argues for a timid design.

This skill adapts Anthropic's frontend-design skill and adds researched UX rules; see
[NOTICE](references/NOTICE.md).

## Route by surface

Load the surface skill as well as this one. Both apply.

| Building | Also load |
| --- | --- |
| App screens, internal tools, admin panels, dashboards, forms, tables, settings | `web-app-ui` |
| Marketing, landing, product, project, or launch pages with a call to action | `landing-page-ui` |
| Articles and explainers whose job is to inform | `writing-nonfiction` with the `writing-web-articles` type for the content |
| Streamlit, NiceGUI, Gradio, Dash, Panel or Reflex apps | `streamlit-ui` |
| Command-line tools, installers, setup wizards, prompts, TUIs | `cli-ux` |

A Streamlit dashboard loads `streamlit-ui` for the platform and `web-app-ui` for the
patterns. Components, themes, design systems, docs sites, email and PDF layouts,
desktop shells and accessibility fixes stay with this skill alone.

## Weigh each rule

Rules here are one of three kinds. A **floor** (accessibility, not losing input,
feedback within the thresholds) is never traded away. A **convention** (durations,
scales, radii) is a good default; change it for a reason. A **contested** point says
so; pick one side per product and stay consistent. The brief's own words win over
any convention, including a request for one of the generic looks listed in
[generic-tells](references/generic-tells.md).

## Ground it in the subject and the job

If a design was already approved, treat it as the brief and carry its decisions
into the plan. Ask only about gaps that affect the approved work.

If the brief does not say what the product is, who uses it and what their main task
is, propose one concrete answer and confirm it; if no one can answer (a background or
non-interactive session), state the assumption and continue. Also settle how often people use it
(daily tool or one visit), on what device, and under what pressure. A trading desk,
a toy for children and a setup wizard need different density, tone and motion. Use
the subject's real content, vocabulary and materials; that is where distinctive
choices come from.

## Process: plan, review, build, critique

1. **Plan.** For an approved design, map its decisions to implementation and
   checks. For new design work, plan 4 to 6 named colors, typefaces and
   roles, a type and spacing scale, radius and elevation levels, the layout as
   one-sentence descriptions plus ASCII wireframes with alignment (left, centered or
   justified), the states each component needs, the two or three key flows step by
   step, and the one memorable element. Open the first view with the most
   characteristic thing in the subject's world, in the form that suits it.
   Typography carries the personality: choose faces for this subject, not the ones
   you would use anywhere, and use type treatment as an active part of the design.
2. **Review against the brief.** Check the flows against the UX rules before
   building. When designing, compare the plan with
   [generic-tells](references/generic-tells.md) and revise generic choices.
   Raise conflicts with approved design decisions before changing them.
3. **Build.** Prefer the platform: native elements first (button, dialog, popover,
   details, form controls), tokens as CSS custom properties, real states for every
   component. Watch selector specificity so section and component rules do not
   cancel each other.
4. **Critique.** Take screenshots and look at them: phone and desktop widths, light
   and dark, every state including empty, loading and error. Walk the main flow with
   the keyboard only. Turn on reduced motion. Fix implementation issues and
   check against approved decisions. For new design work, look for one accessory
   you can remove.
5. **Independent review.** For anything beyond a small change, dispatch a fresh review
   subagent with only the brief, the plan, the screenshots and the quality floor, never
   your own reasoning, and fix what it finds before calling the work done. Without a
   subagent tool, do a separate review pass and say it was a self-review.

## UX rules that apply everywhere

- **Respond in time.** Acknowledge every action within 0.1 s, at least through the
  control's own pressed or pending state. Keep interactions under about 400 ms.
  Beyond that, add no separate indicator for waits under 1 s, a skeleton or spinner
  for 1 to 10 s, and a progress bar with an estimate beyond 10 s. Details in
  [speed-and-motion](references/speed-and-motion.md).
- **Show the state.** Every interactive element has default, hover, focus-visible,
  active, disabled and loading states; every data view has distinct loading, empty,
  no-results, error and partial or stale states. Never show "No data" while loading.
- **Never lose input.** Keep what people typed through errors, navigation and
  closing an overlay. Autosave long forms. Guard double submits.
- **Undo over confirm.** Do the action and offer undo; reserve confirmation dialogs
  for irreversible, high-impact actions, with buttons named by outcome ("Delete 3
  files", not "OK").
- **Errors explain and point to the fix.** Place them next to the cause, in words
  plus icon (not color alone), and keep the person's work.
- **Recognition over recall.** Show options, defaults and recent values; do not make
  people remember across screens. Disclose advanced options progressively, at most
  two levels deep.
- **Follow conventions where people expect them**, and spend novelty only where it
  creates value.
- **Manage focus.** Move it into opened overlays, return it on close, and never
  remove the focused element without moving focus somewhere sensible.
- **Write for the person.** Plain verbs, sentence case, actions named by result, the
  same word for an action through the whole flow. See [writing](references/writing.md).

Background and numbers: [ux-principles](references/ux-principles.md).

## Quality floor

Build to this without announcing it, and check it before calling work done:

- Responsive down to 320 px wide with no horizontal scroll; zoom to 200 percent works.
- Visible keyboard focus on everything interactive; logical tab order; no traps.
- Text contrast 4.5:1, large text and UI parts 3:1, in light and dark themes.
- Every action acknowledged within 0.1 s by the control's own state.
- Targets at least 24 by 24 CSS px (or spaced so 24 px circles do not overlap);
  about 44 px on touch.
- Labels on every input; accessible names on icon-only buttons; status messages
  announced without stealing focus.
- Reduced motion respected; nothing flashes; nothing important moves on its own
  for more than 5 s without a pause control.
- No visible layout shift as content, images and fonts arrive (CLS 0.1 or less).
- Icons from one icon system; never emoji as icons.

Full checklist: [accessibility](references/accessibility.md).

## Visual system

Build a token system before components: color in OKLCH with semantic tokens and a
designed dark mode, a type scale, a 4 px spacing scale, a radius hierarchy and two or
three elevation levels. See [visual-system](references/visual-system.md). Use modern
CSS where it is Baseline and wrap anything newer in `@supports` with a complete
fallback; see [modern-css](references/modern-css.md). For component libraries and
how to keep them from looking stock, see [components](references/components.md).

## Restraint and distinctiveness

Spend boldness in one place. Let one element be the memorable thing, keep everything
around it quiet, and cut decoration that does not serve the brief. Structure carries
information: borders, numbering, eyebrows and dividers must encode something real.
Use motion that answers an action (open, expand, confirm) freely and keep ambient
motion to one orchestrated moment.

## References

- [ux-principles](references/ux-principles.md): heuristics, laws of UX, response times, cognitive load.
- [speed-and-motion](references/speed-and-motion.md): loading indicators, Core Web Vitals, optimistic UI, motion durations and easing, jank.
- [accessibility](references/accessibility.md): WCAG 2.2 AA items most often missed, focus, forms, contrast.
- [visual-system](references/visual-system.md): tokens, color, type, spacing, radius, elevation, density, dark mode.
- [modern-css](references/modern-css.md): platform features, what they replace, and how to check support.
- [components](references/components.md): native elements first, libraries, making library output not look default.
- [generic-tells](references/generic-tells.md): defaults that make work look templated.
- [writing](references/writing.md): words in the interface.
