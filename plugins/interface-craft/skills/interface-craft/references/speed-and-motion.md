# Speed and motion

Last reviewed: 2026-12-07. Core Web Vitals thresholds change at most once a year;
check https://web.dev/articles/vitals before quoting them in a deliverable. Motion
durations below are conventions, not standards.

## Contents

- Targets
- Choosing a loading indicator
- Optimistic updates
- Perceived speed
- Motion durations and easing (conventions)
- What to animate
- Reduced motion
- View transitions
- Jank and slowness: causes and fixes

## Targets

Measured at the 75th percentile of real users (field data, not a lab score):

| Metric | Good | Poor |
| --- | --- | --- |
| LCP (largest content painted) | 2.5 s or less | over 4 s |
| INP (input to next paint) | 200 ms or less | over 500 ms |
| CLS (layout shift) | 0.1 or less | over 0.25 |

Source: https://web.dev/articles/vitals

## Choosing a loading indicator

Source: https://www.nngroup.com/articles/skeleton-screens/ and
https://www.nngroup.com/articles/progress-indicators/

- Under 1 s: show nothing. A flashing placeholder makes it feel slower. Delay any
  indicator by about 150 to 300 ms, and once shown keep it at least about 300 to
  500 ms (convention) so it does not flicker.
- 1 to 10 s: a skeleton for a region with a predictable layout, sized exactly like
  the loaded content; a spinner for a single small module.
- Over 10 s: a progress bar with an estimate, a cancel control, and the option to
  keep working while it runs. Uploads, downloads and conversions always get a bar.
- A button doing work shows its pending state inside the same button, at the same
  width ("Saving..."), and blocks a second press.
- A skeleton of only the header and footer looks broken; show content structure.

## Optimistic updates

Use for frequent, cheap, reversible actions with a very high success rate (toggle,
like, reorder, rename, check off). Update at once, mark pending if it takes long, and
on failure roll back, say what failed and offer retry with the input kept. Do not use
for payments, deletes with side effects, or anything that needs a server-assigned
value. Never show success for something not yet durable.

## Perceived speed

- Show something meaningful early: stream HTML, show cached data and revalidate,
  load above-the-fold content first.
- Prefetch on intent (hover, focus, visible link) where the platform allows it.
- Steady progress feels faster than progress that stalls and jumps (modest evidence).

## Motion durations and easing (conventions)

| Change | Duration |
| --- | --- |
| Press, hover, toggle, checkbox | 100 to 150 ms |
| Menu, tooltip, popover, dropdown | 150 to 250 ms |
| Modal, drawer, sheet, region | 250 to 350 ms |
| Large choreography | up to about 400 to 500 ms |

- Scale duration with distance and size; never one flat 300 ms everywhere.
- Entering uses ease-out (decelerate), for example `cubic-bezier(0.2, 0, 0, 1)`.
  Exiting uses ease-in (accelerate), for example `cubic-bezier(0.3, 0, 1, 1)`, and runs
  shorter, about 60 to 80 percent of the enter time. Dismissed things leave quickly.
- Linear only for opacity, color and indeterminate loops. Avoid the default `ease`.
- Springs suit interruptible, gesture-driven motion that carries velocity (sheets,
  drag release); bezier curves suit simple state changes. CSS `linear()` can
  approximate a spring without script. This choice is partly taste.
- Prefer transitions over keyframes for state changes so a reversal mid-flight
  retargets smoothly instead of jumping.

## What to animate

Source: https://web.dev/articles/animations-guide

- Animate `transform` and `opacity`. Small `filter` or `clip-path` effects are fine.
- Never animate `width`, `height`, `top`, `left`, `margin`, `padding` or large
  `box-shadow`. For an expanding section use the grid rows `0fr` to `1fr` technique,
  or `<details>` with `::details-content`.
- Do not fade in the largest above-the-fold element from `opacity: 0`; it delays LCP.
- Use `will-change` sparingly and remove it after the animation.

## Reduced motion

Source: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion

- Reduced does not mean none. Under `prefers-reduced-motion: reduce`, remove
  parallax, zoom, large travel and looping or autoplaying motion; keep cross-fades
  and color changes so state changes stay visible.
- Implement once, with duration tokens that collapse, not per component.
- Nothing flashes more than three times per second. Anything that moves on its own
  for more than 5 s alongside other content needs pause, stop or hide (WCAG 2.2.2).

## View transitions

Same-document view transitions are Baseline; cross-document support is newer, so
check it. Always feature-detect and fall back to a direct update, keep them short
(about 200 to 350 ms), give shared elements unique `view-transition-name` values, and
respect reduced motion. Source: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API

## Jank and slowness: causes and fixes

- **Layout shift:** set `width` and `height` or `aspect-ratio` on images, video and
  embeds; reserve space for late banners; size skeletons exactly; tune font fallbacks
  (see visual-system). https://web.dev/articles/cls
- **Long tasks:** a task over 50 ms blocks input. Update the visible state first,
  defer logging and analytics, split work (`scheduler.yield()` where supported, else
  `setTimeout`), move heavy work to a worker, virtualize lists with hundreds of rows
  or more. https://web.dev/articles/optimize-inp
- **Hydration:** a page that looks ready but ignores clicks is the worst case. Ship
  less script, hydrate on interaction or visibility, avoid server and client markup
  mismatches, and never wipe typed text when hydrating.
- **Scrolling:** passive listeners, `position: sticky`, `scroll-snap`, intersection
  observers instead of scroll polling, `content-visibility: auto` with
  `contain-intrinsic-size` for long off-screen sections. No blur or heavy shadows on
  large scrolling areas. Never hijack scroll speed or direction.
  `overscroll-behavior: contain` in overlays; `scrollbar-gutter: stable` when locking
  body scroll.
- **Input:** debounce search-as-you-type about 150 to 300 ms on the trailing edge;
  throttle continuous events to animation frames. Never debounce a button (guard it
  instead). Cancel stale requests so an older response cannot overwrite a newer one.
  Keep component keys stable so re-renders do not drop focus or the caret.
- **Theme flash:** apply the saved or system theme with a tiny blocking script in the
  document head before first paint, and set `color-scheme` so native controls match.
- **Third-party scripts** are the usual cause of poor INP and CLS; load them after
  the page is usable.
