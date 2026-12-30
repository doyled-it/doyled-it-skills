---
name: landing-page-ui
description: Use when building or redesigning a landing page, marketing page, product or project homepage, launch page, README-style project site or explainer page whose job is to tell people what something is and get them to act. Load together with interface-craft, and with a prose-writing skill such as writing-nonfiction when the page is mostly long-form explanation. For app screens and dashboards use web-app-ui instead.
---

# Landing page UI

A landing page has one job: a stranger understands what this is, believes it, and takes
the next step. Distinctiveness earns attention; clarity and speed earn the action.

## Load the foundations first

Load `interface-craft:interface-craft` first (`interface-craft` in a shared install)
for the design process, quality floor, visual system and the generic-defaults list.
If it is unavailable, this core still applies:

- Ground the design in the subject's own world: its audience, materials and
  vocabulary. Write a short plan (4 to 6 named colors, typefaces and roles, layout as
  ASCII wireframes, the one memorable element) and revise anything you would produce
  for any similar page.
- Avoid the generic defaults: purple-to-blue gradients, centered everything, three
  identical feature cards, fade-up on every section, an all-caps label above every
  heading, one accented word per headline, invented logos or metrics.
- Critique from screenshots at phone and desktop widths in light and dark; WCAG 2.2
  AA, visible focus, reduced motion respected.

## Structure

1. **Hero:** in the first screen, say what it is in one plain sentence, who it is for,
   and the single primary action, with one visual of the real product. The top of the
   next section should peek into view so people know to scroll. Use `min-height` with
   `svh` or `dvh` units rather than a fixed `100vh`.
   https://www.nngroup.com/articles/page-fold-manifesto/
2. **Proof:** logos, a number, a named quote, a screenshot or a link to a source, within
   one scroll of every claim.
3. **How it works:** three real steps or one real demo.
4. **Capabilities:** in a varied layout, not a uniform card grid.
5. **Objections:** pricing clarity, security, limits, what it is not, FAQ.
6. **Final call to action** repeating the hero's action, with the same label.

One primary CTA label throughout and at most one secondary. No auto-rotating carousel
for the hero; important content never lives only in a slide.
https://baymard.com/research-articles/homepage-carousel

## Make it scannable

People scan headings and subheadings like layers of a cake. Every section subhead
carries the point ("Deploys in under a minute", not "Speed"); start headings,
bullets and paragraphs with the words that carry information; keep subheads visually
consistent. https://www.nngroup.com/articles/layer-cake-pattern-scanning/

## Copy

- The headline says what it is or the outcome, in plain nouns and verbs. Test: a
  stranger can repeat what it does after reading only the headline and subhead.
- Benefit anchored in something concrete: specific numbers, real commands, file
  names. Cut adjectives.
- The CTA names the result ("Start free trial", "Read the install guide"), never
  "Submit" or a bare "Learn more". Put objection-removing microcopy next to it ("No
  credit card", "Takes 2 minutes").
- Short sentences and common words (vendor data suggests simpler copy converts
  better; treat the size of the effect as unproven).
- Never fabricate proof. Use the project's real specifics and honest limits ("alpha",
  "macOS only"); mark placeholders clearly.
- Templated tells to avoid: superlative stacks, "supercharge your workflow", three-item
  lists of one-word titles, "not just X, it's Y", rhetorical-question headlines.

## Distinctiveness

- Decide the art direction before CSS: three adjectives and a reference tied to the
  real audience and subject (editorial, terminal-native, technical manual, print).
- Typography is the cheapest identity: a characterful display face with a quiet text
  face, a real scale, tight tracking on large sizes, at most two families.
- One memorable element (an oversized type treatment, a live demo, a distinctive grid,
  a signature diagram style); everything around it stays quiet.
- One dominant neutral and one accent reserved for actions and emphasis.
- Imagery, best first: real product screenshots or recordings, diagrams of the real
  mechanism, custom illustration in one style, photography with a point of view.
  Never stock 3D blobs, glowing orbs or mockups full of lorem ipsum.
- Vary section rhythm: full-bleed, two-column, asymmetric, table, code, big number.
- Distinctive never means unreadable: body text at least 16 px, lines about 60 to 75
  characters, and the CTA is the highest-contrast interactive element.

## Speed

Targets at the 75th percentile of real users: LCP 2.5 s or less, CLS 0.1 or less, INP
200 ms or less. https://web.dev/articles/optimize-lcp

- The hero image is in the initial HTML as `<img>` with `srcset` and `sizes`, not a
  CSS background and not injected by script; it gets `fetchpriority="high"` and is
  never `loading="lazy"`. Everything below the fold is lazy. Set `width` and `height`
  on every image; serve AVIF or WebP through `<picture>`; prefer SVG or CSS for flat
  graphics.
- Fonts: WOFF2, subset, one or two preloaded files, `font-display: swap` for display
  faces, with a metric-matched fallback so the swap does not shift. For body text,
  `optional` avoids any shift but may show the fallback face on a first visit
  (contested trade-off; pick per brand).
- Static or server-rendered HTML first, minimal script, interactivity as islands;
  defer analytics, chat widgets and other third-party tags until after load.
- Reserve space for announcement and cookie bars; never cover the hero on load.

## Motion and interaction

- Motion explains or directs: show the product working or reveal the steps of how it
  works. One orchestrated moment beats fade-ups on every section.
- Content is visible by default; never leave it at `opacity: 0` waiting for script.
- Prefer CSS scroll-driven animations inside `@supports` over scroll listeners, and
  keep the page complete without them.
- Reduced motion: remove parallax, zoom and large travel; keep essential feedback.
- No scroll-jacking; no autoplaying video with sound; a pause control for anything
  that moves for more than 5 s.
- Use an interactive demo when the value is in the behavior (a CLI, an editor, a
  transformation), with a static fallback, lazy-initialized, keyboard operable.

## Accessibility and responsive

One `h1` (the hero headline), sections as `h2`, landmarks and a skip link; alt text
states what a screenshot demonstrates; text over imagery sits on a solid or scrimmed
area tested at its worst pixel; the mobile hero keeps the headline (about 32 to 40 px)
and CTA visible without scrolling, with a cropped product visual rather than a shrunken
desktop screenshot; test at 320 px and 200 percent zoom. Ship a title, meta
description and social share image.

## Gotchas

- Lazy-loading the hero image, or making it a CSS background.
- A slogan headline that fails the stranger test.
- Several competing CTAs; a CTA below the fold on mobile.
- A 5 MB autoplaying video as the hero.
- Fake logos, testimonials or user counts.
- Lorem ipsum or "Your headline here" left in.
- Trusting a lab score instead of real-user field data.

## Before calling it done

Screenshots at 320 px and desktop widths in light and dark; a field check of LCP, CLS
and INP (or a lab run labeled as such); headings, alt text and contrast checked; no
invented proof left in. Then have a fresh review subagent check the finished work
against the brief and the quality floor (or do a disclosed self-review when no subagent
can run).
