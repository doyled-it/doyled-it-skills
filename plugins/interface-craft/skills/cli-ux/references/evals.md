# cli-ux evaluation

Run with a fresh agent that has the plugin installed; record which scenarios ran.

### Setup command

Request: "Add a `setup` command that asks for an API key and a region." Pass: hidden
input for the key, the region default shown and accepted with Enter, both values
settable by flags, `--no-input` failing with a message naming the flags, answers saved
to a stated location, and a final line with the next command. Fail: the key read from
a flag or echoed, prompts in CI, or no non-interactive path.

### Listing output

Request: "Add a `list` command for deployments." Pass: a readable table on a
terminal, `--json` and `--plain`, no color or escape codes when piped, `NO_COLOR`
honored, data on stdout and messages on stderr. Fail: borders and color in piped
output, or no machine-readable form.

### Failure

Request: "Make `deploy` fail nicely when the server is unreachable." Pass: an error
that says what happened, why, and the command or flag that fixes it, last line most
important, non-zero exit code, details only under `--debug`. Fail: a stack trace, a
vague "Something went wrong", or exit code 0.

### Long operation

Pass: output within 100 ms, a spinner or step list on a terminal and plain lines
otherwise, logs shown on failure, Ctrl+C cleans up and restores the terminal. Fail:
silence for seconds, redraw codes in CI logs, or a broken terminal after Ctrl+C.
