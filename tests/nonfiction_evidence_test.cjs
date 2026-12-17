const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

const script = path.resolve(__dirname, '..',
  'plugins/nonfiction-superpowers/skills/gathering-evidence/scripts/evidence.cjs');

const good = {
  id: 'E1', claim: 'Two of four drafts were reviewed.', type: 'internal', source: 'review notes',
  locator: '12 Sep', quote: 'reviewed drafts 1 and 3', status: 'supported',
};
const brief = '# Brief\n\n## Requirements\n\n- R1: Report results.\n- R2: Recommend next steps.\n';
const outline = '# Outline\n\n## Results (R1)\n\n- P1: Two of four were reviewed. [E1]\n\n## Next (R2)\n\n- P2: Review the rest. [E1]\n';

function work(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evidence-'));
  const all = { 'brief.md': brief, 'outline.md': outline, 'evidence.json': JSON.stringify([good]), ...files };
  for (const [name, text] of Object.entries(all)) if (text !== null) fs.writeFileSync(path.join(dir, name), text);
  return dir;
}
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const check = (files) => run('check', '--dir', work(files));

test('a linked outline and draft pass', () => {
  const r = check({ 'draft.md': '## Results\n\nSupervisors reviewed 2 of 4 drafts. [E1]\n' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('a draft is optional before the drafting phase', () => {
  assert.equal(check({}).status, 0);
});

test('a number without a tag is reported with its line', () => {
  const r = check({ 'draft.md': '## Results\n\nCosts fell by 14%.\n' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /draft\.md:3/u);
  assert.match(r.stdout, /14%/u);
});

test('a number written as a word counts when it is a count of something measured', () => {
  const r = check({ 'draft.md': 'Neither of the two drafts and none of the three runs passed.\n' });
  assert.equal(r.status, 1);
});

test('reference numbers are not facts', () => {
  const r = check({ 'draft.md': [
    '## 2. Results for 30 December 2026', '', 'See Figure 3, Table 2 and Section 4.1.',
    'The rule is in IRM 5.19.8.4 and Form 12153.', 'It follows Document 6209.', '1. First item',
    '', 'Contract No. ABC-99-D-00005.', '',
  ].join('\n') });
  assert.equal(r.status, 0, r.stdout);
});

test('code fences and inline code are skipped', () => {
  const r = check({ 'draft.md': 'Run `head -20 file`.\n\n```\nretries: 14\n```\n' });
  assert.equal(r.status, 0, r.stdout);
});

test('a tag in a table row covers that row only', () => {
  const ok = check({ 'draft.md': '| Process | Reviewed |\n|---|---|\n| Deck [E1] | 2 of 4 |\n' });
  assert.equal(ok.status, 0, ok.stdout);
  const bad = check({ 'draft.md': '| Process | Reviewed |\n|---|---|\n| Deck [E1] | 2 of 4 |\n| Fence | 3 of 5 |\n' });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /draft\.md:4/u);
});

test('a tag covers its own sentence, not the next one', () => {
  const r = check({ 'draft.md': 'Supervisors reviewed 2 drafts. [E1] Costs fell by 14%.\n' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /14%/u);
  assert.doesNotMatch(r.stdout, /reviewed 2 drafts/u);
});

test('a sentence can be exempted with a reason but not without one', () => {
  assert.equal(check({ 'draft.md': 'This report has 5 parts. [none: describes this report]\n' }).status, 0);
  assert.equal(check({ 'draft.md': 'This report has 5 parts. [none]\n' }).status, 1);
});

test('unknown, duplicate and unusable evidence ids fail by name', () => {
  assert.match(check({ 'draft.md': 'It passed. [E9]\n' }).stdout, /E9/u);
  assert.match(check({ 'evidence.json': JSON.stringify([good, good]) }).stdout, /duplicate.*E1/iu);
  const r = check({ 'evidence.json': JSON.stringify([{ ...good, status: 'unsupported' }]), 'draft.md': 'It passed. [E1]\n' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /E1.*unsupported/u);
});

test('partial evidence needs its limits written down', () => {
  assert.match(check({ 'evidence.json': JSON.stringify([{ ...good, status: 'partial' }]) }).stdout, /E1.*limits/u);
  assert.equal(check({ 'evidence.json': JSON.stringify([{ ...good, status: 'partial', limits: 'one reviewer' }]) }).status, 0);
});

test('entries need a known type, a source and a locator', () => {
  assert.match(check({ 'evidence.json': JSON.stringify([{ ...good, type: 'vibes' }]) }).stdout, /E1.*type/u);
  assert.match(check({ 'evidence.json': JSON.stringify([{ ...good, locator: '' }]) }).stdout, /E1.*locator/u);
});

test('outline points without evidence and uncovered requirements fail', () => {
  const r = check({ 'outline.md': '## Results (R1)\n\n- P1: It works.\n' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /P1/u);
  assert.match(r.stdout, /R2/u);
});

test('an outline point can be marked as a question', () => {
  const r = check({ 'outline.md': '## All (R1, R2)\n\n- P1: How long does review take? [question]\n' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /P1.*question/u);
  assert.equal(run('check', '--phase', 'outline', '--dir',
    work({ 'outline.md': '## All (R1, R2)\n\n- P1: How long? [question]\n', 'evidence.json': '[]' })).status, 0);
});

test('bad input gives one line and exit 2', () => {
  for (const files of [{ 'evidence.json': '{oops' }, { 'evidence.json': '{}' }, { 'evidence.json': null }, { 'outline.md': null }]) {
    const r = check(files);
    assert.equal(r.status, 2, r.stdout);
    assert.equal(r.stderr.trim().split('\n').length, 1, r.stderr);
  }
  assert.equal(run('check').status, 2);
  assert.equal(run('nonsense').status, 2);
});

test('strip removes tags cleanly and leaves ordinary brackets', () => {
  const dir = work({ 'draft.md': 'Reviewed 2 of 4 [E1]. Then [E1, E2] more. See [the guide](x.md). [none: structure]\n\n| Deck [E1] | 2 |\n' });
  const r = run('strip', '--dir', dir);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(path.join(dir, 'final.md'), 'utf8'),
    'Reviewed 2 of 4. Then more. See [the guide](x.md).\n\n| Deck | 2 |\n');
  assert.match(fs.readFileSync(path.join(dir, 'draft.md'), 'utf8'), /\[E1\]/u);
});

test('strip refuses to overwrite the draft', () => {
  const dir = work({ 'draft.md': 'Text [E1].\n' });
  assert.equal(run('strip', '--dir', dir, '--out', 'draft.md').status, 2);
});

test('the final check needs a draft and recorded review findings', () => {
  const draft = { 'draft.md': 'Supervisors reviewed 2 of 4 drafts. [E1]\n' };
  const final = (files) => run('check', '--dir', work(files), '--phase', 'final');
  assert.match(final({}).stdout, /draft\.md is missing/u);
  const unreviewed = final(draft);
  assert.equal(unreviewed.status, 1);
  assert.match(unreviewed.stdout, /findings\.md is missing/u);
  assert.equal(final({ ...draft, 'findings.md': 'No findings.\n' }).status, 0);
});

test('an all-capitals name before a count does not hide the number', () => {
  for (const text of ['NASA 270 readers said yes.', 'The GPU 8 nodes failed.', 'About thirty percent agreed.']) {
    assert.equal(check({ 'draft.md': `${text}\n` }).status, 1, text);
  }
});

test('a short piece needs only evidence and a draft', () => {
  const short = (draft) => run('check', '--dir',
    work({ 'brief.md': null, 'outline.md': null, 'draft.md': draft }), '--phase', 'short');
  assert.equal(short('Supervisors reviewed 2 of 4 drafts. [E1]\n').status, 0);
  assert.equal(short('Supervisors reviewed 2 of 4 drafts.\n').status, 1);
});
