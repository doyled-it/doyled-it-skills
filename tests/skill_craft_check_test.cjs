const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { spawnSync } = require('node:child_process');

const script = path.resolve(__dirname, '../plugins/skill-craft/skills/skill-testing/scripts/check-skill.cjs');

function skillDir(t, name, frontmatter, body, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-skill-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\n${frontmatter}\n---\n\n${body}\n`);
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), content);
  }
  return dir;
}
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('a well-formed skill passes with a JSON report', (t) => {
  const dir = skillDir(t, 'good-skill', 'name: good-skill\ndescription: Use when testing the checker.',
    'See [ref](references/ref.md).', { 'references/ref.md': '# Ref\n' });
  const result = run(dir, '--json');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.errors.length, 0);
});

test('broken frontmatter, links and limits fail with specific messages', (t) => {
  const dir = skillDir(t, 'bad-skill', 'name: Other_Name\ndescription: <b>' + 'x'.repeat(1030),
    'See [gone](references/missing.md) and [deep](references/a/b.md) and C:\\path\\file.', {});
  const result = run(dir);
  assert.equal(result.status, 1);
  for (const message of [/name .*must match the directory/iu, /name .*lowercase/iu, /description .*1024/iu,
    /angle brackets/iu, /references\/missing\.md.*does not exist/iu, /one level deep/iu, /backslash/iu]) {
    assert.match(result.stdout, message);
  }
});

test('house rules are opt-in and long references want a table of contents', (t) => {
  const long = '# Long\n' + Array.from({ length: 120 }, (_, i) => `line ${i}`).join('\n');
  const dir = skillDir(t, 'house-skill', 'name: house-skill\ndescription: Helps with things \u2014 a lot.',
    'Body [l](references/long.md).', { 'references/long.md': long });
  const plain = run(dir);
  assert.equal(plain.status, 0, plain.stdout);
  assert.match(plain.stdout, /warning.*table of contents/iu);
  const house = run(dir, '--house');
  assert.equal(house.status, 1);
  assert.match(house.stdout, /em dash/iu);
  assert.match(house.stdout, /Use when/u);
});

test('usage errors exit 2 and name the fix', () => {
  const result = run();
  assert.equal(result.status, 2);
  assert.match(result.stderr, /usage: node .*check-skill\.cjs/iu);
});
