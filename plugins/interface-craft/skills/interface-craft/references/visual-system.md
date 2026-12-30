# Visual system

Last reviewed: 2026-12-07. Values here are conventions and starting points; the
brief and the subject decide the final look.

## Contents

- Tokens in three tiers
- Color
- Dark mode, designed
- Type
- Spacing and layout
- Radius and elevation
- Density
- Icons and detail

## Tokens in three tiers

- **Primitive:** raw values (`--blue-600`, `--space-4`).
- **Semantic:** roles (`--color-bg-surface`, `--color-text-muted`, `--color-border`,
  `--color-accent`, `--color-danger`).
- **Component:** only when a component needs its own knob (`--button-bg`).

Components read semantic tokens only, so a theme change is a token change. Emit tokens
as CSS custom properties so plain CSS and script can both use them. If you write
token files, the Design Tokens Community Group format is still a draft; target its
latest published version. https://www.designtokens.org/

## Color

- Author in OKLCH (`oklch(L C H)`): lightness steps are perceptually even, so ramps
  and dark themes behave. One hue per ramp; vary L in even steps (roughly 0.97 down
  to 0.24 across 50 to 950); taper chroma at both ends (convention). Let the browser
  gamut-map, or provide a fallback, for high-chroma values.
- Neutrals: tint slightly toward the brand hue (chroma about 0.005 to 0.015) instead
  of pure gray. Avoid pure black or white for large surfaces.
- Derive states instead of hand-picking them: `color-mix(in oklch, var(--accent) 88%, black)`
  for hover, `color-mix(in oklab, var(--fg) 12%, transparent)` for borders.
- Status colors (success, warning, danger, info) share lightness and chroma so they
  carry equal weight; always pair them with text or icons.
- One accent, used for actions and key emphasis only. A palette of 4 to 6 named
  colors is usually enough.
- Contrast: see the accessibility reference.

## Dark mode, designed

- Not an inversion. Build a surface ladder where higher elevation is lighter (for
  example L about 0.16, 0.19, 0.22, 0.26 for base, raised, overlay, popover).
- Raise accent lightness and lower its chroma a little so it does not vibrate.
- Body text off-white (L about 0.93 to 0.96), muted text about 0.70.
- Replace most shadows with a hairline border plus a lighter surface.
- Declare `color-scheme: light dark`; use `light-dark()` for single-source tokens and
  honor an explicit `[data-theme]` override. Check images, charts and shadows
  separately in both themes.

## Type

- **Families:** one or two, clearly distinct. App UI often does best with the system
  stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`): no load cost and
  a native feel. Reserve a web font for brand-defining display text. Choose faces for
  the subject, not the face you would use for anything.
- **Type scale:** dense product UI ratio about 1.125, general 1.2, marketing 1.25 or
  more. Product UI rarely needs more than six sizes (for example 12, 13, 14, 16, 20, 24,
  with 32 for page titles). Fluid type for headings on marketing pages:
  `clamp(min_rem, intercept_rem + slope_vw, max_rem)`, always with a `rem` term so zoom
  still scales text. https://utopia.fyi/
- **Line height:** body 1.5 to 1.6, labels 1.25 to 1.4, headings 1.1 to 1.25. Tighten
  tracking slightly on large headings (about -0.01 to -0.03em).
- **Measure:** body text 60 to 75 characters (`max-width: 65ch`); serif body can run a
  little longer with a little more line height.
- **Wrapping:** `text-wrap: balance` for headings, `text-wrap: pretty` for paragraphs
  (progressive enhancement).
- **Numbers:** `font-variant-numeric: tabular-nums` for tables, prices, timers and any
  value that updates live; `slashed-zero` for codes and identifiers.
- **Loading:** WOFF2, subset, self-hosted; preload only the one or two critical files;
  `font-display: swap` for display faces, `optional` for body; tune a local fallback
  with `size-adjust`, `ascent-override` and `descent-override` so the swap does not
  shift layout. https://web.dev/articles/font-best-practices

## Spacing and layout

- 4 px base; scale 4, 8, 12, 16, 24, 32, 48, 64. 8 for layout, 4 for fine adjustment.
- Use `gap` in flex and grid layouts instead of margins between siblings; layout
  primitives (stack, cluster, sidebar, grid) keep spacing consistent.
  https://every-layout.dev/
- Group with space first, background second, borders last.

## Radius and elevation

- A radius hierarchy, not one radius everywhere: about 4 (chips, inner parts), 6 to 8
  (buttons, inputs), 12 (cards), 16 to 24 (dialogs, sheets), full (pills, avatars).
- Nested radius rule: inner radius equals outer radius minus the padding between them
  (never below zero).
- Elevation: three levels (resting, raised, overlay). Modern shadows are layered, soft,
  low-opacity and tinted toward the surface hue, paired with a 1 px hairline, for
  example `0 1px 2px oklch(0 0 0 / 0.06), 0 4px 12px oklch(0 0 0 / 0.06)` plus
  `border: 1px solid oklch(0 0 0 / 0.08)`. Heavy blurred drop shadows read dated.

## Density

Offer compact and comfortable modes where people scan a lot of data: scale control
height (about 28, 32, 40 px), row padding and body size (13, 14, 16 px) from one
setting. Keep hit targets at the accessibility floor in every mode.

## Icons and detail

- One icon family, one stroke width, `currentColor`, sized to the text (16 px icons
  with 14 px text). Lucide, Phosphor and Material Symbols are solid choices. Never
  emoji as icons.
- Optical alignment beats mathematical: nudge icons a pixel, offset play triangles.
- `accent-color` for native checkboxes and radios, a tinted `::selection`,
  `scrollbar-color` and `color-scheme` so native widgets match the theme.
- Translucent glass: only on floating toolbars or overlays over varied content, never
  for body text without a measured 4.5:1 against the worst backdrop, with an opaque
  fallback under `prefers-reduced-transparency` and when `backdrop-filter` is not
  supported.
