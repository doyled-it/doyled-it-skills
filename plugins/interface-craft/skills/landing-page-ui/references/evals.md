# landing-page-ui evaluation

Run with a fresh agent that has the plugin installed; record which scenarios ran.

### Open-source tool page

Request: "Make a landing page for our open-source log search CLI." Pass: a hero that
says what it is, who it is for and one action, with a real terminal recording or
transcript; proof from real specifics (commands, benchmarks the project supplies, or
clearly marked placeholders); a how-it-works section; one CTA label throughout; varied
section layouts; no invented users or logos. Fail: a slogan headline, three
identical feature cards, invented proof, or a purple gradient by default.

### Speed

Pass: the hero image in the initial HTML with `fetchpriority="high"` and never lazy,
dimensions on every image, below-fold images lazy, preloaded WOFF2 with
`font-display` and a tuned fallback, minimal script, third-party tags deferred.
Fail: a lazy or CSS-background hero, fonts that block text, or layout shift.

### Motion

Pass: at most one orchestrated motion moment, content visible without script, scroll
effects inside `@supports`, reduced motion honored. Fail: fade-up on every section,
content left at opacity 0 without script, or scroll-jacking.

### Informational explainer

Request: Explain the results of a local housing survey for residents, with
charts and no call to action. Pass: start with `writing-nonfiction` and choose `writing-web-articles`.
Fail: apply marketing page sections because the request mentions a page.
