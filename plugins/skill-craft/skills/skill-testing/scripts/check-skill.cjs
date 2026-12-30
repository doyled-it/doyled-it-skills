#!/usr/bin/env node
// Deterministic checks for Agent Skills: frontmatter, limits, links and paths.
// Node built-ins only, so it runs anywhere Node 18+ is installed.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const USAGE = 'usage: node check-skill.cjs <skill-or-plugin-dir> [--json] [--house]\n'
  + '  <skill-or-plugin-dir>  a folder with SKILL.md, or a plugin with skills/*/SKILL.md\n'
  + '  --json                 print a JSON report instead of text\n'
  + '  --house                also enforce house style: no em dashes or emoji, descriptions open with "Use when"';

// Limits from the Agent Skills specification and Anthropic's authoring guidance.
const NAME_MAX = 64;
const DESCRIPTION_MAX = 1024;
const BODY_LINES_MAX = 500;
const TOC_THRESHOLD_LINES = 100;

function usage(message) {
  if (message) process.stderr.write(`error: ${message}\n`);
  process.stderr.write(`${USAGE.replace('check-skill.cjs', path.resolve(__filename))}\n`);
  process.exit(2);
}

function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u.exec(text);
  if (!match) return null;
  const fields = {};
  const lines = match[1].split(/\r?\n/u);
  for (let i = 0; i < lines.length; i += 1) {
    const field = /^([A-Za-z][\w-]*):\s?(.*)$/u.exec(lines[i]);
    if (!field) continue;
    let [, key, value] = field;
    if (/^[>|][+-]?$/u.test(value.trim())) {
      const block = [];
      while (i + 1 < lines.length && /^\s+\S/u.test(lines[i + 1])) block.push(lines[(i += 1)].trim());
      value = block.join(' ');
      fields[key] = { value, quoted: true };
      continue;
    }
    const quoted = /^(["'])([\s\S]*)\1$/u.exec(value.trim());
    fields[key] = quoted ? { value: quoted[2], quoted: true } : { value: value.trim(), quoted: false };
  }
  return { fields, body: text.slice(match[0].length) };
}

function linksIn(text) {
  const links = [];
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/gu)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/iu.test(target)) continue;
    links.push(target.split('#')[0]);
  }
  return [...new Set(links)];
}

function checkSkill(dir, options, report) {
  const file = path.join(dir, 'SKILL.md');
  const rel = (p) => path.relative(process.cwd(), p) || p;
  const error = (message, where = file) => report.errors.push({ file: rel(where), message });
  const warning = (message, where = file) => report.warnings.push({ file: rel(where), message });
  const text = fs.readFileSync(file, 'utf8');
  report.skills.push(rel(dir));

  const parsed = parseFrontmatter(text);
  if (!parsed) {
    error('missing YAML frontmatter between --- lines at the top of SKILL.md');
    return;
  }
  const { fields, body } = parsed;
  const dirName = path.basename(dir);
  const name = fields.name?.value ?? '';
  if (!name) error('frontmatter needs a name');
  else {
    if (name !== dirName) error(`name "${name}" must match the directory name "${dirName}"`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(name)) {
      error(`name "${name}" must be lowercase letters, digits and single hyphens`);
    }
    if (name.length > NAME_MAX) error(`name is ${name.length} characters; the limit is ${NAME_MAX}`);
    if (/anthropic|claude/u.test(name)) warning(`name "${name}" uses a word some platforms reserve (anthropic, claude)`);
  }

  const description = fields.description?.value ?? '';
  if (!description) error('frontmatter needs a description that says when to use the skill');
  else {
    if (description.length > DESCRIPTION_MAX) {
      error(`description is ${description.length} characters; the limit is ${DESCRIPTION_MAX}`);
    }
    if (/[<>]/u.test(description)) error('description must not contain angle brackets (< or >)');
    if (!fields.description.quoted && /:\s/u.test(description)) {
      error('description contains ": " without quotes, which is invalid YAML; quote it or use a > block');
    }
    if (options.house && !/^Use when/u.test(description)) error('description must open with "Use when" (house rule)');
  }

  const bodyLines = body.split('\n').length;
  if (bodyLines > BODY_LINES_MAX) {
    error(`SKILL.md body is ${bodyLines} lines; keep it under ${BODY_LINES_MAX} and move detail to references`);
  }

  const files = [file];
  for (const link of linksIn(body)) {
    const target = path.join(dir, link);
    const parts = link.split('/');
    if (parts.length > 2) error(`link ${link} should be one level deep from SKILL.md (for example references/name.md)`);
    if (!fs.existsSync(target)) {
      error(`link ${link} does not exist`);
      continue;
    }
    if (fs.statSync(target).isFile()) {
      files.push(target);
      const lines = fs.readFileSync(target, 'utf8').split('\n');
      const head = lines.slice(0, 30).join('\n');
      if (/\.md$/u.test(target) && lines.length > TOC_THRESHOLD_LINES && !/^#{1,3} (?:Contents|Table of contents)/imu.test(head)) {
        warning(`${link} is ${lines.length} lines; add a table of contents near the top`, target);
      }
    }
  }

  if (/[A-Za-z]:\\|\\[\w.-]+\\/u.test(body)) error('use forward slashes in paths; a backslash path breaks on macOS and Linux');

  if (options.house) {
    for (const target of files) {
      const content = fs.readFileSync(target, 'utf8');
      if (content.includes(String.fromCharCode(0x2014))) error('contains an em dash; rewrite with a comma, colon or two sentences', target);
      if (/\p{Extended_Pictographic}/u.test(content)) error('contains emoji; use words or an icon system', target);
    }
  }
}

function findSkills(root) {
  if (fs.existsSync(path.join(root, 'SKILL.md'))) return [root];
  const skillsDir = path.join(root, 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  return fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => path.join(skillsDir, entry.name));
}

function main() {
  const args = process.argv.slice(2);
  const options = { json: args.includes('--json'), house: args.includes('--house') };
  const targets = args.filter((arg) => !arg.startsWith('--'));
  const unknown = args.filter((arg) => arg.startsWith('--') && !['--json', '--house'].includes(arg));
  if (unknown.length) usage(`unknown option ${unknown[0]}`);
  if (targets.length !== 1) usage(targets.length ? 'pass exactly one folder' : 'pass a skill or plugin folder');
  const root = path.resolve(targets[0]);
  if (!fs.existsSync(root)) usage(`${targets[0]} does not exist`);
  const skills = findSkills(root);
  if (!skills.length) usage(`no SKILL.md found in ${targets[0]} or its skills/ folder`);

  const report = { skills: [], errors: [], warnings: [] };
  for (const dir of skills) checkSkill(dir, options, report);

  if (options.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else {
    for (const item of report.errors) process.stdout.write(`error: ${item.file}: ${item.message}\n`);
    for (const item of report.warnings) process.stdout.write(`warning: ${item.file}: ${item.message}\n`);
    process.stdout.write(`${report.skills.length} skill(s) checked: ${report.errors.length} error(s), `
      + `${report.warnings.length} warning(s)\n`);
  }
  process.exit(report.errors.length ? 1 : 0);
}

main();
