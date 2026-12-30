const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const marketplace = () => json('.claude-plugin/marketplace.json');
const policy = () => json('tests/fixtures/dependency-policy.json');
const ownEntries = () => marketplace().plugins.filter((p) => typeof p.source === 'string');
const upstreamEntries = () => marketplace().plugins.filter((p) => typeof p.source !== 'string');
const manifest = (name) => json(`plugins/${name}/.claude-plugin/plugin.json`);
const entryDeps = (entry) => [...(entry.dependencies ?? [])].sort();
const manifestDeps = (name) => [...(manifest(name).dependencies ?? [])].sort();

const UPSTREAM = {
  superpowers: { source: 'url', url: 'https://github.com/obra/superpowers.git' },
  'text-to-cad': { source: 'url', url: 'https://github.com/earthtojake/text-to-cad.git' },
  ...Object.fromEntries(['claude-md-management', 'claude-security', 'code-review',
    'code-simplifier', 'mcp-server-dev', 'pyright-lsp', 'typescript-lsp'].map((n) => [n,
    { source: 'git-subdir', url: 'https://github.com/anthropics/claude-plugins-official.git',
      path: `plugins/${n}` }])),
};
const EDGES = {
  'development-loop': ['codegraph', 'cross-repo-completeness', 'stress-test', 'superpowers'],
  'cross-repo-completeness': ['codegraph', 'superpowers'],
  'presentation-superpowers': ['nonfiction-superpowers'],
  'interface-craft': ['nonfiction-superpowers'],
  roadmap: ['development-loop', 'interface-craft', 'stress-test', 'superpowers'],
  'printable-parts': ['text-to-cad'],
};

test('both catalogs pin the same nine upstream entries by full commit', () => {
  const codex = json('.agents/plugins/marketplace.json');
  const sources = upstreamEntries().map(({name, source: {sha, ...source}}) => {
    assert.match(sha, /^[0-9a-f]{40}$/u, name);
    assert.deepEqual(codex.plugins.find((p) => p.name === name)?.source, {...source, sha});
    return [name, source];
  });
  assert.deepEqual(Object.fromEntries(sources), UPSTREAM);
  const official = upstreamEntries().filter((p) => p.source.source === 'git-subdir');
  assert.equal(new Set(official.map((p) => p.source.sha)).size, 1);
  assert.ok(!marketplace().plugins.some((p) => p.name === 'workspace-skills'));
  assert.ok(!codex.plugins.some((p) => p.name === 'workspace-skills'));
  assert.ok(!marketplace().plugins.some((p) => p.name === 'frontend-design'));
  assert.ok(!marketplace().plugins.some((p) => p.name === 'huggingface-skills'));
});

test('local plugin license references resolve in standalone copies', () => {
  for (const {name} of ownEntries()) {
    if (manifest(name).license === 'SEE LICENSE IN LICENSE') {
      assert.equal(read(`plugins/${name}/LICENSE`).trimEnd(), read('LICENSE').trimEnd(), name);
    }
  }
});

test('upstream tools can be selected individually and retired integrations stay absent', () => {
  const names = Object.keys(UPSTREAM).filter((name) => !['superpowers', 'text-to-cad'].includes(name));
  const selected = planSet(...names).plugins;
  assert.deepEqual(selected.map((plugin) => plugin.name).sort(), names.sort());
  assert.ok(selected.every((plugin) => plugin.kind === 'upstream'));
  for (const name of ['context7', 'playwright']) {
    assert.ok(!marketplace().plugins.some((p) => p.name === name ||
      (p.dependencies ?? []).includes(name)), name);
  }
});

test('entry names are unique and each upstream source appears once', () => {
  const names = marketplace().plugins.map((p) => p.name);
  assert.equal(new Set(names).size, names.length);
  const sources = upstreamEntries().map((e) => JSON.stringify(e.source));
  assert.equal(new Set(sources).size, sources.length);
});

test('dependencies match the agreed edges in plugin.json and in the marketplace entry', () => {
  for (const entry of ownEntries()) {
    const want = EDGES[entry.name] ?? [];
    assert.deepEqual(entryDeps(entry), want, `${entry.name} entry dependencies`);
    assert.deepEqual(manifestDeps(entry.name), want, `${entry.name} plugin.json dependencies`);
  }
});

test('every dependency names a marketplace entry and the graph is acyclic', () => {
  const names = new Set(marketplace().plugins.map((p) => p.name));
  const graph = Object.fromEntries(ownEntries().map((e) => [e.name, entryDeps(e)]));
  for (const [from, deps] of Object.entries(graph)) {
    for (const dep of deps) assert.ok(names.has(dep), `${from} depends on missing ${dep}`);
  }
  const state = {};
  const visit = (name, trail) => {
    if (state[name] === 'done' || !graph[name]) return;
    assert.notEqual(state[name], 'open', `cycle: ${[...trail, name].join(' -> ')}`);
    state[name] = 'open';
    for (const dep of graph[name]) visit(dep, [...trail, name]);
    state[name] = 'done';
  };
  for (const name of Object.keys(graph)) visit(name, []);
});

// --- every named upstream or sibling skill has an edge ------------------------

function files(dir) {
  const out = [];
  for (const ent of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...files(rel));
    else if (/\.(md|json|js|cjs|py|yaml|yml)$/u.test(ent.name)) out.push(rel);
  }
  return out;
}

function ownOwners() {
  const owners = new Map();
  for (const entry of ownEntries()) {
    owners.set(entry.name, entry.name);
    const skillsDir = path.join(root, entry.source, 'skills');
    if (fs.existsSync(skillsDir)) {
      for (const s of fs.readdirSync(skillsDir)) owners.set(s, entry.name);
    }
  }
  return owners;
}

function mentions(plugin) {
  const { upstream, ambiguousNames } = policy();
  const owners = ownOwners();
  const bare = new Map(owners);
  for (const [up, skills] of Object.entries(upstream)) {
    bare.set(up, up);
    for (const s of skills) bare.set(s, up);
  }
  const found = new Map();
  const add = (owner, name, file) => {
    if (owner === plugin) return;
    if (!found.has(owner)) found.set(owner, []);
    found.get(owner).push(`${name} (${file})`);
  };
  for (const file of files(`plugins/${plugin}`)) {
    if (/NOTICE/u.test(file) || file.endsWith('plugin.json')) continue;
    const text = read(file);
    for (const m of text.matchAll(/\b([a-z][a-z0-9-]+):([a-z][a-z0-9-]+)\b/gu)) {
      const owner = bare.get(m[2]);
      if (m[1] === owner || (bare.get(m[1]) === m[1] && bare.get(m[2]) === m[1])) {
        add(owner, `${m[1]}:${m[2]}`, file);
      }
    }
    for (const m of text.matchAll(/`([a-z][a-z0-9-]+)`/gu)) {
      const owner = bare.get(m[1]);
      if (owner && !(m[1] in ambiguousNames && m[1] !== 'cad')) add(owner, m[1], file);
    }
    // Plain prose: hyphenated names only, since single words such as "brainstorming" or
    // "render" are ordinary English. Skipped inside backticks (already counted above).
    for (const m of text.matchAll(/(?<![\w`:-])([a-z][a-z0-9]*(?:-[a-z0-9]+)+)(?![\w`:-])/gu)) {
      const owner = bare.get(m[1]);
      if (owner && !(m[1] in ambiguousNames)) add(owner, m[1], file);
    }
  }
  return found;
}

test('every named upstream or sibling skill has a dependency edge or a cycle-forced exception', () => {
  const { optional, ignore } = policy();
  const failures = [];
  for (const entry of ownEntries()) {
    const deps = new Set(entryDeps(entry));
    for (const [owner, hits] of mentions(entry.name)) {
      if (deps.has(owner)) continue;
      if (optional.some((o) => o.from === entry.name && o.to === owner)) continue;
      const rest = hits.filter((h) => !ignore.some((i) => i.plugin === entry.name &&
        h.startsWith(`${i.name} `)));
      if (rest.length) failures.push(`${entry.name} names ${owner}: ${rest.slice(0, 3).join(', ')}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('every optional and ignore exception still matches a mention in the text', () => {
  const { optional, ignore } = policy();
  for (const o of optional) {
    assert.ok(mentions(o.from).has(o.to), `stale optional ${o.from} -> ${o.to}`);
  }
  for (const i of ignore) {
    const hits = [...mentions(i.plugin).values()].flat();
    assert.ok(hits.some((h) => h.startsWith(`${i.name} `)), `stale ignore ${i.plugin} ${i.name}`);
  }
});

test('optional exceptions are real cycle breakers with a reason', () => {
  const graph = Object.fromEntries(ownEntries().map((e) => [e.name, entryDeps(e)]));
  const reaches = (from, to, seen = new Set()) => {
    if (from === to) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    return (graph[from] ?? []).some((d) => reaches(d, to, seen));
  };
  for (const o of policy().optional) {
    assert.ok(o.reason && o.reason.length > 10, `${o.from} -> ${o.to} needs a reason`);
    assert.ok(reaches(o.to, o.from),
      `${o.from} -> ${o.to} would not close a cycle, so it must be an edge`);
  }
});

test('no roadmap text tells the agent to use frontend-design; interface-craft is named', () => {
  for (const file of files('plugins/roadmap')) {
    assert.doesNotMatch(read(file), /frontend-design/u, file);
  }
  assert.match(read('plugins/roadmap/skills/roadmap/SKILL.md'), /interface-craft/u);
});

// --- plugin-set.cjs ----------------------------------------------------------

const planSet = (...args) => JSON.parse(execFileSync('node',
  [path.join(root, 'scripts/plugin-set.cjs'), '--json', ...args], { encoding: 'utf8' }));

test('plugin-set closure is in install order with ids, kinds and requires', () => {
  const out = planSet('development-loop');
  assert.equal(out.marketplace, 'doyled-it-skills');
  const names = out.plugins.map((p) => p.name);
  assert.equal(names.at(-1), 'development-loop');
  assert.deepEqual([...names].sort(), ['codegraph', 'cross-repo-completeness',
    'development-loop', 'stress-test', 'superpowers']);
  const pos = (n) => names.indexOf(n);
  for (const p of out.plugins) {
    for (const r of p.requires) assert.ok(pos(r) < pos(p.name), `${r} before ${p.name}`);
    assert.equal(p.id, `${p.name}@doyled-it-skills`);
  }
  assert.equal(out.plugins.find((p) => p.name === 'superpowers').kind, 'upstream');
  assert.equal(out.plugins.find((p) => p.name === 'codegraph').kind, 'own');
});

test('plugin-set with no names covers every own plugin and every upstream they need', () => {
  const names = planSet().plugins.map((p) => p.name);
  for (const e of ownEntries()) assert.ok(names.includes(e.name), e.name);
  for (const dep of ownEntries().flatMap(entryDeps)) assert.ok(names.includes(dep), dep);
  assert.equal(new Set(names).size, names.length);
});

test('plugin-set rejects an unknown plugin', () => {
  assert.throws(() => execFileSync('node', [path.join(root, 'scripts/plugin-set.cjs'), 'nope'],
    { encoding: 'utf8', stdio: 'pipe' }));
});

test('plugin-set text mode prints one id per line', () => {
  const text = execFileSync('node', [path.join(root, 'scripts/plugin-set.cjs'),
    'printable-parts'], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(text, ['text-to-cad@doyled-it-skills', 'printable-parts@doyled-it-skills']);
});
