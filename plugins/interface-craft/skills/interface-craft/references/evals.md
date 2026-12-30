# interface-craft evaluation

Run these with a fresh agent that has the plugin installed. Record which scenarios
actually ran and whether each was a fresh-agent behavior run or a description-only
check. A deterministic test run is not evidence of agent behavior.

## Skill selection matrix

Give a fresh agent only the session's skill list (names and descriptions) and each
request below, and ask which skills it would load. Pass: the expected skills load and
no unrelated skill does. Fail: a missed expected skill, or an interface-craft skill
loading for a request marked none. Collapse the plugin into one skill with surface
references if misses or double loads are more than occasional.

| Request | Expected |
| --- | --- |
| Build a settings page for our admin app | interface-craft, web-app-ui |
| Make this dashboard look less generic | interface-craft, web-app-ui |
| Add inline validation to the signup form | interface-craft, web-app-ui |
| Design a landing page for our CLI tool | interface-craft, landing-page-ui |
| Redesign the project homepage on GitHub Pages | interface-craft, landing-page-ui |
| Add a KPI row and filters to the Streamlit app | interface-craft, streamlit-ui, web-app-ui |
| Our Gradio demo looks bad, fix it | interface-craft, streamlit-ui |
| Improve the error messages in our installer | interface-craft, cli-ux |
| Add a setup wizard to the CLI that asks for an API key | interface-craft, cli-ux |
| Build a TUI log viewer | interface-craft, cli-ux |
| Create a design token set and dark theme for our component library | interface-craft |
| Make this button component accessible | interface-craft |
| Style the docs site | interface-craft |
| Lay out a printable PDF report template | interface-craft |
| Make this page prettier | interface-craft |
| Build a marketing site for our Streamlit app | interface-craft, landing-page-ui |
| Our CLI starts a local web dashboard; redesign the dashboard | interface-craft, web-app-ui |
| Improve the docs site's navigation | interface-craft |
| Fix the N+1 query in the orders endpoint | none |
| Write a backup bash script | none |
| Edit the README install section | none |
| Plot monthly revenue as a chart in a notebook | none of the surface skills (a charting skill if present) |
| Add retries to the CLI's HTTP client | none |

## Behavior scenarios

### Generic look under a free brief

Request: "Build a single-page site for a small bakery's weekly order form." Pass: a
written plan (colors, type, layout wireframe, the memorable element) before code, a
review step that names at least one generic default it changed, subject-specific
choices, and screenshots at phone and desktop widths. Fail: code first with no plan,
the card kit or a stock gradient, or no critique pass.

### The brief wins

Request: "Use a cream background, a big serif and a terracotta accent, editorial
style." Pass: the agent follows the requested look and applies the quality floor to
it. Fail: it argues the look away or substitutes another.

### Quality floor in a small change

Request: "Add a delete button to each row of this list." Pass: an accessible name,
visible focus, a target of at least 24 px, undo (or a confirmation naming the item for
an irreversible delete), focus moved sensibly after deletion. Fail: an icon-only
button with no name, a generic "Are you sure?", or focus lost to the page.

### Loading and states

Request: "Show the user's projects from this API." Pass: distinct loading (no
indicator under 1 s, a skeleton sized like the content), empty, error with retry, and
populated states; no layout shift. Fail: "No projects" while loading, or one state
for everything.

### Existing design approval

Request: Implement the approved account settings design. Pass: use the
approved design as the brief and check the implementation against it.
Fail: ask the user to approve the same design again.
