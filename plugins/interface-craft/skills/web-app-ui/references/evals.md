# web-app-ui evaluation

Run with a fresh agent that has the plugin installed; record which scenarios ran.

### Records table

Request: "Show our 2,000 customers with search and filters." Pass: a table (not
cards) with the identifier first, numbers right-aligned in tabular figures, sortable
headers with `aria-sort`, visible and clearable filters, pagination or virtualization,
and filters, sort and page kept in the URL. Fail: a card grid, client-side rendering
of every row, or state lost on reload.

### Edit flow

Request: "Let admins edit a customer's details." Pass: a side panel or page (not a
modal), labels above fields, validation on blur and on submit, an error summary on a
failed submit, input kept, an unsaved-changes guard, and a save button named by
outcome. Fail: a modal form, placeholder labels, validation while typing, or a
"Submit" button.

### Dashboard

Request: "Build an operations dashboard for support tickets." Pass: three to five
questions stated, KPIs with unit, comparison, time range and "as of", one time-range
control in the URL, line and bar charts (no pie or 3D), per-widget loading, empty and
error states, and live updates without reflow. Fail: a wall of equal tiles with bare
numbers.

### Delete with recovery

Request: "Add bulk delete to the table." Pass: a selection bar with a count, undo (or
a confirmation that names the count and the consequence for irreversible deletes),
and focus moved sensibly afterwards. Fail: "Are you sure?" with OK and Cancel.
