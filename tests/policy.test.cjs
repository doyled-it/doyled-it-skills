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

for (const file of [skillPaths[0]]) {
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

for (const [file, load] of [[skillPaths[0], () => read(skillPaths[0])]]) {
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

for (const [file, text] of [
  ...[...skillPaths.slice(1), 'README.md', 'AGENTS.md'].map((file) => [file, read(file)]),
  ['install.sh managed block', block],
]) {
  test(`${file} delegates index policy to using-codegraph`, () => {
    assert.match(text, /using-codegraph/u);
    assert.match(text, /index policy/u);
    assert.doesNotMatch(text, /codegraph init \./u);
  });
}

test('CodeGraph asks before installing a pinned CLI release', () => {
  const text = read(skillPaths[0]);
  assert.match(text, /ask for approval before installing\s+the pinned release with `npm install -g @colbymchenry\/codegraph@\d+\.\d+\.\d+`/u);
});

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
  assert.match(block, /index policy in `using-codegraph`/u);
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

test('design inputs and final plan tasks survive the development handoffs', () => {
  const text = read(skillPaths[1]);
  const design = text.split('## 2. Brainstorm and design')[1].split('## 3. Plan')[0];
  assert.match(text, /^description: "?Use first, before superpowers:brainstorming, when /mu);
  assert.match(design, /superpowers:brainstorming[\s\S]*llm-feature-loop[\s\S]*cross-repo-completeness[\s\S]*stress-test[\s\S]*design approval request/u);
  const plan = text.split('## 3. Plan')[1].split('## 4.')[0];
  assert.match(plan, /final tasks to the plan[\s\S]*llm-feature-loop[\s\S]*cross-repo-completeness[\s\S]*superpowers:finishing-a-development-branch/u);
  const roadmap = rmSkill().split('### 1. Program kickoff')[1].split('### 2.')[0];
  assert.match(roadmap, /Write `roadmap.json`[\s\S]*`stress-test`[\s\S]*asking for agreement[\s\S]*Skip `superpowers:writing-plans`/u);
});

test('development loop owns stress-test routing before approval and repeat fixes', () => {
  const text = read(skillPaths[1]);
  assert.match(text, /immediately before sending\s+brainstorming's design approval request[\s\S]{0,250}same response/iu);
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
  const llm = read('plugins/development-loop/skills/llm-feature-loop/SKILL.md');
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
    ['codegraph', '1.2.4'], ['development-loop', '1.8.2'], ['cross-repo-completeness', '1.2.2'],
    ['roadmap', '1.6.3'],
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

const llmSkillDir = 'plugins/development-loop/skills/llm-feature-loop';
const stressPluginDir = 'plugins/stress-test';
const stressSkillDir = `${stressPluginDir}/skills/stress-test`;

test('llm-feature-loop is a skill of the development-loop plugin, not a plugin', () => {
  assert.ok(fs.existsSync(path.join(root, llmSkillDir, 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(root, 'plugins/llm-feature-loop')));
  assert.ok(!marketplace().plugins.some(({ name }) => name === 'llm-feature-loop'));
  const entry = marketplace().plugins.find(({ name }) => name === 'development-loop');
  const plugin = JSON.parse(read('plugins/development-loop/.claude-plugin/plugin.json'));
  assert.equal(plugin.version, '1.8.2');
  assert.equal(entry.description, plugin.description);
  assert.ok(!(plugin.dependencies ?? []).includes('llm-feature-loop'));
  assert.match(read('plugins/development-loop/skills/development-loop/SKILL.md'),
    /native name `development-loop:llm-feature-loop`/u);
});

test('llm-feature-loop skill teaches the loop', () => {
  const [, frontmatter = '', body = ''] = read(
    `${llmSkillDir}/SKILL.md`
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
  assertPublicPluginFiles(llmSkillDir);
});

test('stress-test plugin is registered', () => {
  const plugin = JSON.parse(read(`${stressPluginDir}/.claude-plugin/plugin.json`));
  const entry = marketplace().plugins.find(({ name }) => name === 'stress-test');
  assert.equal(plugin.name, 'stress-test');
  assert.equal(plugin.version, '1.0.1');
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
  assert.equal(plugin.version, '1.3.6');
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

test('printable-parts: CAD craft references exist, are linked and hold the pinned numbers', () => {
  const base = 'plugins/printable-parts/skills/printable-parts/';
  const text = ppSkill();
  const expect = {
    'printer-x2d.md': [/256 x 256 x 260/u, /TODO/u, /tuned presets win/iu],
    'fdm-rules.md': [/3\.4 mm/u, /2\.2 mm/u, /override/iu],
    'reference-parts.md': [/42 x 42 mm/u, /58 x 49 mm/u, /caliper/iu],
    'cad-fallback.md': [/build123d-mcp/u, /uv tool run --python 3\.12 build123d-mcp@latest/u]
  };
  for (const [file, patterns] of Object.entries(expect)) {
    const body = read(`${base}references/${file}`);
    assert.match(text, new RegExp(`references/${file.replace('.', '\\.')}`, 'u'), `SKILL.md must link ${file}`);
    for (const re of patterns) assert.match(body, re, `${file} must match ${re}`);
  }
  // cad stays the required path; build123d-mcp is only the stated fallback.
  assert.match(text, /REQUIRED SUB-SKILL:\*\*\s*`?cad`?/u);
  assert.match(text, /build123d-mcp/u);
  // No Gantry coupling in this plugin's skill content.
  for (const f of walkFiles(base)) {
    assert.doesNotMatch(read(f), /gantry|minismith/iu, `${f} must not mention Gantry or minismith`);
  }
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
    if (path.basename(file) === 'LICENSE') continue;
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
  assert.equal(plugin.version, '2.0.2');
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

const nfSkill = (name) => read(`plugins/nonfiction-superpowers/skills/${name}/SKILL.md`);
const nfTypes = ['writing-technical-reports', 'writing-essays', 'writing-web-articles'];

test('writing-software-docs: the review handoff carries Diataxis criteria', () => {
  assert.match(sdSkill(), /docs-review brief/iu);
  const brief = read('plugins/nonfiction-superpowers/skills/reviewing-nonfiction/references/docs-review.md');
  assert.match(brief, /lede|nut graf/u);
  assert.match(brief, /one Diataxis type/iu);
});

test('nonfiction-superpowers: the entry skill routes to every type skill', () => {
  for (const name of [...nfTypes, 'writing-software-docs']) assert.ok(nfSkill('writing-nonfiction').includes(name), name);
});

test('nonfiction-superpowers: type skills fill the same slots and point back to the entry', () => {
  for (const name of nfTypes) {
    const text = nfSkill(name);
    for (const slot of ['Brief questions', 'Outline shape', 'Evidence bar', 'Review checks', 'Finish checks']) {
      assert.match(text, new RegExp(`^## ${slot}`, 'mu'), `${name}: ${slot}`);
    }
    assert.match(/^description: (.*)$/mu.exec(text)[1], /Load together with writing-nonfiction/u, name);
  }
});

test('nonfiction-superpowers: nothing names a removed skill', () => {
  const dir = 'plugins/nonfiction-superpowers';
  const files = fs.readdirSync(path.join(root, dir), { recursive: true }).map(String)
    .filter((f) => /\.(?:md|json|cjs)$|session-start$/u.test(f)).map((f) => path.join(dir, f));
  for (const file of [...files, 'README.md']) {
    assert.doesNotMatch(read(file), /writing-a-researched-piece|structuring-web-nonfiction/u, file);
  }
});

test('nonfiction-superpowers: reviewers stay independent and may find nothing', () => {
  const text = nfSkill('reviewing-nonfiction');
  assert.match(text, /never gets the writer's reasoning/u);
  assert.match(text, /"No findings" is a good answer/u);
  assert.match(text, /Stop after two rounds/u);
  assert.match(text, /not independent/u);
});

test('nonfiction-superpowers: routing works without a startup hook', () => {
  const codex = JSON.parse(read('plugins/nonfiction-superpowers/.codex-plugin/plugin.json'));
  assert.equal(codex.hooks, undefined);
  assert.doesNotMatch(read('plugins/nonfiction-superpowers/ks.toml'), /^\[hooks\./mu);
  const readme = read('README.md');
  assert.match(readme, /software documentation[^.]*start\s+with\s+\*\*writing-software-docs\*\*/iu);
  const wn = read('plugins/nonfiction-superpowers/skills/writing-nonfiction/SKILL.md');
  assert.match(wn, /changelogs/u);
});

test('writing-software-docs: evals are referenced from AGENTS.md, not the skill', () => {
  assert.match(read('AGENTS.md'), /writing-software-docs\/references\/evals\.md/u);
});

// --- interface-craft plugin -------------------------------------------------

const icPluginDir = 'plugins/interface-craft';
const icSurfaces = ['web-app-ui', 'landing-page-ui', 'streamlit-ui', 'cli-ux'];
const icSkills = ['interface-craft', ...icSurfaces];
const icSkill = (name) => read(`${icPluginDir}/skills/${name}/SKILL.md`);
const icParts = (name) => {
  const [, frontmatter = '', body = ''] = icSkill(name).split(/^---\r?$/mu, 3);
  return { frontmatter, body, description: frontmatter.match(/^description: (.+)$/mu)?.[1] ?? '' };
};

test('interface-craft plugin is registered', () => {
  const plugin = JSON.parse(read(`${icPluginDir}/.claude-plugin/plugin.json`));
  const entry = marketplace().plugins.find(({ name }) => name === 'interface-craft');
  assert.equal(plugin.name, 'interface-craft');
  assert.equal(plugin.version, '1.0.1');
  assert.equal(plugin.license, 'AGPL-3.0-only');
  assert.ok(entry, 'interface-craft missing from marketplace.json');
  assert.equal(entry.source, `./${icPluginDir}`);
  assert.equal(entry.description, plugin.description);
  assert.equal(entry.category, 'design');
});

test('interface-craft skills say when to use them, by surface', () => {
  const triggers = {
    'interface-craft': /interface|UI/u,
    'web-app-ui': /dashboard[\s\S]*form|form[\s\S]*dashboard/iu,
    'landing-page-ui': /landing page[\s\S]*marketing|marketing[\s\S]*landing page/iu,
    'streamlit-ui': /Streamlit/u,
    'cli-ux': /command-line[\s\S]*(?:prompt|wizard)|(?:prompt|wizard)[\s\S]*command-line/iu,
  };
  for (const name of icSkills) {
    const { frontmatter, description } = icParts(name);
    assert.match(frontmatter, new RegExp(`^name: ${name}$`, 'mu'), name);
    assert.match(description, /^Use when/u, `${name} description must open with "Use when"`);
    assert.match(description, triggers[name], `${name} description names its surface`);
    assert.ok(description.length <= 1024, `${name} description too long`);
  }
});

test('interface-craft routes to every surface skill and each surface loads it first', () => {
  const entry = icParts('interface-craft').body;
  for (const name of icSurfaces) assert.match(entry, new RegExp(`\\b${name}\\b`, 'u'), `entry must route to ${name}`);
  for (const name of icSurfaces) {
    const { body } = icParts(name);
    assert.match(body, /interface-craft:interface-craft/u, `${name} must name the entry skill`);
    assert.match(body, /load[\s\S]{0,80}first|first[\s\S]{0,80}load/iu, `${name} must load the entry first`);
  }
});

test('interface-craft keeps the process, quality floor and researched rules', () => {
  const entry = icParts('interface-craft').body.toLowerCase();
  for (const phrase of ['plan', 'review', 'critique', 'screenshot', 'quality floor', 'reduced motion',
    'keyboard', 'empty', 'error', 'loading', 'undo']) {
    assert.ok(entry.includes(phrase), `entry missing ${phrase}`);
  }
  const refs = `${icPluginDir}/skills/interface-craft/references`;
  for (const [file, phrases] of Object.entries({
    'ux-principles.md': ['0.1', '10 s', 'progressive disclosure', 'recognition'],
    'speed-and-motion.md': ['inp', 'lcp', 'cls', 'transform', 'opacity', 'prefers-reduced-motion', 'skeleton'],
    'accessibility.md': ['wcag 2.2', '24', 'focus-visible', 'aria-describedby', 'role="status"'],
    'visual-system.md': ['oklch', 'type scale', 'radius', 'dark mode', 'tabular-nums'],
    'modern-css.md': ['baseline', '@supports', 'container', ':has(', 'popover', 'dialog'],
    'generic-tells.md': ['default', 'card'],
    'writing.md': ['active voice', 'error'],
  })) {
    const text = read(`${refs}/${file}`).toLowerCase();
    for (const phrase of phrases) assert.ok(text.includes(phrase), `${file} missing ${phrase}`);
  }
});

test('interface-craft references are linked one level deep and exist', () => {
  for (const name of icSkills) {
    const skill = icSkill(name);
    const links = [...skill.matchAll(/\]\((references\/[^)#]+)/gu)].map((match) => match[1]);
    assert.ok(links.length > 0 || name !== 'interface-craft', `${name} links no references`);
    for (const link of links) {
      assert.ok(fs.existsSync(path.join(root, icPluginDir, 'skills', name, link)), `${name}: missing ${link}`);
      assert.doesNotMatch(link, /references\/[^/]+\//u, `${name}: ${link} nests too deep`);
    }
    assert.ok(skill.trimEnd().split('\n').length < 180, `${name} should stay under 180 lines`);
  }
});

test('interface-craft surface skills carry their own rules and gotchas', () => {
  const expectations = {
    'web-app-ui': ['table', 'form', 'modal', 'toast', 'url', 'kpi', 'empty'],
    'landing-page-ui': ['hero', 'fetchpriority', 'lazy', 'cta', 'proof', 'reduced motion'],
    'streamlit-ui': ['st.cache_data', 'st.cache_resource', 'st.fragment', 'st.form', 'session_state',
      'config.toml', ':material/', 'width="stretch"'],
    'cli-ux': ['--help', 'stderr', 'no_color', '--json', 'exit code', '--no-input', 'ctrl+c'],
  };
  for (const [name, phrases] of Object.entries(expectations)) {
    const text = icSkill(name).toLowerCase();
    for (const phrase of phrases) assert.ok(text.includes(phrase.toLowerCase()), `${name} missing ${phrase}`);
  }
});

test('interface-craft evals exist for every skill and are referenced from AGENTS.md', () => {
  for (const name of icSkills) {
    const evals = read(`${icPluginDir}/skills/${name}/references/evals.md`);
    assert.match(evals, /pass/iu, `${name} evals need pass criteria`);
    assert.match(evals, /fail/iu, `${name} evals need fail criteria`);
    assert.doesNotMatch(icSkill(name), /references\/evals\.md/u, `${name} must not link its evals`);
  }
  assert.match(read('AGENTS.md'), /interface-craft[\s\S]{0,200}evals/iu);
});

test('interface-craft credits its source', () => {
  assert.match(icSkill('interface-craft'), /adapt[\s\S]{0,80}frontend-design/iu);
  const notice = read(`${icPluginDir}/skills/interface-craft/references/NOTICE.md`);
  assert.match(notice, /Apache License/u);
  assert.match(notice, /frontend-design/u);
  assert.match(notice, /changed|changes/iu);
});

test('interface-craft public files carry no internal names or em dashes', () => {
  assertPublicPluginFiles(icPluginDir);
});

test('README documents interface-craft', () => {
  const readme = read('README.md');
  assert.match(readme, /interface-craft/u);
  for (const name of icSurfaces) assert.match(readme, new RegExp(name, 'u'));
});

test('interface-craft surface skills carry a standalone core and volatile facts carry review dates', () => {
  for (const name of icSurfaces) {
    assert.match(icSkill(name), /^## Load the foundations first$/mu, `${name} needs its standalone core`);
  }
  for (const file of [`${icPluginDir}/skills/streamlit-ui/SKILL.md`,
    `${icPluginDir}/skills/interface-craft/references/modern-css.md`,
    `${icPluginDir}/skills/interface-craft/references/speed-and-motion.md`]) {
    assert.match(read(file), /Last reviewed: \d{4}-\d{2}-\d{2}/u, `${file} needs a review date`);
  }
});

test('interface-craft skills build in an independent review of the finished work', () => {
  for (const name of icSkills) {
    assert.match(icSkill(name), /fresh review\s+subagent/iu, `${name} must ask for a fresh review subagent`);
    assert.match(icSkill(name), /self-review/iu, `${name} must disclose a self-review fallback`);
  }
});

// --- skill-craft plugin -----------------------------------------------------

const scPluginDir = 'plugins/skill-craft';
const scSkills = ['skill-craft', 'skill-testing', 'skill-review', 'plugin-packaging'];
const scTypes = ['discipline', 'pipeline', 'tool-operation', 'file-format', 'reference', 'writing',
  'research-review', 'design', 'integration'];
const scSkill = (name) => read(`${scPluginDir}/skills/${name}/SKILL.md`);
const scParts = (name) => {
  const [, frontmatter = '', body = ''] = scSkill(name).split(/^---\r?$/mu, 3);
  return { frontmatter, body, description: frontmatter.match(/^description: (.+)$/mu)?.[1] ?? '' };
};

test('skill-craft plugin is registered', () => {
  const plugin = JSON.parse(read(`${scPluginDir}/.claude-plugin/plugin.json`));
  const entry = marketplace().plugins.find(({ name }) => name === 'skill-craft');
  assert.equal(plugin.name, 'skill-craft');
  assert.equal(plugin.version, '1.0.3');
  assert.equal(plugin.license, 'AGPL-3.0-only');
  assert.ok(entry, 'skill-craft missing from marketplace.json');
  assert.equal(entry.source, `./${scPluginDir}`);
  assert.equal(entry.description, plugin.description);
  assert.equal(entry.category, 'development');
});

test('skill-craft skills say when to use them', () => {
  const triggers = {
    'skill-craft': /skill[\s\S]*plugin|plugin[\s\S]*skill/iu,
    'skill-testing': /test|eval/iu,
    'skill-review': /review/iu,
    'plugin-packaging': /plugin[\s\S]*(?:hook|MCP|marketplace)/iu,
  };
  for (const name of scSkills) {
    const { frontmatter, description } = scParts(name);
    assert.match(frontmatter, new RegExp(`^name: ${name}$`, 'mu'), name);
    assert.match(description, /^Use when/u, `${name} description must open with "Use when"`);
    assert.match(description, triggers[name], `${name} description names its activity`);
    assert.ok(description.length <= 1024, `${name} description too long`);
    assert.doesNotMatch(description, /[<>]/u, `${name} description must not contain angle brackets`);
  }
});

test('skill-craft entry decides the vehicle, classifies the type and routes the rest', () => {
  const { body } = scParts('skill-craft');
  for (const vehicle of ['hook', 'AGENTS.md', 'script', 'MCP', 'subagent']) {
    assert.match(body, new RegExp(vehicle, 'u'), `entry must weigh ${vehicle}`);
  }
  for (const type of scTypes) {
    assert.match(body, new RegExp(`references/type-${type}\\.md`, 'u'), `entry must link type ${type}`);
  }
  for (const name of ['skill-testing', 'skill-review', 'plugin-packaging', 'skill-reviewer']) {
    assert.match(body, new RegExp(name, 'u'), `entry must route to ${name}`);
  }
  assert.match(body, /baseline/iu);
  assert.match(body, /review subagent|reviewer subagent|fresh (?:agent|reviewer)/iu);
});

test('skill-craft type references each give structure, failure modes, testing and freedom', () => {
  for (const type of scTypes) {
    const text = read(`${scPluginDir}/skills/skill-craft/references/type-${type}.md`);
    for (const heading of ['Structure', 'Failure modes', 'Testing', 'Freedom']) {
      assert.match(text, new RegExp(`^## ${heading}`, 'mu'), `type-${type} missing ${heading}`);
    }
  }
});

test('skill-testing covers every layer and honest evidence', () => {
  const text = (scSkill('skill-testing') + read(`${scPluginDir}/skills/skill-testing/references/selection.md`)
    + read(`${scPluginDir}/skills/skill-testing/references/behavior.md`)).toLowerCase();
  for (const phrase of ['deterministic', 'selection', 'near-miss', 'baseline', 'pressure', 'regression',
    'claude plugin eval', 'tool_used', 'evidence', 'description-only', 'check-skill.cjs']) {
    assert.ok(text.includes(phrase), `skill-testing missing ${phrase}`);
  }
});

test('skill-review runs an independent round with a rubric', () => {
  const text = (scSkill('skill-review') + read(`${scPluginDir}/skills/skill-review/references/rubric.md`)).toLowerCase();
  for (const phrase of ['fresh', 'cold read', 'rubric', 'severity', 'evidence', 'round', 'skill-reviewer']) {
    assert.ok(text.includes(phrase), `skill-review missing ${phrase}`);
  }
  const agent = read(`${scPluginDir}/agents/skill-reviewer.md`);
  assert.match(agent, /^name: skill-reviewer$/mu);
  assert.match(agent, /^description: /mu);
  assert.match(agent, /^tools: /mu);
});

test('plugin-packaging covers components, versions, software and MCP', () => {
  const refs = `${scPluginDir}/skills/plugin-packaging/references`;
  const text = [scSkill('plugin-packaging'), read(`${refs}/components.md`), read(`${refs}/software.md`),
    read(`${refs}/mcp.md`)].join('\n').toLowerCase();
  for (const phrase of ['fail open', 'version', 'cache', 'claude_plugin_root', 'claude_skill_dir',
    'fully qualified', 'codex', 'secret', 'stateless']) {
    assert.ok(text.includes(phrase), `plugin-packaging missing ${phrase}`);
  }
});

test('skill-craft references are linked one level deep and skills stay short', () => {
  for (const name of scSkills) {
    const skill = scSkill(name);
    for (const [, link] of skill.matchAll(/\]\((references\/[^)#]+)/gu)) {
      assert.ok(fs.existsSync(path.join(root, scPluginDir, 'skills', name, link)), `${name}: missing ${link}`);
    }
    assert.ok(skill.trimEnd().split('\n').length < 200, `${name} should stay under 200 lines`);
  }
});

test('skill-craft evals exist and are referenced from AGENTS.md', () => {
  for (const name of scSkills) {
    const evals = read(`${scPluginDir}/skills/${name}/references/evals.md`);
    assert.match(evals, /pass/iu);
    assert.match(evals, /fail/iu);
    assert.doesNotMatch(scSkill(name), /references\/evals\.md/u, `${name} must not link its evals`);
  }
  const agents = read('AGENTS.md');
  assert.match(agents, /skill-craft[\s\S]{0,200}evals/iu);
  assert.match(agents, /review subagent/iu);
});

test('skill-craft credits the work it builds on', () => {
  const notice = read(`${scPluginDir}/skills/skill-craft/references/NOTICE.md`);
  for (const source of ['writing-skills', 'skill-creator', 'plugin-dev', 'agentskills.io']) {
    assert.match(notice, new RegExp(source, 'u'));
  }
});

test('skill-craft public files carry no internal names or em dashes', () => {
  assertPublicPluginFiles(scPluginDir);
});

test('README documents skill-craft', () => {
  const readme = read('README.md');
  for (const name of scSkills) assert.match(readme, new RegExp(name, 'u'));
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
  assert.equal(plugin.version, '0.2.3');
  assert.equal(plugin.description, entry.description);
  assert.match(plugin.description, /Start with the building-presentations skill\.$/u);
});

test('presentation-superpowers: every skill has a name and a use-when description', () => {
  for (const name of ['building-presentations', 'designing-slides', 'reviewing-presentations']) {
    const text = presSkill(name);
    assert.match(text, new RegExp(`^---\\nname: ${name}\\ndescription: "?Use when`, 'u'), name);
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
