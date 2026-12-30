#!/usr/bin/env node
// Checks that a draft is linked to its evidence file. Proves links exist, not that they hold.
// Usage: node evidence.cjs check --dir <work> [--phase outline|short|final] [--list-untagged]
//        node evidence.cjs strip --dir <work> [--out final.md]
// Exit 0 clean, 1 problems found, 2 bad input.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const TYPES = ['published', 'internal', 'run', 'code', 'interview', 'calculation', 'person'];
const STATUSES = ['supported', 'partial', 'contradicted', 'unsupported'];
const TAG = /\[(?:E\d+(?:\s*,\s*E\d+)*|none(?::[^\]]*)?)\]/gu;

class InputError extends Error {}
const fail = (message) => { throw new InputError(message); };

function readFile(dir, name) {
  try {
    return fs.readFileSync(path.join(dir, name), 'utf8');
  } catch {
    return fail(`cannot read ${path.join(dir, name)}`);
  }
}

function readEvidence(dir, optional) {
  if (optional && !fs.existsSync(path.join(dir, 'evidence.json'))) return [];
  let data;
  try {
    data = JSON.parse(readFile(dir, 'evidence.json'));
  } catch (error) {
    if (error instanceof InputError) throw error;
    fail(`evidence.json is not valid JSON: ${error.message.split('\n')[0]}`);
  }
  if (!Array.isArray(data)) fail('evidence.json must be a list of entries');
  return data;
}

function checkEvidence(entries) {
  const problems = [];
  const byId = new Map();
  entries.forEach((entry, index) => {
    const e = entry && typeof entry === 'object' ? entry : {};
    const id = String(e.id ?? `entry ${index + 1}`);
    if (!/^E\d+$/u.test(id)) problems.push(`evidence.json: ${id} needs an id such as E1`);
    if (byId.has(id)) problems.push(`evidence.json: duplicate id ${id}`);
    byId.set(id, e);
    for (const key of ['claim', 'source', 'locator']) {
      if (!String(e[key] ?? '').trim()) problems.push(`evidence.json: ${id} has no ${key}`);
    }
    if (!TYPES.includes(e.type)) problems.push(`evidence.json: ${id} type must be one of ${TYPES.join(', ')}`);
    if (!STATUSES.includes(e.status)) problems.push(`evidence.json: ${id} status must be one of ${STATUSES.join(', ')}`);
    if (e.status === 'partial' && !String(e.limits ?? '').trim()) {
      problems.push(`evidence.json: ${id} is partial and needs limits`);
    }
  });
  return { problems, byId };
}

// Evidence ids named inside square brackets, such as [E1] or [E1, E2].
const idsIn = (text) => [...text.matchAll(/\[(E\d+(?:\s*,\s*E\d+)*)\]/gu)]
  .flatMap((m) => m[1].split(',').map((id) => id.trim()));

function checkIds(where, text, byId) {
  const problems = [];
  for (const id of new Set(idsIn(text))) {
    const entry = byId.get(id);
    if (!entry) problems.push(`${where}: ${id} is not in evidence.json`);
    else if (['unsupported', 'contradicted'].includes(entry.status)) {
      problems.push(`${where}: ${id} is ${entry.status} and cannot back a statement`);
    }
  }
  return problems;
}

function checkOutline(outline, brief, byId, phase) {
  const problems = [];
  const points = [];
  let current = null;
  outline.split('\n').forEach((line, index) => {
    const start = /^\s*[-*]\s+(P\d+)\b/u.exec(line);
    if (start) points.push(current = { id: start[1], line: index + 1, text: line });
    else if (/^\s*$|^#|^\s*[-*]\s/u.test(line)) current = null;
    else if (current) current.text += ` ${line}`;
  });
  if (!points.length) problems.push('outline.md: no points such as "- P1: ..."');
  const seen = new Set();
  for (const p of points) {
    const where = `outline.md:${p.line} ${p.id}`;
    if (seen.has(p.id)) problems.push(`${where}: duplicate point id`);
    seen.add(p.id);
    problems.push(...checkIds(where, p.text, byId));
    if (phase === 'outline') continue;
    if (/\[question\]/iu.test(p.text)) problems.push(`${where}: still an open question`);
    else if (!idsIn(p.text).length) problems.push(`${where}: has no evidence`);
  }
  const required = [...brief.matchAll(/^\s*[-*|]\s*(R\d+)\b/gmu)].map((m) => m[1]);
  for (const id of new Set(required)) {
    if (!new RegExp(`\\b${id}\\b`, 'u').test(outline)) problems.push(`outline.md: requirement ${id} is not covered`);
  }
  return problems;
}

const WORD_NUMBERS = /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|dozen|half|twice|hundreds?|thousands?|millions?|billions?)\b/iu;
const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const REFERENCE = new RegExp('\\b(?:Figures?|Fig\\.|Tables?|Sections?|Sec\\.|Appendix|Appendices|Chapters?|Parts?|Pages?|Steps?|Phases?|Tasks?|'
  + 'Exhibits?|Forms?|Documents?|Doc\\.|Publications?|Notices?|Letters?|Manual|Title|Status|Version|No\\.)'
  + '\\s+#?[\\w]*\\d[\\w.()\\-]*(?:(?:,| and| or| to|, and)\\s+\\d[\\w.()\\-]*)*', 'gu');

// The number in a piece of text that needs evidence, or null. References are not facts.
function factualNumber(raw, heading) {
  let text = raw.replace(TAG, ' ').replace(/\]\([^)]*\)/gu, '] ').replace(/https?:\/\/\S+/gu, ' ').replace(/`[^`]*`/gu, ' ');
  if (heading) {
    text = text.replace(/^#+\s*(?:\d+(?:\.\d+)*\.?\s+)?/u, '')
      .replace(new RegExp(`\\b(?:\\d{1,2}\\s+)?${MONTH}(?:\\s+\\d{1,2})?,?\\s+\\d{4}\\b`, 'giu'), ' ');
  }
  text = text.replace(/^\s*\d+[.)]\s+/u, '')
    .replace(REFERENCE, ' ')
    .replace(/\b\d+(?:\.\d+){2,}\w*/gu, ' ')
    .replace(/\b[A-Za-z][\w]*(?:-[\w]+)*\d[\w-]*(?:-[\w]+)*/gu, ' ');
  const digits = /[$€£]?\d[\d,.]*\d%?|[$€£]?\d%?/u.exec(text);
  return (digits || WORD_NUMBERS.exec(text) || [null])[0];
}

// Splits a draft into sentences, table rows and headings, each with its first line number.
function units(draft) {
  const out = [];
  let block = [];
  let fence = false;
  const flush = () => {
    if (!block.length) return;
    const marks = [];
    let text = '';
    for (const { line, value } of block) {
      marks.push({ at: text.length, line });
      text += `${value.trim()} `;
    }
    // Keep a tag that follows the full stop with the sentence it supports.
    const ends = /(?:(?<!\b(?:No|Fig|Sec|Doc|vs|e\.g|i\.e|U\.S|Mr|Ms|Dr|St))[.!?]["')]*)(?:\s*\[(?:E\d+(?:\s*,\s*E\d+)*|none(?::[^\]]*)?)\])*(?=\s+\S|\s*$)/gu;
    let from = 0;
    const push = (to) => {
      const value = text.slice(from, to);
      if (value.trim()) {
        const at = from + value.search(/\S/u);
        out.push({ line: marks.filter((m) => m.at <= at).pop().line, text: value.trim(), kind: 'sentence' });
      }
      from = to;
    };
    for (const m of text.matchAll(ends)) {
      if (/^\s+[a-z]/u.test(text.slice(m.index + m[0].length))) continue;
      if (/^\s*\d+[.)]$/u.test(text.slice(from, m.index + 1))) continue;
      push(m.index + m[0].length);
    }
    push(text.length);
    block = [];
  };
  draft.split('\n').forEach((value, index) => {
    const line = index + 1;
    if (/^\s*(?:```|~~~)/u.test(value)) { flush(); fence = !fence; return; }
    if (fence) return;
    if (/^\s*$/u.test(value)) { flush(); return; }
    if (/^#/u.test(value)) { flush(); out.push({ line, text: value, kind: 'heading' }); return; }
    if (/^\s*\|/u.test(value)) {
      flush();
      if (!/^[\s|:-]+$/u.test(value)) out.push({ line, text: value.trim(), kind: 'row' });
      return;
    }
    if (/^\s*(?:[-*+]|\d+[.)])\s/u.test(value)) flush();
    block.push({ line, value });
  });
  flush();
  return out;
}

function checkDraft(draft, byId) {
  const problems = [];
  const untagged = [];
  for (const u of units(draft)) {
    const where = `draft.md:${u.line}`;
    problems.push(...checkIds(where, u.text, byId));
    if (/\[none(?::\s*)?\]/u.test(u.text)) problems.push(`${where}: [none] needs a reason, such as [none: describes this report]`);
    if (u.text.match(TAG)) continue;
    const number = factualNumber(u.text, u.kind === 'heading');
    if (number) problems.push(`${where}: "${number}" has no evidence tag: ${u.text.slice(0, 90)}`);
    else if (u.kind !== 'heading') untagged.push(`${where}: ${u.text.slice(0, 110)}`);
  }
  return { problems, untagged };
}

const strip = (draft) => draft
  .replace(new RegExp(`[ \\t]*${TAG.source}`, 'gu'), '')
  .replace(/[ \t]+$/gmu, (end) => (end === '  ' ? end : ''));

function main(argv) {
  const [command, ...rest] = argv;
  if (!['check', 'strip'].includes(command)) fail('usage: evidence.cjs check|strip --dir <work folder>');
  const option = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  const dir = option('--dir');
  if (!dir) fail('--dir <work folder> is required');

  if (command === 'strip') {
    const out = path.resolve(dir, option('--out') ?? 'final.md');
    if (out === path.resolve(dir, 'draft.md')) fail('--out would overwrite draft.md');
    fs.writeFileSync(out, strip(readFile(dir, 'draft.md')));
    console.log(`wrote ${out}`);
    return 0;
  }

  const phase = option('--phase');
  if (phase && !['outline', 'short', 'final'].includes(phase)) fail('--phase accepts: outline, short, final');
  const { problems, byId } = checkEvidence(readEvidence(dir, phase === 'outline'));
  if (phase !== 'short') {
    problems.push(...checkOutline(readFile(dir, 'outline.md'), readFile(dir, 'brief.md'), byId, phase));
  }
  if (phase === 'final') {
    for (const name of ['draft.md', 'findings.md']) {
      if (!fs.existsSync(path.join(dir, name))) problems.push(`${name} is missing`);
    }
  }
  let untagged = [];
  if (phase !== 'outline' && fs.existsSync(path.join(dir, 'draft.md'))) {
    const result = checkDraft(readFile(dir, 'draft.md'), byId);
    problems.push(...result.problems);
    untagged = result.untagged;
  }
  problems.forEach((p) => console.log(p));
  if (untagged.length) {
    console.log(`note: ${untagged.length} sentences or rows carry no tag; a reviewer must confirm none of them states a fact`);
    if (rest.includes('--list-untagged')) untagged.forEach((u) => console.log(`  ${u}`));
  }
  console.log(problems.length ? `${problems.length} problem(s)` : 'PASS: every number found and every outline point checked is linked to evidence');
  return problems.length ? 1 : 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof InputError)) throw error;
  console.error(`error: ${error.message}`);
  process.exitCode = 2;
}
