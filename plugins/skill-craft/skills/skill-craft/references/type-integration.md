# Integration skills

An integration skill adds operating judgment to an MCP server or external service that
exposes tools but no guidance: a document store, a tracker, a messaging service, a cloud
API.

## Structure

- Which tool or endpoint does what, with fully qualified tool names
  (`ServerName:tool_name` in prose).
- Safety rules: stay inside the person's own data and tenant; read before write; separate
  read-only from write operations; never delete without an explicit request.
- One reference per sub-service, with a "read this before the first call" table.
- Authentication and environment stated (required variables, scopes), never credentials
  in the skill.
- Error, rate-limit and retry handling.
- Pair with the tools' own descriptions rather than restating their schemas.
- For writes that matter, a fresh review subagent checks the resulting state against the
  request.

## Failure modes

- Restating tool schemas, which then go stale and cost context.
- Routing to the wrong connector when several overlap.
- Writes that overwrite the person's data.
- Assuming a server that is not installed.

## Testing

- A fake or sandbox backend; assert on the calls made, not on the prose reply.
- Tasks that require reading before writing, with seeded data the agent must not damage.
- Selection: connector-specific phrasing, with negatives where a local file or another
  connector is the right tool.

## Freedom

Medium: safety rules are fixed; task composition is free.
