# Writing in the interface

Adapted from Anthropic's frontend-design skill (see NOTICE), with additions.

Words appear in an interface for one reason: to make it easier to understand and use.
They are design content, not decoration. Before writing anything, ask what this screen
needs to say and how to say it so the person can act.

- **Write from the person's side.** Name things by what people understand, not how the
  system is built: "notifications", not "webhook config". Describe what something does
  in plain terms rather than selling it. Specific beats clever.
- **Use active voice.** A button says exactly what happens: "Save changes", not
  "Submit". An action keeps its name through the whole flow: the "Publish" button
  produces a "Published" message.
- **Name outcomes on decisions.** "Delete file" and "Keep file", never "Yes" and "No".
- **Errors give direction, not mood.** Say what went wrong and how to fix it, in the
  interface's voice. Errors do not apologize and are never vague about what happened.
  Keep error text identical wherever the same error appears.
- **Empty screens invite action.** Say what belongs here and offer the one action
  that fills it.
- **Tone:** conversational, plain verbs, sentence case, no filler, matched to the
  audience. Each element does one job.
- **Labels and help:** short visible labels; hints below the field, not in the
  placeholder; examples of the expected format where a format is required.
- **Numbers and time:** units on every number, a time range on every metric, "as of"
  on anything that can go stale, relative time ("2 min ago") with the absolute time
  available.
- **Placeholders in the build:** use the brief's real content. When you must invent
  copy, write believable, specific text and mark anything that would be a factual
  claim (a customer, a number, a quote) as a placeholder.
