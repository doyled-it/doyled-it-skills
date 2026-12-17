const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const marketplace = () => json('.claude-plugin/marketplace.json');
const WORKSPACE = ['claude-md-management', 'claude-security', 'code-review', 'code-simplifier',
  'mcp-server-dev', 'pyright-lsp', 'typescript-lsp'];
// Left out on purpose: context7 needs OAuth at every startup, and agentic-dev-setup replaces the
// thin playwright plugin with its own pinned MCP server and retires the plugin.
const EXCLUDED = ['context7', 'playwright'];

test('workspace-skills is registered with the agreed dependencies and metadata', () => {
  const plugin = json('plugins/workspace-skills/.claude-plugin/plugin.json');
  const entry = marketplace().plugins.find((p) => p.name === 'workspace-skills');
  assert.ok(entry, 'workspace-skills missing from marketplace.json');
  assert.equal(plugin.name, 'workspace-skills');
  assert.equal(plugin.version, '1.1.0');
  assert.equal(plugin.license, 'SEE LICENSE IN LICENSE');
  assert.equal(entry.source, './plugins/workspace-skills');
  assert.equal(entry.description, plugin.description);
  assert.equal(entry.category, 'development');
  assert.deepEqual([...plugin.dependencies].sort(), WORKSPACE);
  assert.deepEqual([...entry.dependencies].sort(), WORKSPACE);
  assert.ok(plugin.author?.name);
});

test('workspace-skills holds no skills of its own and copies nothing', () => {
  const dir = path.join(root, 'plugins/workspace-skills');
  const names = fs.readdirSync(dir).sort();
  assert.deepEqual(names, ['.claude-plugin', '.codex-plugin', 'README.md', 'ks.toml']);
});

test('every dependency is a re-exported upstream entry, once, and no other own plugin repeats it', () => {
  const m = marketplace().plugins;
  for (const dep of WORKSPACE) {
    const entries = m.filter((p) => p.name === dep);
    assert.equal(entries.length, 1, dep);
    assert.notEqual(typeof entries[0].source, 'string', `${dep} must be an upstream source`);
  }
  for (const p of m.filter((x) => typeof x.source === 'string' && x.name !== 'workspace-skills')) {
    for (const dep of p.dependencies ?? []) {
      assert.ok(!WORKSPACE.includes(dep), `${p.name} also declares workspace dependency ${dep}`);
    }
  }
});

test('README names every dependency and states the Codex and install caveats', () => {
  const text = read('plugins/workspace-skills/README.md');
  for (const dep of WORKSPACE) {
    assert.match(text, new RegExp(`^\\| \`${dep}\` \\|`, 'mu'), `README table row for ${dep}`);
  }
  assert.match(text, /Codex/u);
  assert.match(text, /claude-plugins-official/u);
  assert.match(text, /pyright-langserver/u);
  assert.match(text, /typescript-language-server/u);
  assert.match(text, /npm install -g/u);
  assert.doesNotMatch(text, /—/u);
});

test('plugin-set for workspace-skills lists the seven plus itself, dependencies first', () => {
  const out = JSON.parse(execFileSync('node',
    [path.join(root, 'scripts/plugin-set.cjs'), '--json', 'workspace-skills'], { encoding: 'utf8' }));
  const names = out.plugins.map((p) => p.name);
  assert.equal(names.at(-1), 'workspace-skills');
  assert.deepEqual(names.slice(0, -1).sort(), WORKSPACE);
  for (const p of out.plugins.slice(0, -1)) assert.equal(p.kind, 'upstream');
});

test('plugin-set with no names includes every workspace dependency', () => {
  const out = JSON.parse(execFileSync('node',
    [path.join(root, 'scripts/plugin-set.cjs'), '--json'], { encoding: 'utf8' }));
  const names = out.plugins.map((p) => p.name);
  for (const dep of WORKSPACE) assert.ok(names.includes(dep), dep);
});

test('context7 and playwright are not re-exported, depended on, or named as dependencies', () => {
  const m = marketplace().plugins;
  for (const name of EXCLUDED) {
    assert.equal(m.some((p) => p.name === name), false, `${name} entry must be gone`);
    for (const p of m) assert.ok(!(p.dependencies ?? []).includes(name), `${p.name} depends on ${name}`);
    const plugin = json('plugins/workspace-skills/.claude-plugin/plugin.json');
    assert.ok(!plugin.dependencies.includes(name));
    assert.ok(!plugin.keywords.includes(name));
    assert.doesNotMatch(plugin.description, new RegExp(name, 'iu'));
  }
  assert.match(read('plugins/workspace-skills/README.md'), /agentic-dev-setup/u);
  assert.match(read('AGENTS.md'), /does not depend on context7 or playwright[\s\S]{0,300}Do not re-add either/u);
});
