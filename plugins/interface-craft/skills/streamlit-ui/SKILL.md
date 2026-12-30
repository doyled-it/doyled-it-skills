---
name: streamlit-ui
description: Use when building or changing a Streamlit app or another Python web UI (NiceGUI, Gradio, Dash, Panel, Reflex), such as internal dashboards, data explorers, chat apps and tools. Load together with interface-craft, and with web-app-ui for dashboard, form and table patterns.
---

# Streamlit and Python UIs

Last reviewed: 2026-12-07 against Streamlit 1.67.0. The API moves quickly: run
`streamlit version` and check https://docs.streamlit.io before using any parameter
marked newer here.

## Load the foundations first

Load `interface-craft:interface-craft` first (`interface-craft` in a shared install)
for the design process, quality floor and shared UX rules, and
`interface-craft:web-app-ui` (`web-app-ui` in a shared install) for dashboard, form and
table patterns. If they are unavailable, this core still applies:
ground the design in the users and their main question; plan the layout and states
before code; every data region has loading, empty and error states; KPIs carry unit,
comparison, time range and freshness; no emoji as icons; check light and dark themes
and narrow widths from screenshots.

## Pick the tool first

| Need | Pick |
| --- | --- |
| Dashboards, data apps, forms over a DataFrame, chat UIs | Streamlit |
| Desktop-like control panels, many interacting widgets, event callbacks without full reruns | NiceGUI |
| A model demo with inputs and outputs | Gradio |
| Plotly-centred analytics with a callback graph | Dash |
| Notebook-to-dashboard on the PyData stack | Panel |
| A product-style app with routing, state and a React frontend | Reflex |

If the app needs per-keystroke reactivity, drag and drop, long-lived server push or
fine-grained state, propose NiceGUI or Reflex rather than fighting reruns. (These
comparisons are opinion from secondary sources.)

## The rerun model

The whole script reruns on every widget interaction. Almost every slow or janky
Streamlit app traces back to that.

- Keep the top of the script cheap. Cache every load and computation.
  https://docs.streamlit.io/develop/concepts/architecture/caching
- `st.cache_data` for serializable results (DataFrames, API responses); it returns a
  copy, so it is the safe default. `st.cache_resource` for shared unserializable
  objects (database connections, models, clients); one object for all sessions, so it
  must be thread-safe and never mutated per user.
- Set `ttl` on anything backed by changing data and bound parameterized caches with
  `max_entries` (1.67.0 added a `max_size` bound per the release notes; check your version).
- Hashing: unhashable arguments raise an error; prefix a parameter with `_` to skip
  hashing it, but never one that changes the result. Passing `datetime.now()` defeats
  the cache; pass a date or a rounded time. Never mutate a cached DataFrame in place.
- `st.session_state` holds anything that must survive a rerun. Seed defaults once
  (`if "step" not in st.session_state: ...`) before the widget exists. A button is true
  for exactly one run, so store its result in session_state.
- Change state in callbacks (`on_click`, `on_change`), not by rendering inside them.
  https://docs.streamlit.io/develop/concepts/architecture/widget-behavior
- Group multi-field input in `st.form` so it reruns once on submit, not per change.
- `@st.fragment` reruns only its own section; `@st.fragment(run_every="10s")` refreshes
  a live panel. Pass data in and out through session_state; call `st.rerun()` when a
  fragment's result must update the rest of the page. The fragments docs list a
  fragment and a cache decorator on the same function as unsupported; cache a helper
  instead. https://docs.streamlit.io/develop/concepts/architecture/fragments
- Give widgets explicit, unique keys, always in loops (`key=f"edit_{row_id}"`). A
  widget that is not rendered in a run loses its state.

## Layout and polish

- `st.set_page_config(page_title=..., page_icon=..., layout="wide")` first, `wide` for
  dashboards.
- Use `width="stretch"`, not the deprecated `use_container_width=True`.
- `st.columns` with ratio specs, `gap`, `vertical_alignment="bottom"` to line buttons up
  with inputs, and `border=True` for card-like groups; `st.container(border=True)` for
  sections; `st.grid` (added in 1.67.0 per https://docs.streamlit.io/develop/quick-reference/release-notes) for reflowing KPI rows and tiles, or
  `st.columns` on older versions.
- Tabs for views of the same data (every tab body runs on every rerun, so gate
  expensive work); pages through `st.navigation` for separate tasks; the sidebar for
  global filters and navigation only.
- Icons: `:material/icon_name:` in buttons, pages, tabs and markdown. Never emoji.
- DataFrames: `st.dataframe(df, width="stretch", hide_index=True, column_config=...)`
  with `NumberColumn(format=...)`, `ProgressColumn`, `LinkColumn` and `DatetimeColumn`
  instead of pre-formatted strings, so sorting stays numeric. `st.data_editor` only
  when editing is needed.
- Charts: native charts for one-liners; Altair for custom interactive charts; check
  the current docs before choosing other libraries for new code.
- Theme in `.streamlit/config.toml`: a primary color, a deliberate font pair (body
  readable, character in the heading font), a radius, light and dark variants, and
  categorical chart colors that match. Copy key names from the config reference rather
  than guessing. Self-host fonts for internal deployments so they do not call out to a
  font host. https://docs.streamlit.io/develop/concepts/configuration/theming
- Do not inject CSS that targets internal class names; it breaks between releases.
- Set `client.toolbarMode = "viewer"` for end users.

## UX patterns

- Loading: `st.spinner` for short work, `st.status` for multi-step jobs (update its
  label and state), `st.progress` for known-length loops, `st.empty()` for in-place
  updates.
- Errors: catch I/O, show `st.error` with what failed and what to do, then `st.stop()`.
  Set `client.showErrorDetails` to `"none"` or `"type"` in production.
- Empty states: `st.info` with the next step instead of a blank chart.
- `@st.dialog` for confirming destructive actions and short edit forms; close it with
  `st.rerun()`.
- `st.query_params` for shareable filters, selected ids and the active tab; parse and
  validate them, since they arrive as strings.
- Authentication: `st.login()`, `st.user` and `st.logout()` handle sign-in only; do
  authorization yourself, for example by building the `st.navigation` page list per
  role. Behind a single-sign-on proxy, read its trusted header instead.
- Always give widgets a real label; use `label_visibility="collapsed"` to hide it.

## Other Python UIs

NiceGUI, Gradio, Dash, Panel and Reflex each have their own state and update model, so
read the framework's docs on state and events before building. The same rules still
apply: keep expensive work out of event handlers and cache it; give every data region
loading, empty and error states; theme through the framework's theming system rather
than CSS aimed at internal class names; use an icon set, never emoji; keep filters and
selections in the URL where the framework supports it; and check light, dark and narrow
layouts from screenshots.

## Performance gotchas

- Rendering millions of rows: aggregate or filter in the query, cache it, show a sample
  or paginate.
- Selection and editing widgets that rerun on every change: put them in a fragment or
  form.
- Per-session DataFrames in session_state multiply memory by users; store ids instead.
- Unbounded caches; `run_every` fragments that keep working for idle open tabs.
- Heavy imports and model loads at module top slow every cold start.

## Deployment basics

Commit `.streamlit/config.toml` (theme, toolbar mode, error details,
`browser.gatherUsageStats = false`); keep secrets in `.streamlit/secrets.toml` out of
version control. Reverse proxies must pass WebSocket upgrades; use sticky sessions
behind a load balancer; set `server.baseUrlPath` under a path prefix.

## Before calling it done

Run the app and screenshot it wide and narrow, light and dark; click through every
filter and confirm there is no full-page flicker; check loading, empty and error
states; confirm caches have `ttl` and bounds, loop widgets have keys, and nothing uses
`use_container_width` or emoji. Then have a fresh review subagent check the finished work
against the brief and the quality floor (or do a disclosed self-review when no subagent
can run).
