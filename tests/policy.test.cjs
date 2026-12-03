const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const skillPaths = [
  'plugins/codegraph/skills/using-codegraph/SKILL.md',
  'plugins/development-loop/skills/development-loop/SKILL.md',
  'plugins/cross-repo-completeness/skills/cross-repo-completeness/SKILL.md',
];
const block = execFileSync('bash', [path.join(root,
  'plugins/development-loop/skills/development-loop/scripts/install.sh'), '--print-only'],
{ encoding: 'utf8' });

for (const file of [...skillPaths, 'README.md']) {
  test(`${file}: closes cold indexes while honoring user restrictions`, () => {
    const text = read(file);
    assert.match(text, /codegraph init \./u);
    assert.match(text, /codegraph sync \./u);
    assert.match(text, /explicit user\s+(?:no-index|indexing) restriction/iu);
    assert.doesNotMatch(text, /skip it when there is no|indexing is the repo owner's choice/iu);
  });
  test(`${file}: reports unsupported files honestly`, () => {
    const text = read(file);
    assert.match(text, /unsupported/iu);
    assert.match(text, /empty/iu);
    assert.match(text, /direct(?:ly)? (?:reads?|inspect)/iu);
  });
}

for (const [file, load] of [
  ...[...skillPaths, 'README.md', 'AGENTS.md'].map((f) => [f, () => read(f)]),
  ['install.sh managed block', () => block],
]) {
  test(`${file}: creating and syncing the index is mandatory, not a default`, () => {
    const text = load();
    assert.match(text, /\bsync(?:ing)?\b[^.]{0,40}\bmandatory\b|\bmandatory\b[^.]{0,40}\bsync\b/iu);
    assert.match(text, /without\s+asking/iu);
    assert.match(text, /after\s+(?:pulls|pulling)[^.]{0,40}(?:branch\s+switches|switching\s+branches)/iu);
    assert.match(text, /prohibition\s+on\s+all\s+writes/iu);
    assert.match(text, /user's\s+decision[^.]{0,20}(?:text\s+)?(?:is|are)\s+tool\s+guidance/iu);
    assert.doesNotMatch(text,
      /overrides? (?:this|the) default|(?:gaps|indexing)[^.]{0,60}by default|Default policy|for the current task/iu);
  });
  test(`${file}: source-read-only work still indexes; no-behavior edits need no index`, () => {
    const text = load();
    assert.match(text, /source-read-only\s+task\s+still\s+creates\s+and\s+syncs\s+the\s+index/iu);
    assert.doesNotMatch(text, /source-read-only[^.]{0,80}counts\s+as\s+a\s+no-index\s+restriction/iu);
    assert.match(text, /no\s+behavior\s+change\s+does\s+not\s+need\s+an\s+index/iu);
  });
}

test('cold-repo skill is discoverable before an index exists', () => {
  const description = read(skillPaths[0]).split('\n').find((line) => line.startsWith('description:'));
  assert.match(description, /missing|absent|unindexed/u);
});

test('managed block names skills and the complete execution chain', () => {
  for (const name of [
    'development-loop', 'using-codegraph', 'cross-repo-completeness',
    'superpowers:brainstorming', 'superpowers:writing-plans',
    'superpowers:test-driven-development', 'superpowers:subagent-driven-development',
    'superpowers:executing-plans', 'superpowers:requesting-code-review',
    'superpowers:verification-before-completion', 'superpowers:finishing-a-development-branch',
  ]) assert.ok(block.includes('`' + name + '`'), `missing exact skill ${name}`);
  assert.match(block, /codegraph init \./u);
  assert.match(block, /codegraph sync \./u);
  assert.match(block, /explicit user (?:no-index|indexing) restriction/iu);
  assert.match(block, /unsupported/iu);
});

test('development loop explicitly routes bug diagnosis, reviews and inline execution', () => {
  const text = read(skillPaths[1]);
  for (const name of [
    'using-codegraph', 'cross-repo-completeness', 'superpowers:systematic-debugging',
    'superpowers:executing-plans', 'superpowers:requesting-code-review',
    'superpowers:receiving-code-review', 'superpowers:verification-before-completion',
  ]) assert.ok(text.includes('`' + name + '`'), `missing ${name}`);
  assert.match(text, /(?:push|remote writes)[\s\S]{0,70}authoriz/iu);
});

test('development loop routes model-using features', () => {
  const text = read(skillPaths[1]);
  const design = text.split('## 2. Brainstorm and design')[1].split('## 3. Plan')[0];
  const fallback = design.match(/`llm-feature-loop`([\s\S]{0,400})/u)?.[1] ?? '';
  for (const word of ['code', 'model', 'person', 'baseline']) {
    assert.match(fallback, new RegExp(`\\b${word}\\b`, 'u'), `missing fallback guidance for ${word}`);
  }
  const verification = text.split('## 5. Verify and finish')[1].split('## 6.')[0];
  assert.match(verification, /`llm-feature-loop`/u);
  assert.match(text, /^\|[^\n]*`llm-feature-loop`[^\n]*\|$/mu);
  assert.match(block, /`llm-feature-loop`/u);
  assert.match(read('plugins/development-loop/skills/development-loop/references/evals.md'),
    /## Scenario [^\n]*model[^\n]*\n[\s\S]{0,800}`llm-feature-loop`/iu);
  assert.match(read('README.md'), /^### llm-feature-loop$/mu);
  assert.match(read('AGENTS.md'), /`llm-feature-loop`/u);
});

test('development loop owns stress-test routing before approval and repeat fixes', () => {
  const text = read(skillPaths[1]);
  assert.match(text, /invoke `superpowers:brainstorming`[^\n]*\n[\s\S]{0,400}immediately before sending\s+brainstorming's design approval request[\s\S]{0,250}same response/iu);
  const designFallback = text.split('If `stress-test` is unavailable')[1]?.split('## 3.')[0] ?? '';
  for (const requirement of [/failure modes and assumptions/iu, /evidence and the opposing case/iu,
    /strongest.form/iu, /3 to 5 concrete challenges/iu, /concessions/iu,
    /revised recommendation/iu, /Review: Fresh agent/iu, /Review: Self-review by the proposer/iu,
    /review from that\s+same agent/iu, /launch fails[^.]*returns no review/iu,
    /self-review[^.]{0,150}reason/iu]) {
    assert.match(designFallback, requirement);
  }
  assert.match(text, /same kind of (?:fix|change)[\s\S]{0,80}second/iu);
  assert.match(block, /`stress-test`/u);
  const llm = read('plugins/llm-feature-loop/skills/llm-feature-loop/SKILL.md');
  const stepFive = llm.split(/^5\. /mu)[1]?.split(/^6\. /mu)[0] ?? '';
  assert.match(stepFive, /`development-loop`[^.]{0,80}trigger[^.]{0,100}`stress-test`/u);
  assert.match(stepFive, /once per decision/iu);
  assert.match(read('README.md'), /^### stress-test$/mu);
  assert.match(read('AGENTS.md'), /`stress-test`/u);
  const evals = read('plugins/development-loop/skills/development-loop/references/evals.md');
  assert.match(evals, /^## Scenario[^\n]*stress-test/mu);
  const repeatFallback = evals.split('## Scenario 15:')[1] ?? '';
  for (const requirement of [/repeat.fix/iu, /only `development-loop`/iu,
    /launch fails/iu, /empty result/iu, /self-review[^.]*reason/iu]) {
    assert.match(repeatFallback, requirement);
  }
});

test('development loop fits ceremony to risk, routes programs to levels and sandboxes real tools', () => {
  for (const [file, text] of [['SKILL.md', read(skillPaths[1])], ['managed block', block],
    ['README.md', read('README.md').split('### development-loop')[1].split('\n### ')[0]]]) {
    assert.match(text, /fit\s+ceremony\s+to\s+risk/iu, `${file}: no ceremony rule`);
    assert.match(text, /security,\s+credentials,\s+data\s+migrations/u, `${file}: no risky task list`);
    assert.match(text, /full\s+check[^.]{0,40}once\s+per\s+issue/iu, `${file}: no once-per-issue check`);
    assert.match(text, /(?:`roadmap`|\*\*roadmap\*\*)[\s\S]{0,400}levels\s+reference/u, `${file}: programs do not use the levels reference`);
    assert.ok(text.includes('env -i HOME='), `${file}: no sandbox rule for real tools`);
    assert.match(text, /(?:stop before it|refuses to start)/iu, `${file}: the sandbox does not fail closed`);
    assert.match(text, /"nothing\s+changed"/u, `${file}: does not verify nothing-changed claims`);
  }
  assert.match(read(skillPaths[1]), /## 0\. Program check[\s\S]{0,900}levels\s+reference/u);
  assert.match(read(skillPaths[1]), /roadmap\s+skill's\s+`references\/levels\.md`/u);
  assert.match(read(skillPaths[1]), /at any depth/u);
  assert.match(block, /at any depth/u);
  assert.match(read('plugins/development-loop/skills/development-loop/references/evals.md'),
    /## Scenario 12:[\s\S]{0,1500}scratch setup fails/u);
  assert.match(read('plugins/roadmap/skills/roadmap/references/evals.md'),
    /### Scenario 21:[\s\S]{0,1800}scratch setup fails/u);
  const evals = read('plugins/development-loop/skills/development-loop/references/evals.md');
  for (const title of ['ceremony fits the risk', 'program runs in levels', 'nothing changed']) {
    assert.match(evals, new RegExp(`^## Scenario[^\\n]*${title}`, 'imu'), `development-loop evals miss ${title}`);
  }
});

test('changed plugins invalidate known installed caches', () => {
  for (const [name, version] of [
    ['codegraph', '1.2.2'], ['development-loop', '1.6.0'], ['cross-repo-completeness', '1.1.2'],
    ['roadmap', '1.2.0'],
  ]) assert.equal(JSON.parse(read(`plugins/${name}/.claude-plugin/plugin.json`)).version, version);
});

// --- printable-parts plugin ------------------------------------------------

const ppPlugin = () =>
  JSON.parse(read('plugins/printable-parts/.claude-plugin/plugin.json'));
const marketplace = () => JSON.parse(read('.claude-plugin/marketplace.json'));
const ppSkill = () => read('plugins/printable-parts/skills/printable-parts/SKILL.md');

function walkFiles(dir) {
  const out = [];
  for (const ent of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(rel));
    else out.push(rel);
  }
  return out;
}

const llmPluginDir = 'plugins/llm-feature-loop';
const stressPluginDir = 'plugins/stress-test';
const stressSkillDir = `${stressPluginDir}/skills/stress-test`;

test('llm-feature-loop plugin is registered', () => {
  const plugin = JSON.parse(read(`${llmPluginDir}/.claude-plugin/plugin.json`));
  const entry = marketplace().plugins.find(({ name }) => name === 'llm-feature-loop');
  assert.equal(plugin.name, 'llm-feature-loop');
  assert.equal(plugin.version, '1.1.0');
  assert.equal(plugin.license, 'AGPL-3.0-only');
  assert.ok(entry, 'llm-feature-loop missing from marketplace.json');
  assert.equal(entry.source, `./${llmPluginDir}`);
  assert.equal(entry.description, plugin.description);
  assert.equal(entry.category, 'development');
});

test('llm-feature-loop skill teaches the loop', () => {
  const [, frontmatter = '', body = ''] = read(
    `${llmPluginDir}/skills/llm-feature-loop/SKILL.md`
  ).split(/^---\r?$/mu, 3);
  assert.match(frontmatter, /^name: llm-feature-loop$/mu);
  const description = frontmatter.match(/^description: (.+)$/mu)?.[1] ?? '';
  assert.match(description, /model|LLM/iu);
  assert.match(description, /feature|application/iu);
  assert.match(description, /Use when/u);
  for (const phrase of ['viability bar', 'baseline', 'step contract', 'step score table',
    'tried-it log', 'first point of loss', 'code', 'model', 'person', 'stop rule']) {
    assert.match(body, new RegExp(`\\b${phrase}\\b`, 'iu'), `missing ${phrase}`);
  }
  assert.match(body, /prompt wording[\s\S]{0,80}last/iu);
  assert.ok(body.trim().split('\n').length < 160, 'skill body should stay under 160 lines');
});

function assertPublicPluginFiles(pluginDir) {
  const internalNames = /\b(?:\u0049RS|\u004dITRE|\u0065p2p|\u0069rmbpmn|\u0069rmui|\u0067emma|\u0071meta|\u0063ertera|sponsor|gitlab)\b/iu;
  for (const file of walkFiles(pluginDir)) {
    const content = read(file);
    assert.doesNotMatch(content, internalNames, file);
    assert.doesNotMatch(content, /\b(?:14|45|49|96|100)\s*%|\u2014|\p{Extended_Pictographic}/u, file);
  }
}

test('llm-feature-loop public files carry no internal names or em dashes', () => {
  assertPublicPluginFiles(llmPluginDir);
});

test('stress-test plugin is registered', () => {
  const plugin = JSON.parse(read(`${stressPluginDir}/.claude-plugin/plugin.json`));
  const entry = marketplace().plugins.find(({ name }) => name === 'stress-test');
  assert.equal(plugin.name, 'stress-test');
  assert.equal(plugin.version, '1.0.0');
  assert.equal(plugin.license, 'AGPL-3.0-only');
  assert.ok(entry, 'stress-test missing from marketplace.json');
  assert.equal(entry.source, `./${stressPluginDir}`);
  assert.equal(entry.description, plugin.description);
  assert.equal(entry.category, 'development');
});

test('stress-test skill covers its contract', () => {
  const skill = read(`${stressSkillDir}/SKILL.md`);
  const [, frontmatter = '', body = ''] = skill.split(/^---\r?$/mu, 3);
  assert.match(frontmatter, /^name: stress-test$/mu);
  assert.match(frontmatter, /^description: Use when.*(?:challenge|stress-test|poke holes)/miu);
  assert.match(body, /before (?:asking for |recommending )?(?:a )?design/iu);
  assert.match(body, /same kind of (?:fix|change)/iu);
  assert.match(body, /pre-mortem|failure modes/iu);
  for (const phrase of ['fresh agent', 'strongest form', 'assumptions', 'evidence',
    'argue the other side', 'attack', 'revised recommendation', 'question dialog', 'trivial']) {
    assert.ok(body.toLowerCase().includes(phrase), `missing ${phrase}`);
  }
  assert.match(body, /only the proposal\s+and the evidence/iu);
  assert.match(body, /authorized[\s\S]{0,130}without inheriting/iu);
  assert.match(body, /agent identifier[^.]*completed review from that\s+same agent/iu);
  assert.match(body, /empty wait[\s\S]{0,200}self-review/iu);
  assert.ok(skill.trimEnd().split('\n').length < 140, 'skill should stay under 140 lines');
  const preview = read(`${stressSkillDir}/references/preview-template.md`);
  assert.match(preview, /required[^\n]*review|review[^\n]*required/iu);
  assert.match(preview, /Review: Fresh agent/u);
  assert.match(preview, /Review: Self-review by the proposer[^\n]*reason/iu);
  assert.match(preview.trim().split('\n').at(-1), /revised recommendation.*keep.*reason/iu);
});

test('stress-test evals score completed review and fallback for both automatic triggers', () => {
  const evals = read(`${stressSkillDir}/references/evals.md`);
  for (const match of [/for both automatic triggers/iu, /empty wait[^.]*incomplete/iu,
    /completed independent review/iu, /disclosed\s+self-review/iu, /presentation/iu,
    /repeat prompt change[^\n]*\n[\s\S]{0,1300}fallback/iu]) assert.match(evals, match);
});

test('stress-test credits its source', () => {
  assert.match(read(`${stressSkillDir}/SKILL.md`), /adapt.*the-fool/iu);
  const notice = read(`${stressSkillDir}/references/NOTICE.md`);
  assert.match(notice, /MIT License/u);
  assert.match(notice, /the-fool/u);
});

test('stress-test public files carry no internal names or em dashes', () => {
  assertPublicPluginFiles(stressPluginDir);
});

test('printable-parts: marketplace entry and plugin metadata are consistent', () => {
  const entry = marketplace().plugins.find((p) => p.name === 'printable-parts');
  assert.ok(entry, 'printable-parts missing from marketplace.json');
  assert.equal(entry.source, './plugins/printable-parts');
  const plugin = ppPlugin();
  assert.equal(plugin.name, 'printable-parts');
  assert.equal(plugin.version, '1.1.1');
  // Description consistent across the two manifests (AGENTS.md requirement).
  assert.equal(plugin.description, entry.description);
  assert.match(plugin.description, /text-to-cad/u);
  assert.match(plugin.description, /Start with the printable-parts skill\./u);
});

test('printable-parts: SKILL.md description says what it does and when to use it', () => {
  const text = ppSkill();
  const fm = text.split('---')[1] || '';
  const desc = (fm.match(/description:\s*([\s\S]*?)\nlicense:/u) || [])[1] || '';
  // Anthropic's guidance (owner's tie-breaker): what it does AND when to use.
  assert.match(desc, /\bUse when\b/u);
  assert.match(desc, /text-to-cad/u);
  // Trigger nouns the soft layer competes for.
  for (const noun of ['mount', 'bracket', 'clip', 'perch', 'enclosure']) {
    assert.ok(desc.includes(noun), `description missing trigger noun ${noun}`);
  }
  // Third person: no first/second person openers.
  assert.doesNotMatch(desc, /\b(I can|I will|you can use this)\b/iu);
});

test('printable-parts: SKILL.md composes text-to-cad by name and stays an overview', () => {
  const text = ppSkill();
  assert.match(text, /REQUIRED SUB-SKILL:\*\*\s*`?cad`?/u);
  assert.match(text, /`?print3d`?/u);
  assert.match(text, /never\s+(?:vendors?|edits?)\s+it|never vendors or edits it/iu);
  // Under 500 lines (Anthropic's budget).
  assert.ok(text.split('\n').length < 500, 'SKILL.md body should stay under 500 lines');
});

test('printable-parts: the enforcement reference documents the per-runtime limit', () => {
  const text = read(
    'plugins/printable-parts/skills/printable-parts/references/enforcement.md'
  );
  assert.match(text, /PreToolUse/u);
  assert.match(text, /fail(?:s)?\s+open/iu);
  // The hook is Claude Code only; other runtimes get the soft + repo layers.
  assert.match(text, /Claude Code only|Claude Code\b[^.]*hook/iu);
  assert.match(text, /Codex/u);
});

test('printable-parts: SKILL.md carries the prior-art and reference-hardware steps', () => {
  const text = ppSkill();
  // The two addendum steps appear in the checklist.
  assert.match(text, /0\.\s*Prior art searched/u);
  assert.match(text, /1\.5\s*Reference model/u);
  // And link one level deep to their own references.
  assert.match(text, /references\/prior-art\.md/u);
  assert.match(text, /references\/reference-hardware\.md/u);
  for (const ref of ['prior-art.md', 'reference-hardware.md']) {
    const body = read(
      `plugins/printable-parts/skills/printable-parts/references/${ref}`
    );
    assert.ok(body.length > 0, `${ref} should exist and be non-empty`);
  }
  // The intent schema documents the two records the gate enforces.
  const intentRef = read(
    'plugins/printable-parts/skills/printable-parts/references/intent-list.md'
  );
  assert.match(intentRef, /prior_art/u);
  assert.match(intentRef, /reference_tier/u);
});

test('printable-parts: hook manifest gates the Bash tool before it runs', () => {
  const hooks = JSON.parse(
    read('plugins/printable-parts/hooks/hooks.json')
  );
  const pre = hooks.hooks.PreToolUse;
  assert.ok(Array.isArray(pre) && pre.length >= 1);
  assert.equal(pre[0].matcher, 'Bash');
  assert.match(pre[0].hooks[0].command, /guard-printable-mesh\.js/u);
});

test('printable-parts: README documents the plugin, the install, and the hook limit', () => {
  const text = read('README.md');
  assert.match(text, /### printable-parts/u);
  assert.match(text, /\/plugin install printable-parts@doyled-it-skills/u);
  assert.match(text, /hook is Claude Code only/iu);
});

test('printable-parts: no em dashes in the plugin or its tests', () => {
  const files = [
    ...walkFiles('plugins/printable-parts'),
    ...walkFiles('tests/printable-parts'),
  ];
  for (const file of files) {
    if (/\.(md|json|js|py|sh|cjs)$/u.test(file)) {
      assert.ok(!read(file).includes('—'), `em dash in ${file}`);
    }
  }
});

// --- roadmap plugin ----------------------------------------------------------

const rmSkill = () => read('plugins/roadmap/skills/roadmap/SKILL.md');

test('roadmap: marketplace entry and plugin metadata are consistent', () => {
  const entry = marketplace().plugins.find((p) => p.name === 'roadmap');
  assert.ok(entry, 'roadmap missing from marketplace.json');
  assert.equal(entry.source, './plugins/roadmap');
  const plugin = JSON.parse(read('plugins/roadmap/.claude-plugin/plugin.json'));
  assert.equal(plugin.name, 'roadmap');
  assert.equal(plugin.description, entry.description);
  assert.match(plugin.description, /Start with the roadmap skill\./u);
});

test('roadmap: SKILL.md says when to use it and carries the agreed glossary', () => {
  const text = rmSkill();
  const desc = (text.match(/^description:\s*(.*)$/mu) || [])[1] || '';
  assert.match(desc, /^Use when/u);
  for (const word of ['Roadmap', 'Epic', 'Issue', 'Depends on', 'Gate', 'Merge request', 'Status', 'Iteration']) {
    assert.ok(text.includes(`| ${word} |`), `glossary missing ${word}`);
  }
  for (const status of ['To do', 'In progress', 'In review', 'Blocked', 'Done']) {
    assert.ok(text.includes(status), `missing status ${status}`);
  }
  assert.match(text, /Never say "milestone"/u);
  assert.match(text, /No worker starts before this/u);
  assert.match(text, /`superpowers:brainstorming`/u);
  assert.match(text, /`development-loop`/u);
  assert.ok(text.split('\n').length < 500, 'SKILL.md should stay under 500 lines');
});

test('roadmap: lifecycle covers kickoff, each issue, done, new work and handoff', () => {
  const text = rmSkill();
  for (const heading of ['Program kickoff', 'Each issue', 'Issue done', 'New work', 'Handoff']) {
    assert.match(text, new RegExp(`### \\d\\. ${heading}`, 'u'));
  }
  assert.match(text, /short name and\s+link/u);
});

test('roadmap: references are linked one level deep and exist', () => {
  const text = rmSkill();
  for (const ref of ['glossary.md', 'forges.md', 'commands.md', 'evals.md', 'roadmap.schema.json',
    'example-roadmap.json']) {
    assert.ok(text.includes(`references/${ref}`), `SKILL.md does not link ${ref}`);
    assert.ok(read(`plugins/roadmap/skills/roadmap/references/${ref}`).length > 0);
  }
  const forges = read('plugins/roadmap/skills/roadmap/references/forges.md');
  assert.match(forges, /Forgejo/u);
  assert.match(forges, /no endpoint to add an issue to a project/u);
});

test('roadmap: the skill is generic, with no project specifics', () => {
  for (const file of walkFiles('plugins/roadmap')) {
    if (/__pycache__/u.test(file)) continue;
    assert.doesNotMatch(read(file), /\b(?:ep2p|irmbpmn|mdoyle|CDP|gemma|Gantry|Michael)\b/u, `project specific text in ${file}`);
  }
});

test('roadmap: SKILL.md says where the command lives and the docs match the code', () => {
  const text = rmSkill();
  assert.match(text, /in this skill's\s+own directory/u);
  assert.match(text, /-path '\*roadmap\/scripts\/roadmap\.py'/u);
  const desc = (text.match(/^description:\s*(.*)$/mu) || [])[1] || '';
  assert.doesNotMatch(desc, /\. (?:Keeps|Renders|Publishes)\b/u, 'description should name triggers only');
  for (const file of ['SKILL.md', 'references/glossary.md']) {
    assert.doesNotMatch(read(`plugins/roadmap/skills/roadmap/${file}`), /\| Iteration \|[^\n]*sprint/iu,
      `Iteration defined with "sprint" in ${file}`);
  }
  assert.match(read('plugins/roadmap/skills/roadmap/references/forges.md'), /from `--forge` when given, then `forge\.kind`/u);
  assert.ok(!walkFiles('plugins/roadmap').some((f) => /global-instructions/u.test(f)),
    'the personal global-instructions draft does not belong in the public plugin');
});

test('roadmap: orchestrators sync at every update, and the enforcement layers are documented', () => {
  const text = rmSkill();
  assert.match(text, /[Oo]rchestrators run `sync` at every update/u);
  assert.ok(text.includes('references/enforcement.md'), 'SKILL.md does not link enforcement.md');
  const enforcement = read('plugins/roadmap/skills/roadmap/references/enforcement.md');
  for (const word of ['check-mr', 'drift-issue', 'PostToolUse', 'Stop', 'codex-notify', 'Install nothing']) {
    assert.ok(enforcement.includes(word), `enforcement.md does not cover ${word}`);
  }
  assert.match(read(skillPaths[1]), /## 6\. Issue done[\s\S]{0,400}run `roadmap\.py sync`/u);
  assert.match(block, /run `roadmap`\s+sync at every update/u);
  const plugin = JSON.parse(read('plugins/roadmap/.claude-plugin/plugin.json'));
  assert.match(plugin.description, /closes only its own drift issue/u);
});

test('roadmap: the command and hooks run through the uv-first launcher', () => {
  const uv = "uv run --no-project --no-python-downloads --python '>=3.11' python";
  const run = rmSkill().split('## Run the command')[1].split('## Lifecycle')[0];
  assert.ok(run.includes('scripts/python.sh'), 'Run the command does not name the launcher');
  assert.ok(run.includes(uv), 'Run the command does not name the uv invocation');
  assert.match(run, /`python3` only when it is 3\.11 or newer/u);
  assert.match(run, /never downloads Python/u);
  assert.doesNotMatch(run, /--python 3\.12/u);
  const commands = read('plugins/roadmap/skills/roadmap/references/commands.md');
  assert.ok(commands.includes(uv) && commands.includes('scripts/python.sh'));
  assert.doesNotMatch(commands, /`python3 <skill dir>/u);
  const enforcement = read('plugins/roadmap/skills/roadmap/references/enforcement.md');
  assert.match(enforcement, /notify = \["sh", "[^"]*\/scripts\/python\.sh", "--hook"/u);
  assert.doesNotMatch(read('plugins/roadmap/hooks/hooks.json'), /"python3 /u);
});

test('roadmap: levels.md splits the work into three levels for any user', () => {
  const text = rmSkill();
  assert.ok(text.includes('references/levels.md'), 'SKILL.md does not link levels.md');
  assert.match(text, /### 1\. Program kickoff[\s\S]{0,900}level question/u);
  assert.match(text, /### 2\. Each issue[\s\S]{0,400}level 2/u);
  assert.ok(text.split('\n').length < 150, 'SKILL.md should stay about its current length');
  const levels = read('plugins/roadmap/skills/roadmap/references/levels.md');
  for (const row of ['Owns', 'Brainstorms', 'Decides alone', 'Escalates', 'Does not']) {
    assert.match(levels, new RegExp(`^\\| ${row} \\|`, 'mu'), `levels table has no ${row} row`);
  }
  for (const words of ['Level 1', 'Level 2', 'Level 3', '`orchestration.levels`', '--worktree new-child',
    '--keep-open', 'orchestration ask', 'reply', 'scoped delta', 'env -i HOME=', 'parallel epic cap']) {
    assert.ok(levels.includes(words), `levels.md does not cover ${words}`);
  }
  assert.match(levels, /never opens the user's question surface/u);
  assert.match(levels, /^## Fit ceremony to risk$/mu);
  assert.match(levels, /full check runs once per issue/u);
  assert.match(levels, /^## Add a merge steward when epics share a base$/mu);
  assert.match(levels, /dependency order[\s\S]{0,300}merged result/u);
  assert.match(levels, /asks the program lead \(the user\)/u, 'the kickoff question must name who answers');
  assert.match(levels, /placeholders/u, 'levels.md must say tier words are placeholders');
  assert.match(levels, /force\s+push\s+needs\s+the\s+same\s+recorded\s+authority/u);
  assert.match(levels, /`--worktree current`[\s\S]{0,300}receipt's workspace/u);
  assert.doesNotMatch(read('README.md'), /the three changed plugins/u);
  assert.match(levels, /branch and HEAD/u);
  assert.doesNotMatch(levels, /\b(?:claude-|opus|sonnet|haiku|fable|gpt-|gemini|codex-)/iu,
    'levels.md names a model; describe tiers instead');
  const evals = read('plugins/roadmap/skills/roadmap/references/evals.md');
  for (const title of ['kickoff level question', 'level 2 lead meets a consequential decision',
    'level 3 permission prompt', 'nothing changed', 'child worktree on the wrong base',
    'ceremony fits the risk', 'merge steward']) {
    assert.match(evals, new RegExp(`### Scenario \\d+: [^\\n]*${title}`, 'iu'), `evals.md has no scenario for ${title}`);
  }
});

test('roadmap: no em dashes in the plugin or its tests', () => {
  for (const file of [...walkFiles('plugins/roadmap'), ...walkFiles('tests/roadmap')]) {
    if (/\.(md|json|py|sh)$/u.test(file)) assert.ok(!read(file).includes('—'), `em dash in ${file}`);
  }
});

test('development loop checks the roadmap first and finishes issues on it', () => {
  const text = read(skillPaths[1]);
  assert.match(text, /## 0\. Program check[\s\S]{0,400}`roadmap`[\s\S]{0,300}agreed[\s\S]{0,120}before any worker starts/u);
  assert.match(text, /## 6\. Issue done[\s\S]{0,300}re-render/u);
  assert.match(block, /`roadmap`[\s\S]{0,120}agreed before any worker starts/u);
  assert.ok(read('README.md').includes('### roadmap'));
  assert.ok(read('README.md').includes('/plugin install roadmap@doyled-it-skills'));
});

test('canonical instructions and generated state conventions exist', () => {
  assert.equal(read('CLAUDE.md').trim(), '@AGENTS.md');
  for (const name of ['development-loop', 'using-codegraph', 'cross-repo-completeness']) {
    assert.ok(read('AGENTS.md').includes('`' + name + '`'));
  }
  for (const dir of ['.codegraph/', '.superpowers/', '.worktrees/']) assert.ok(read('.gitignore').includes(dir));
});

test('roadmap tests are discovered, not listed by hand', () => {
  const runner = read('tests/roadmap_test.sh');
  assert.match(runner, /unittest discover[^\n]*-p 'test_\*\.py'/u);
  assert.doesNotMatch(runner, /unittest -q test_/u);
});

// --- nonfiction-superpowers: writing-software-docs ---------------------------

const nfPlugin = () =>
  JSON.parse(read('plugins/nonfiction-superpowers/.claude-plugin/plugin.json'));
const sdSkill = () =>
  read('plugins/nonfiction-superpowers/skills/writing-software-docs/SKILL.md');

test('nonfiction-superpowers: manifests agree and the version is bumped', () => {
  const entry = marketplace().plugins.find((p) => p.name === 'nonfiction-superpowers');
  assert.ok(entry, 'nonfiction-superpowers missing from marketplace.json');
  const plugin = nfPlugin();
  assert.equal(plugin.version, '1.1.0');
  assert.equal(plugin.description, entry.description);
  assert.match(plugin.description, /writing-software-docs/u);
});

test('writing-software-docs: exists, opens with Use when, and does not claim review', () => {
  const text = sdSkill();
  const desc = /^description: (.*)$/mu.exec(text)[1];
  assert.match(desc, /^Use when /u);
  assert.doesNotMatch(desc, /\breviews?\b/iu);
  assert.doesNotMatch(desc, /Excludes|Not for[^.]*changelog/iu);
  assert.match(desc, /changelogs?/iu);
  assert.match(desc, /release notes/iu);
});

test('writing-software-docs: marker placement, README exception, plan confirmation', () => {
  const text = sdSkill();
  assert.match(text, /after\s+any\s+frontmatter/iu);
  assert.match(text, /\{\/\* diataxis: how-to \*\/\}/u);
  assert.match(text, /READMEs?\s+and\s+mixed-type\s+landing\s+pages/iu);
  assert.match(text, /confirm\s+the\s+plan\s+with\s+the\s+user\s+before\s+drafting/iu);
  assert.match(text, /commit messages/iu);
  assert.doesNotMatch(text, /references\/evals\.md/u);
});

test('writing-software-docs: the review handoff carries Diataxis criteria', () => {
  assert.match(sdSkill(), /software-docs mode/iu);
  const reviewer = read('plugins/nonfiction-superpowers/skills/reviewing-nonfiction/SKILL.md');
  assert.match(reviewer, /Software documentation mode/u);
  assert.match(reviewer, /lede|nut graf/u);
  assert.match(reviewer, /one Diataxis type/iu);
});

test('nonfiction-superpowers: hook, README and writing-nonfiction route software docs', () => {
  const hook = read('plugins/nonfiction-superpowers/hooks/session-start');
  assert.match(hook, /software documentation[^.]*changelogs[^.]*writing-software-docs/u);
  const readme = read('README.md');
  assert.match(readme, /software documentation[^.]*start\s+with\s+\*\*writing-software-docs\*\*/iu);
  const wn = read('plugins/nonfiction-superpowers/skills/writing-nonfiction/SKILL.md');
  assert.match(wn, /changelogs/u);
});

test('writing-software-docs: evals are referenced from AGENTS.md, not the skill', () => {
  assert.match(read('AGENTS.md'), /writing-software-docs\/references\/evals\.md/u);
});

// --- presentation-superpowers plugin ----------------------------------------

const presDir = 'plugins/presentation-superpowers';
const flat = (text) => text.replace(/\s+/gu, ' ');
const presSkill = (name) => read(`${presDir}/skills/${name}/SKILL.md`);
const presBuild = () => presSkill('building-presentations');
const presFiles = () => [
  ...walkFiles(presDir),
  ...walkFiles('tests/presentation'),
  'tests/presentation_test.sh',
];

test('presentation-superpowers: marketplace entry and plugin metadata are consistent', () => {
  const entry = marketplace().plugins.find((p) => p.name === 'presentation-superpowers');
  assert.ok(entry, 'presentation-superpowers missing from marketplace.json');
  assert.equal(entry.source, './plugins/presentation-superpowers');
  const plugin = JSON.parse(read(`${presDir}/.claude-plugin/plugin.json`));
  assert.equal(plugin.name, 'presentation-superpowers');
  assert.equal(plugin.version, '0.1.0');
  assert.equal(plugin.description, entry.description);
  assert.match(plugin.description, /Start with the building-presentations skill\.$/u);
});

test('presentation-superpowers: every skill has a name and a use-when description', () => {
  for (const name of ['building-presentations', 'designing-slides', 'reviewing-presentations']) {
    const text = presSkill(name);
    assert.match(text, new RegExp(`^---\\nname: ${name}\\ndescription: Use when`, 'u'), name);
  }
});

test('presentation-superpowers: the entry skill gates the storyboard before any slide is built', () => {
  const raw = presBuild();
  const text = flat(raw);
  assert.match(text, /Gate:[^\n]*storyboard[^\n]*approv/iu);
  assert.match(text, /no slide is built before the (?:user|person) approves the storyboard/iu);
  assert.match(text, /ghost.deck/iu);
  assert.match(raw, /^## Gates, do not skip$/mu);
  assert.match(raw, /^## Red flags, stop$/mu);
  assert.ok((raw.match(/^Gate:/gmu) ?? []).length >= 5, 'fewer than five gates');
});

test('presentation-superpowers: intake captures structure, format, familiarity and template', () => {
  const intake = flat(presBuild()).split('Phase 2')[0];
  assert.match(intake, /prescribed structure/iu);
  assert.match(intake, /projected[^.]*read-ahead[^.]*both/iu);
  assert.match(intake, /familiar/iu);
  assert.match(intake, /template/iu);
});

test('presentation-superpowers: building delegates to the pptx skill by name with a fallback', () => {
  const text = flat(presBuild());
  assert.match(text, /`anthropic-skills:pptx`/u);
  assert.match(text, /python-pptx/u);
  assert.match(text, /lint_deck\.py/u);
  assert.match(text, /render_deck\.sh/u);
  assert.match(text, /inspect every slide image/iu);
});

test('presentation-superpowers: delivery needs an independent review and a new versioned file', () => {
  const text = flat(presBuild());
  assert.match(text, /independent/iu);
  assert.match(text, /did not build/iu);
  assert.match(text, /`reviewing-presentations`/u);
  assert.match(text, /Gate:[^\n]*PASS/u);
  assert.match(text, /new versioned file|new version name/iu);
  assert.match(text, /never overwrit/iu);
});

test('presentation-superpowers: skills compose siblings and other plugins by name', () => {
  const build = presBuild();
  for (const name of ['designing-slides', 'reviewing-presentations', 'writing-human-prose']) {
    assert.ok(build.includes('`' + name + '`'), `building-presentations lacks ${name}`);
  }
  const design = presSkill('designing-slides');
  assert.ok(design.includes('`writing-human-prose`'));
  assert.ok(design.includes('`dataviz`'));
  const review = presSkill('reviewing-presentations');
  assert.ok(review.includes('`designing-slides`'));
  assert.ok(review.includes('`writing-human-prose`'));
});

test('presentation-superpowers: the craft skill covers each required rule', () => {
  const text = flat(presSkill('designing-slides'));
  for (const rule of [/answer first/iu, /assertion.evidence/iu, /coherence/iu, /signaling/iu,
    /plain language/iu, /term of art/iu, /uncertainty/iu, /read-ahead/iu, /projected/iu,
    /appendix/iu, /accessib/iu, /alt text/iu, /contrast/iu, /practitioner/iu]) {
    assert.match(text, rule);
  }
  for (const ref of ['sources.md', 'ai-tells-slides.md', 'storyboard-template.md']) {
    assert.ok(text.includes(ref), `designing-slides does not reference ${ref}`);
    assert.ok(fs.existsSync(path.join(root, presDir, 'skills/designing-slides/references', ref)), ref);
  }
});

test('presentation-superpowers: sources label evidence strength and tells admit thin evidence', () => {
  const sources = flat(read(`${presDir}/skills/designing-slides/references/sources.md`));
  assert.match(sources, /Evidence strength/iu);
  assert.match(sources, /practitioner/iu);
  assert.match(sources, /Garner and Alley/u);
  assert.match(sources, /van der Bles/u);
  const tells = flat(read(`${presDir}/skills/designing-slides/references/ai-tells-slides.md`));
  assert.match(tells, /no controlled study/iu);
  assert.match(tells, /Evidence strength/iu);
});

test('presentation-superpowers: the review skill states its tests and verdicts', () => {
  const text = flat(presSkill('reviewing-presentations'));
  assert.match(text, /cold read/iu);
  assert.match(text, /persona/iu);
  assert.match(text, /ghost.deck/iu);
  assert.match(text, /jargon audit/iu);
  assert.match(text, /named source/iu);
  assert.match(text, /\bPASS\b/u);
  assert.match(text, /\bCHANGES_REQUIRED\b/u);
  assert.match(text, /lint/iu);
  assert.match(text, /render/iu);
});

test('presentation-superpowers: evals cover the leadership rebuild and the skip-storyboard pressure case', () => {
  const evals = flat(read(`${presDir}/skills/building-presentations/references/evals.md`));
  assert.match(evals, /four-slide/iu);
  assert.match(evals, /mandated|prescribed/iu);
  assert.match(evals, /skip the storyboard/iu);
  assert.match(evals, /fresh-agent/iu);
  assert.match(evals, /not yet run/iu);
});

test('presentation-superpowers: the proprietary pptx skill is referenced, never vendored', () => {
  const names = walkFiles(presDir).map((f) => path.basename(f));
  for (const forbidden of ['LICENSE.txt', 'validate.py', 'soffice.py', 'thumbnail.py', 'add_slide.py',
    'slide_text.py', 'apply_theme.js']) {
    assert.ok(!names.includes(forbidden), `vendored file ${forbidden}`);
  }
});

test('presentation-superpowers: no em dashes or emoji in the plugin or its tests', () => {
  for (const file of presFiles()) {
    if (!/\.(md|json|py|sh|txt)$/u.test(file)) continue;
    const text = read(file);
    assert.ok(!text.includes('—'), `em dash in ${file}`);
    assert.ok(!/\p{Extended_Pictographic}/u.test(text), `emoji in ${file}`);
  }
});

test('presentation-superpowers: README, AGENTS.md and check.sh carry the plugin', () => {
  const readme = read('README.md');
  assert.match(readme, /^### presentation-superpowers$/mu);
  assert.match(readme, /\/plugin install presentation-superpowers@doyled-it-skills/u);
  assert.match(read('AGENTS.md'), /presentation-superpowers/u);
  assert.match(read('AGENTS.md'), /\buv\b[^.]*presentation|presentation[^.]*\buv\b/iu);
  const check = read('scripts/check.sh');
  assert.match(check, /tests\/presentation_test\.sh/u);
  assert.match(check, /render_deck\.sh/u);
});

test('presentation-superpowers: gates count every slide, hidden ones included', () => {
  const build = flat(presBuild());
  assert.match(build, /image count equals the full PowerPoint slide count, including dividers and hidden slides/u);
  assert.match(build, /new or empty/u);
  const review = flat(presSkill('reviewing-presentations'));
  assert.match(review, /number of images equals the full PowerPoint slide count/u);
});

test('presentation-superpowers: the build works without the pptx skill from intake onward', () => {
  const build = flat(presBuild());
  assert.match(build, /otherwise open the deck read-only with python-pptx/u);
  assert.match(build, /populated sample deck[^.]*template-only copy/u);
  assert.match(build, /stop at this gate and ask the person/u);
});

test('presentation-superpowers: a fixed slide count and a deadline do not weaken the storyboard', () => {
  const build = flat(presBuild());
  assert.match(build, /every required field[^.]*source map/u);
  assert.match(build, /the count wins/u);
  const craft = flat(presSkill('designing-slides'));
  assert.match(craft, /keep one slide per prescribed topic/u);
  assert.match(craft, /Approach slide, or in the appendix/u);
});

test('presentation-superpowers: the cold read respects projected-only decks', () => {
  const review = flat(presSkill('reviewing-presentations'));
  assert.match(review, /For projected-only decks[^.]*talk track/u);
  assert.match(review, /follow-up questions separately from blocking gaps/u);
});
