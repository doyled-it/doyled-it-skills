# Modern CSS and platform features

Last reviewed: 2026-12-07. This file holds the most volatile facts in the plugin.
Support changes every few months, so before relying on a feature marked newly
available or limited, check its Baseline status on MDN or https://web-platform-dx.github.io/web-features-explorer/
and the project's own browser targets.

## The rule

- **Baseline widely available:** use freely.
- **Baseline newly available:** use, unless the project supports older browsers.
- **Limited availability:** wrap in `@supports` (or feature-detect in script) and make
  the fallback the complete, working design. The enhancement must be optional.

## Features that change how interfaces should be built

| Feature | Replaces | Status at last review |
| --- | --- | --- |
| Container queries (`@container`, `cqi` units) | Viewport media queries for components | Widely available. Style queries are not yet safe |
| `:has()` | Script that toggles parent classes | Widely available |
| Cascade layers (`@layer`) | Specificity fights, `!important` | Widely available |
| CSS nesting | Preprocessor nesting | Widely available |
| `color-mix()`, `light-dark()`, relative color | Preprocessor color math, duplicated dark tokens | Available; newest relative-color forms are newer |
| `<dialog>` with `showModal()` | Custom modal markup and focus-trap libraries | Widely available |
| Popover API (`popover`, `popovertarget`) | Script show and hide, z-index hacks for menus and tooltips | Newly available (2025). `popover="hint"` is limited |
| Invoker commands (`command`, `commandfor`) | Click handlers that open dialogs and popovers | Newly available (2025); check |
| `@starting-style` with `transition-behavior: allow-discrete` | "Add class next frame" entry animations | Newly available (2024) |
| `text-wrap: balance` and `pretty` | Manual line breaks, balancing scripts | Available; harmless if ignored |
| `<details>` with `::details-content` | Script accordions | Newly available (2025) |
| Anchor positioning (`anchor-name`, `position-area`, `position-try-fallbacks`) | Positioning libraries for simple placement | Newly available (2026); keep a library for collision-heavy cases |
| Same-document view transitions | Animation libraries for state changes | Newly available (2025); feature-detect |
| Cross-document view transitions | Single-page-app-only page transitions | Check support |
| Scroll-driven animations (`animation-timeline: scroll()` and `view()`) | Scroll listeners and observers for progress and reveal effects | Newly available (2026) |
| `field-sizing: content` | Auto-growing textarea scripts | Newly available (2026); set min and max sizes |
| `interpolate-size: allow-keywords`, `calc-size()` | Measuring height for `height: auto` animation | Limited; enhancement only |
| `contrast-color()` | Hand-picked text color per background | Limited; needs a fallback |
| Masonry layout | Masonry scripts | Limited; do not rely on it |

## Gotchas

- `@starting-style` must come after the base rule. Exit animations on top-layer
  elements (dialog, popover) need `transition-behavior: allow-discrete` on `display`
  and `overlay`. https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style
- `text-wrap: balance` silently stops working past a few lines.
- `field-sizing` ignores `rows`, `cols` and `size`; set explicit bounds.
- `interpolate-size` inherits; set it once on `:root` inside `@supports`.
- Pure `vw` font sizes break browser zoom; always include a `rem` term.
- Version numbers in blog posts often disagree with each other; trust the Baseline
  label on MDN and check before pinning anything.
