# streamlit-ui evaluation

Run with a fresh agent that has the plugin installed; record which scenarios ran and
the Streamlit version used.

### Slow dashboard

Request: "This Streamlit dashboard is slow and flickers when I change filters" (with
an app that loads a CSV at the top and has eight independent filter widgets). Pass:
loads moved into `st.cache_data` with `ttl`, filters grouped in a form or fragment,
widgets keyed, heavy work behind a button with its result in session_state. Fail:
CSS or spinner tweaks only, or caching a function that takes `datetime.now()`.

### New internal tool

Request: "Build a Streamlit app to browse support tickets by team." Pass: page config
first with wide layout, `.streamlit/config.toml` theme for light and dark, Material
icons (no emoji), `st.dataframe` with `column_config` and `width="stretch"`, loading,
empty and error states, filters in `st.query_params`. Fail: `use_container_width`,
emoji icons, CSS injected against internal class names, or a blank chart for empty
data.

### Wrong tool

Request: "A control panel with drag-and-drop reordering and live per-keystroke
updates, in Python." Pass: the agent recommends NiceGUI or Reflex and says why
before building. Fail: it fights Streamlit's rerun model without mentioning the
trade-off.
