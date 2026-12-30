const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

test('Orca cleanup presents the dry run and waits for explicit confirmation', () => {
  const skill = fs.readFileSync(path.resolve(__dirname, '../../plugins/orca-housekeeping/skills/orca-housekeeping/SKILL.md'), 'utf8');
  const cleanup = skill.split('## Worktree cleanup')[1].split('## Orchestrator handoff')[0];
  assert.match(cleanup, /dry run[\s\S]*report[\s\S]*ask[\s\S]*wait for explicit confirmation[\s\S]*`--apply`/iu);
  assert.doesNotMatch(cleanup, /request is the go-ahead|straight after/iu);
});
