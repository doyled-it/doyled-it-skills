#!/usr/bin/env node
/*
 * printable-parts PreToolUse hook (Claude Code, Bash tool).
 *
 * Two gates on text-to-cad commands, so the intent list and the functional
 * checks cannot be skipped by habit:
 *
 *   1. Export gate. A command that exports a printable mesh
 *      (`cad <type> export ... part.stl|.3mf`) is blocked when no intent file
 *      names that part. You write the measurable intent list first.
 *
 *   2. Slice / send gate. A command that slices a mesh or opens it in a
 *      slicer or printer app is blocked unless a passing check record sits
 *      beside the mesh whose SHA-256 matches the mesh on disk now. You run the
 *      checks, on this exact mesh, before anything heads for the plate.
 *
 * Fail open. Any error, anything it cannot parse, and it allows the command:
 * a hook must never wedge an unrelated session. It only ever emits a "deny",
 * never an "allow", so commands it does not recognise flow through untouched.
 *
 * Claude Code only. Other runtimes (Codex, opencode) get the soft layer: the
 * skill ordering, not this hook. See references/enforcement.md.
 */

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const MESH_EXT = [".stl", ".3mf", ".obj", ".amf", ".step", ".stp"];
const PRINTABLE_EXT = [".stl", ".3mf"];
const SKIP_DIRS = new Set([
  ".git", "node_modules", ".codegraph", ".superpowers", ".cache", "dist",
]);
const MAX_SCAN_FILES = 400;

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    })
  );
  process.exit(0);
}

function allow() {
  process.exit(0);
}

function readStdin() {
  try {
    return fs.readFileSync(0, "utf8");
  } catch (_e) {
    return "";
  }
}

function tokenize(command) {
  // Loose: strip quotes, split on whitespace and common separators. Good
  // enough to find file arguments and flags; we never execute anything.
  return command
    .replace(/[`"']/g, " ")
    .split(/[\s=]+/)
    .filter(Boolean);
}

function hasExt(tok, exts) {
  const low = tok.toLowerCase();
  return exts.some((e) => low.endsWith(e));
}

function baseNoExt(p) {
  const b = path.basename(p);
  const dot = b.lastIndexOf(".");
  return dot > 0 ? b.slice(0, dot) : b;
}

function isCadExport(command, tokens) {
  // `cad <type> export ...`: cad, then a subject type, then export.
  const m = command.match(/\bcad(?:\.exe)?\s+(model|step|stl|threemf|glb|xbf)\s+export\b/);
  if (!m) return false;
  return tokens.includes("export");
}

function shellWord(token) {
  return token.replace(/'([^']*)'|"((?:\\[\s\S]|[^"\\])*)"|\\([\s\S])/g,
    (_, single, double, escaped) => single ??
      double?.replace(/\\\n|\\(["\\$])/g, (_, character) => character ?? "") ??
      (escaped === "\n" ? "" : escaped));
}

function afterHereDocs(command, offset, hereDocs) {
  for (const { delimiter, stripTabs } of hereDocs) {
    while (offset < command.length) {
      const newline = command.indexOf("\n", offset);
      const end = newline < 0 ? command.length : newline;
      const line = command.slice(offset, end);
      offset = end + 1;
      if ((stripTabs ? line.replace(/^\t+/, "") : line) === delimiter) break;
    }
  }
  return offset;
}

// Keep quoted paths intact and leave shell expansions unevaluated. Here-doc
// bodies contain data, so skip them before looking for the next invocation.
function simpleCommands(command) {
  const tokens = /#[^\n]*|<<<|<<-?|\n|[;&|()]+|(?:'[^']*'|"(?:\\[\s\S]|[^"\\])*"|\\[\s\S]|[^\s;&|()<'"\\]|<(?!<))+/g;
  const commands = [];
  const hereDocs = [];
  let words = [];
  for (let next = tokens.exec(command); next; next = tokens.exec(command)) {
    const token = next[0];
    if (token === "<<" || token === "<<-" || token === "<<<") {
      const operand = tokens.exec(command)?.[0];
      if (!operand || operand === "\n") return commands;
      if (token !== "<<<") {
        hereDocs.push({ delimiter: shellWord(operand), stripTabs: token === "<<-" });
      }
    } else if (/^[;&|()\n]+$/.test(token)) {
      if (words.length) commands.push(words);
      words = [];
      if (token === "\n" && hereDocs.length) {
        tokens.lastIndex = afterHereDocs(command, tokens.lastIndex, hereDocs);
        hereDocs.length = 0;
      }
    } else if (!token.startsWith("#") && token !== "\\\n") {
      words.push(shellWord(token));
    }
  }
  if (words.length) commands.push(words);
  return commands;
}

function appName(command) {
  return command.split(/[/\\]/).at(-1).toLowerCase().replace(/\.(app|exe)$/, "");
}

function isSlicer(command) {
  const name = appName(command);
  return /^(?:orca[-_ ]?slicer|bambu[-_ ]?studio|bambu[-_ ]?connect|prusa[-_ ]?slicer)$/.test(name) ||
    /^(?:orca|prusa)[-_ ]?slicer(?:[-_][a-z0-9_.-]+)?\.appimage$/.test(name);
}

function isSlicerId(id) {
  return /^(?:io\.github\.softfever\.orcaslicer|com\.orcaslicer\.orcaslicer|com\.bambulab\.bambu-?(?:studio|connect))$/i.test(id);
}

const VARIABLE_WORD = /^\$(?:\{([A-Za-z_][A-Za-z0-9_]*)\}|([A-Za-z_][A-Za-z0-9_]*))$/;
const ASSIGNMENT = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/;
const SHELL_KEYWORD = /^(?:if|elif|then|else|while|until|do|!)$/;

// Only skip known wrapper flags, including the operand of flags like env -u.
// Subcommands such as command -v never reach the slicer target check.
const WRAPPERS = new Map([
  ["command", { flags: ["-p"] }],
  ["env", { flags: ["-i", "--ignore-environment"], values: ["-u", "--unset"] }],
  ["exec", {}],
  ["nice", { values: ["-n", "--adjustment"] }],
  ["nohup", {}],
  ["stdbuf", { values: ["-i", "-o", "-e", "--input", "--output", "--error"] }],
  ["sudo", { flags: ["-n", "-E", "-H"], values: ["-u", "--user", "-g", "--group"] }],
  ["time", { flags: ["-p"] }],
  ["timeout", { flags: ["--preserve-status", "--foreground"], values: ["-s", "--signal", "-k", "--kill-after"] }],
  ["xvfb-run", { flags: ["-a", "--auto-servernum"], values: ["-s", "--server-args"] }],
]);

function resolveProgram(word, bindings) {
  const variable = word.match(VARIABLE_WORD);
  return variable ? bindings.get(variable[1] || variable[2]) ?? word : word;
}

function unwrap(words, bindings) {
  let index = 0;
  while (index < words.length) {
    const name = appName(resolveProgram(words[index], bindings));
    const wrapper = WRAPPERS.get(name);
    if (!wrapper) break;
    index++;
    while (index < words.length) {
      const word = words[index];
      if (word === "--") {
        index++;
        break;
      }
      if (wrapper.values?.includes(word)) {
        index += 2;
      } else if (
        wrapper.flags?.includes(word) ||
        (word.includes("=") && wrapper.values?.includes(word.split("=", 1)[0])) ||
        (name === "stdbuf" && /^-[ioe].+/.test(word)) ||
        (name === "env" && ASSIGNMENT.test(word))
      ) {
        index++;
      } else {
        break;
      }
    }
    if (name === "timeout") {
      if (!/^\d+(?:\.\d+)?[smhd]?$/.test(words[index] || "")) return [];
      index++;
    }
  }
  return words.slice(index);
}

function* slicerInvocations(command, inherited = new Map(), depth = 0) {
  if (depth >= 8) return;
  const bindings = new Map(inherited);
  for (const words of simpleCommands(command)) {
    let index = 0;
    while (SHELL_KEYWORD.test(words[index] || "")) index++;
    const exporting = words[index] === "export";
    if (exporting) index++;
    const local = new Map(bindings);
    for (; index < words.length; index++) {
      const assignment = words[index].match(ASSIGNMENT);
      if (!assignment) break;
      local.set(assignment[1], resolveProgram(assignment[2], local));
    }
    if (exporting || index === words.length) {
      for (const [name, value] of local) bindings.set(name, value);
      continue;
    }

    const [word = "", ...args] = unwrap(words.slice(index), local);
    const program = resolveProgram(word, local);
    const name = appName(program);
    if (name === "bash" || name === "sh" || name === "zsh") {
      if (/^-[eiluxv]*c$/.test(args[0] || "") && args[1]) {
        yield* slicerInvocations(args[1], local, depth + 1);
      }
    } else if (name === "flatpak" && args[0] === "run") {
      const target = args.findIndex((arg, position) => position > 0 && !arg.startsWith("-"));
      if (target >= 0 && isSlicerId(args[target])) yield args.slice(target + 1);
    } else if (name === "open") {
      const delimiter = args.indexOf("--args");
      const openArgs = delimiter < 0 ? args : args.slice(0, delimiter);
      const target = openArgs.findIndex((arg) => arg === "-a" || arg === "-b");
      const app = openArgs[target + 1] || "";
      if (target >= 0 && (openArgs[target] === "-b" ? isSlicerId(app) : isSlicer(app))) {
        yield args.filter((_, position) => position !== target && position !== target + 1 && position !== delimiter);
      }
    } else if (isSlicer(program) || (VARIABLE_WORD.test(program) && args.some((arg) => /^--(?:slice(?:=|$)|export-)/.test(arg)))) {
      yield args;
    }
  }
}

function sha256(file) {
  const h = crypto.createHash("sha256");
  h.update(fs.readFileSync(file));
  return h.digest("hex");
}

function walkFindJson(root, suffix) {
  const found = [];
  const stack = [root];
  let budget = MAX_SCAN_FILES;
  while (stack.length && budget > 0) {
    const dir = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_e) {
      continue;
    }
    for (const ent of entries) {
      if (budget-- <= 0) break;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!SKIP_DIRS.has(ent.name) && !ent.name.startsWith(".")) {
          stack.push(full);
        }
      } else if (ent.name.toLowerCase().endsWith(suffix)) {
        found.push(full);
      }
    }
  }
  return found;
}

function isWithin(directory, file) {
  const relative = path.relative(directory, file);
  return relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative);
}

function projectFile(cwd, file) {
  try {
    const resolved = fs.realpathSync(file);
    return isWithin(cwd, resolved) ? resolved : null;
  } catch (_e) {
    return null;
  }
}

function loadJson(cwd, file) {
  const resolved = projectFile(cwd, file);
  if (!resolved) return null;
  try {
    return JSON.parse(fs.readFileSync(resolved, "utf8"));
  } catch (_e) {
    return null;
  }
}

// Return the intent object in the tree that names this mesh (by its mesh
// field's basename, or by its part matching the mesh basename), or null.
function findIntentFor(cwd, meshPath) {
  const wantMesh = path.basename(meshPath).toLowerCase();
  const wantPart = baseNoExt(meshPath).toLowerCase();
  for (const f of walkFindJson(cwd, ".intent.json")) {
    const data = loadJson(cwd, f);
    if (!data) continue;
    if (data.mesh && path.basename(String(data.mesh)).toLowerCase() === wantMesh) {
      return data;
    }
    if (data.part && String(data.part).toLowerCase() === wantPart) return data;
  }
  return null;
}

const PRIOR_ART_DECISIONS = ["design_new", "use_as_is", "remix"];

// The two pre-modeling records, checked mechanically on the intent file (same
// rules as check_part.py). Returns null when fine, or a short reason.
function recordProblem(intent) {
  const pa = intent.prior_art;
  if (!pa || typeof pa !== "object") {
    return "records no prior-art decision. Search MakerWorld, Printables, and " +
      "Thingiverse first, then record prior_art (design_new|use_as_is|remix) and a reason";
  }
  if (!PRIOR_ART_DECISIONS.includes(pa.decision)) {
    return "prior_art.decision must be one of design_new, use_as_is, remix";
  }
  if (!String(pa.reason || "").trim()) return "prior_art.reason is empty";
  if (pa.decision === "use_as_is" || pa.decision === "remix") {
    const found = pa.found;
    if (!Array.isArray(found) || found.length === 0 ||
        !found.every((f) => f && f.url && f.license)) {
      return "prior_art " + pa.decision + " needs a found design with url and license";
    }
  }
  const devices = intent.devices;
  if (devices === undefined || devices === null) {
    return "does not declare devices. List each device the part touches with a " +
      "reference_tier (1 official CAD .. 5 estimate), or an empty list if none";
  }
  if (!Array.isArray(devices)) return "devices must be a list";
  for (const d of devices) {
    if (!d || typeof d !== "object") return "a device entry is not an object";
    const name = d.name || "?";
    const tier = d.reference_tier;
    if (!Number.isInteger(tier) || tier < 1 || tier > 5) {
      return "device '" + name + "' has no reference_tier (1 official CAD .. 5 estimate)";
    }
    if (!String(d.source || "").trim()) return "device '" + name + "' records no source";
    if (tier === 5 && !d.unverified) {
      return "device '" + name + "' is tier 5 (estimate): set unverified true and add a coupon";
    }
  }
  return null;
}

// Find a passing check record whose hash matches the mesh on disk now.
function passingRecordFor(cwd, meshAbs, meshFile) {
  const sibling = path.join(path.dirname(meshAbs), baseNoExt(meshAbs) + ".check.json");
  const candidates = [sibling];
  for (const f of walkFindJson(cwd, ".check.json")) {
    if (!candidates.includes(f)) candidates.push(f);
  }
  let currentHash = null;
  try {
    currentHash = sha256(meshFile);
  } catch (_e) {
    return { ok: false, reason: "mesh-unreadable" };
  }
  for (const f of candidates) {
    const rec = loadJson(cwd, f);
    if (!rec) continue;
    if (path.basename(String(rec.mesh || "")).toLowerCase() !== path.basename(meshAbs).toLowerCase()) {
      continue;
    }
    if (rec.status === "pass" && rec.mesh_sha256 === currentHash) {
      return { ok: true };
    }
    if (rec.status === "pass" && rec.mesh_sha256 !== currentHash) {
      return { ok: false, reason: "stale", record: f };
    }
  }
  return { ok: false, reason: "missing" };
}

function main() {
  const raw = readStdin();
  if (!raw) allow();
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (_e) {
    allow();
  }
  if (!payload || payload.tool_name !== "Bash") allow();
  const command = (payload.tool_input && payload.tool_input.command) || "";
  if (!command) allow();
  const inputCwd = path.resolve(payload.cwd || process.cwd());
  const cwd = fs.realpathSync(inputCwd);
  const tokens = tokenize(command);

  // Gate 1: exporting a printable mesh needs an intent file first.
  if (isCadExport(command, tokens)) {
    const outputs = tokens.filter((t) => hasExt(t, PRINTABLE_EXT));
    for (const mesh of outputs) {
      const intent = findIntentFor(cwd, mesh);
      if (!intent) {
        deny(
          "printable-parts: no intent file names '" +
            path.basename(mesh) +
            "'. Load the printable-parts skill and write the measurable intent " +
            "list (" +
            baseNoExt(mesh) +
            ".intent.json) before exporting a mesh to print. The intent list is " +
            "what the checks read; exporting first is how an inverted countersink " +
            "or a short slot ships."
        );
      }
      const problem = recordProblem(intent);
      if (problem) {
        deny(
          "printable-parts: the intent file for '" +
            path.basename(mesh) +
            "' " +
            problem +
            ". Record the prior-art search (step 0) and a reference-model tier for " +
            "every device the part touches (step 1.5) before exporting."
        );
      }
    }
    allow();
  }

  // Gate 2: slicing or sending needs a passing check on this exact mesh.
  for (const args of slicerInvocations(command)) {
    const meshes = args
      .map((arg) => arg.replace(/^--?[\w-]+=/, ""))
      .filter(
        (mesh) =>
          hasExt(mesh, MESH_EXT) &&
          !mesh.toLowerCase().endsWith(".gcode.3mf") &&
          !mesh.toLowerCase().includes("preset")
      );
    for (const mesh of meshes) {
      const meshAbs = path.resolve(inputCwd, mesh);
      if (!isWithin(inputCwd, meshAbs) && !isWithin(cwd, meshAbs)) continue;
      const meshFile = projectFile(cwd, meshAbs);
      if (!meshFile) continue;
      const res = passingRecordFor(cwd, meshAbs, meshFile);
      if (!res.ok && res.reason === "missing") {
        deny(
          "printable-parts: no passing check record for '" +
            path.basename(mesh) +
            "'. Run the printable-parts checks (check_part.py) on this mesh and " +
            "look at the cross-sections before slicing or sending it to a printer."
        );
      }
      if (!res.ok && res.reason === "stale") {
        deny(
          "printable-parts: the check record for '" +
            path.basename(mesh) +
            "' was written for a different mesh (the file changed since it last " +
            "passed). Re-run check_part.py on the current mesh before slicing."
        );
      }
    }
  }

  allow();
}

try {
  main();
} catch (_e) {
  // Never wedge a session on our own error.
  allow();
}
