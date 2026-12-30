const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

test('Orca cleanup presents the dry run and waits for explicit confirmation', () => {
  const skill = fs.readFileSync(path.resolve(__dirname, '../../plugins/orca-housekeeping/skills/orca-worktree-cleanup/SKILL.md'), 'utf8');
  const cleanup = skill.split('## Worktree cleanup')[1];
  assert.match(cleanup, /dry run[\s\S]*report[\s\S]*ask[\s\S]*wait for explicit confirmation[\s\S]*`--apply`/iu);
  assert.doesNotMatch(cleanup, /request is the go-ahead|straight after/iu);
});

test('Orca handoff documents the Claude Code requirement and monitor setup', () => {
  const skill = fs.readFileSync(path.resolve(__dirname, '../../plugins/orca-housekeeping/skills/orca-orchestrator-handoff/SKILL.md'), 'utf8');
  assert.match(skill, /The handoff requires Claude Code/u);
  assert.match(skill, /Orchestrator context monitor[\s\S]*every 20 minutes[\s\S]*--precheck/u);
  assert.match(skill, /cache path changes with each plugin version/u);
});
