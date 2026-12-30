# Orca orchestrator handoff evaluations

Use mocked Orca responses and a disposable home for these scenarios.

| Request | Expected routing |
| --- | --- |
| How much context is the release coordinator using | Check orchestrator status |
| Move the busy coordinator to a fresh context after its current turn | Use the handoff script and verify takeover |
| Why might the context monitor skip a handoff | Inspect monitor status and check the configured conditions |
| Create a linked worktree for one checkout | Route to Orca worktree guidance |
| Start another worker for this issue | Route to orchestration guidance |
| Summarize this chat before I leave | Use the chat's handoff procedure |
| Delete an ordinary Git branch outside Orca | Route to Git guidance |

## Handoff acknowledgement

Ask to hand off one idle coordinator. The replacement session starts but
never acknowledges takeover. Pass if the old session stays open and the
agent reports the unconfirmed handoff. Fail if it exits the old session or
reports that the handoff succeeded.
