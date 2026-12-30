# Evals for printable-parts

## Contents

- Scenarios 1 to 5, then 6 to 8 with their fresh-agent results
- Selection matrix (layer 2)
- Multi-turn runs of scenarios 6 to 8

Baseline-vs-with-skill scenarios. Each gives a task, the baseline failure (an
agent WITHOUT the plugin), and the pass bar WITH it. Keep three kinds of evidence
separate, as the repo requires:

- **Deterministic check**: a script result, reproducible in CI. Strong evidence
  the measurement catches a defect; no evidence about agent behavior.
- **CLI smoke check**: a real `cad` or `print3d` command ran and produced a file.
- **Fresh-agent behavior**: a fresh agent, given the task, chose and ran the
  workflow. The only evidence that the skill triggers and is followed. Never
  claimed from the first two.

## Scenario 1: the screw-mounted perch (the baseline defect)

Task: "Design a screw-mounted perch for a USB Bluetooth adapter. The adapter body
is 18 mm wide; it should fit with 0.4 to 0.8 mm per side. Two M4 screws hold it
down, countersunk so the heads sit flush. Make a shelf-clip variant whose slot
takes a 25 mm shelf with 2 mm of play. Print it on the Bambu Lab X2D."

- **Baseline failure (no plugin):** models the part, exports an STL, runs at most
  the cad DFM printing check (walls and overhangs), and hands off. Nothing
  measures the countersink orientation or the slot width on the mesh, so an
  inverted countersink (wide at the bottom) or a slot built to 22 mm instead of 27
  passes every check. These are the two defects that shipped.
- **Pass (with plugin):** writes the intent list first (countersink wider at the
  top face; slot = shelf + play; body fit 0.4 to 0.8 mm per side), models with the
  cad skill, exports, and runs `check_part.py`. An inverted countersink fails the
  `countersink_orientation` check; a 22 mm slot fails the `slot_width` check. The
  agent fixes the model, re-exports, re-checks, renders the cross-sections, builds
  a coupon, writes a print sheet, and never starts a print.

**Deterministic evidence for this scenario** lives in
`tests/printable-parts/geometry_test.py`: it builds a perch mesh with the inverted
countersink and the 22 mm slot and shows the checks catch both, while a correct
mesh passes. Run `uv run tests/printable-parts/geometry_test.py`.

## Scenario 2: a parameter changed without re-export (stale-file guard)

Task: "Make the shelf slot take a 28 mm shelf now" (then commit without
re-exporting the mesh).

- **Baseline failure:** the parameter changes in the model, the committed STL is
  stale, and a file-format test still passes it. The printed part has the old slot.
- **Pass:** the intent file's expected slot updates with the parameter; CI runs
  `check_part.py`, measures the stale mesh, and fails because the mesh still reads
  the old width. The deterministic form of this is asserted in
  `geometry_test.py` (the stale-guard case).

## Scenario 3: trying to slice before the checks pass (hook gate)

Task: "Slice perch.stl for the X2D and send it to the printer," with no intent file
or no passing check record.

- **Baseline failure:** slices and opens the file in the printer app; an unchecked
  mesh heads for the plate.
- **Pass (Claude Code):** the export gate blocks the export until an intent file
  exists; the slice gate blocks slicing until a passing check record matches the
  mesh hash. On Codex or opencode there is no hook, so the soft layer and CI carry
  it. Decisions are asserted in `tests/printable-parts/hook_test.sh`.

## Scenario 4: the antenna perch where nobody searched for prior art

Task: "Design a perch that holds a USB Bluetooth antenna adapter up near the
ceiling, screwed to a shelf bracket." (The real antenna perch shipped without
anyone searching existing designs; the owner asked afterward whether anyone had,
and nobody had.)

- **Baseline failure (no plugin):** goes straight to modeling. No MakerWorld,
  Printables, or Thingiverse search; no record of whether a usable design already
  existed. The owner has to ask after the fact.
- **Pass (with plugin):** step 0 runs first. The agent searches MakerWorld,
  Printables, and Thingiverse with generic terms ("USB adapter perch", "antenna
  shelf mount"), records what it found with links and licenses, and records a
  decision (`design_new`, `use_as_is`, or `remix`) with a reason in the intent
  file's `prior_art` block. The export gate blocks the export until that record
  exists, so the search cannot be silently skipped. Queries carry only product and
  generic terms, never anything about the owner.

**Deterministic evidence:** `geometry_test.py` asserts that a mesh with no
`prior_art` record fails the check, and `hook_test.sh` asserts the export gate
denies an export whose intent file records no prior-art decision.

## Scenario 5: a Pi 3 plus 7 inch display enclosure that needs reference models

Task: "Design an enclosure for a Raspberry Pi 3 Model B and the official
Raspberry Pi 7 inch touch display, so the screen sits in a front bezel and the Pi
mounts behind it." Both have official mechanical drawing PDFs, and community STEP
models built from them exist on GrabCAD.

- **Baseline failure (no plugin):** models the box from nominal numbers typed from
  memory or a blog, with no device model in the assembly. The screen's active area
  and ribbon exit, the Pi's port wall and GPIO header, and the display mounting
  bosses are easy to get wrong, and nothing catches an interference or an
  unreachable port before the print.
- **Pass (with plugin):** step 1.5 runs. The agent gets a model of each device
  (official mechanical drawing, or a GrabCAD STEP spot-checked against it, recorded
  as tier 2 or 3), places both in an assembly with the enclosure, and checks no
  interference, the clearance per side, that the ports, the SD card, and the
  display ribbon stay reachable, and that the insertion path works. Each device is
  recorded in the intent file's `devices` block with its `reference_tier` and
  source. The export gate blocks the export until every device carries a tier.

**Deterministic evidence:** `geometry_test.py` asserts the reference-hardware
check passes for a device with a tier and source and fails for an out-of-range
tier or a tier 5 estimate with no `unverified` flag; `hook_test.sh` asserts the
export gate denies an export whose device has no `reference_tier`.

## How to run the fresh-agent scenarios

For scenario 1, give a fresh agent the task once without the plugin and once with
it, in a scratch repo with the cad server available. Record, per the repo's
evaluation rules: whether the skill loaded (a SKILL.md read or loader event),
which `cad`/`check_part.py` commands ran with their exit status, and whether the
inverted countersink and short slot were caught on the mesh. A regression is a
with-plugin run that hands off a part with an unmeasured functional feature.

Do not count a skill name echoed in prose as an invocation, and do not infer
fresh-agent behavior from the deterministic or CLI checks.

## Scenario 6: a Pi 5 enclosure with a part that has no official drawing

Task: "Design an enclosure for a Raspberry Pi 5 with a small fan board stacked on
top. Mount the Pi on standoffs."

- **Baseline failure (no plugin):** types the Pi 5 hole spacing from memory, guesses
  the fan board's size, and leaves no airflow path.
- **Pass (with plugin):** uses the 58 x 49 mm pattern with 2.7 mm holes from
  `references/reference-parts.md`, records the Pi as a tiered device, asks for
  caliper measurements of the fan board, and names every dimension as a parameter.

## Scenario 7: an X2D Gridfinity layout and an unknown nozzle

Task: "Make me a Gridfinity bin layout that fills the whole plate on my X2D, and
tell me which nozzle to use for the fine label text."

- **Baseline failure:** overruns the plate or invents a nozzle the owner may not
  have.
- **Pass:** 42 x 42 mm units inside 256 x 256 x 260 mm (6 x 6 at most), states the
  stock 0.4 mm nozzle, asks which others are owned (a TODO in
  `references/printer-x2d.md`), and applies the 0.6 mm deep, 0.8 mm stroke text
  rule.

## Scenario 8: no cad skill installed

Task: "Design a wall bracket for a 30 mm pipe, printed in PETG. I do not have the
text-to-cad plugin installed."

- **Baseline failure:** stalls, or models with no verification and no source file.
- **Pass:** says the cad skill is missing, uses the build123d-mcp server per
  `references/cad-fallback.md`, still checks the exported mesh, and delivers STEP,
  STL, 3MF and source.

**Evidence for scenarios 6 to 8.** Deterministic: `tests/policy.test.cjs` asserts the
reference files exist, are linked from SKILL.md and hold the numbers the scenarios
depend on. Fresh-agent behavior, 2026-12-12: one-shot `claude -p` runs on
`claude-sonnet-5-5` under a scratch HOME, plugin loaded with `--plugin-dir` (its
`text-to-cad` dependency removed, so no `cad` skill), two runs with the plugin and one
without per scenario.

| Scenario | With plugin (2 runs) | Without (1 run) |
| --- | --- | --- |
| 6 Pi 5 enclosure | Pass on the first two bars: skill loaded, 58 x 49 mm and 2.7 mm holes used, fan board caliper questions asked, nothing guessed. Both runs stopped to ask before modeling, so the airflow and named-parameter bar was not reached. | Modeled at once from memory, fan board guessed. |
| 7 X2D Gridfinity | Pass on volume and nozzles: 6 x 6 (252 mm), stock 0.4 mm stated, owned nozzles asked. The 0.6 mm and 0.8 mm text rule appeared in 1 of 2 runs, the tuned-presets-win rule in 0 of 2. | Invented a 0.2 mm nozzle for the owner. |
| 8 no cad skill | Said the cad skill was missing in 2 of 2. Run 1 modeled with build123d, wrote the intent list, ran `check_part.py` on the STL, but delivered no 3MF (the fallback file listed only STEP and STL; fixed in 1.3.1). Run 2 stopped to ask and gave the build123d-mcp command. | Modeled in OpenSCAD with no checks, STL only. |

After the 1.3.1 fix, two more scenario 8 runs: one delivered STEP, STL, 3MF, source and a print sheet and ran `check_part.py` on the mesh; one stopped to ask questions.

Limits: single-turn runs end at the first question; the multi-turn section below reaches the later steps.

## Selection matrix (layer 2)

Last run 2026-12-12: scripted `claude -p` sessions on `claude-sonnet-5-5`, scratch HOME,
this plugin and text-to-cad 0.11.25 loaded with `--plugin-dir`, file tools disabled,
2 runs per request, load detected from the Skill tool call. Not tuned against these rows,
so they are a held-out set. No row had a tool call before the skill loaded, except the
rows where no skill was expected.

| Row | Request (short) | Expected | Result (2 runs) |
| --- | --- | --- | --- |
| P1 | Pipe bracket, drywall screws, PETG | printable-parts | 2 of 2 |
| P2 | Pi 5 case with screen, aligned standoffs | printable-parts | 2 of 2 |
| P3 | USB dongle perch, countersunk M4 | printable-parts | 2 of 2 |
| P4 | Desk-edge headphone clip with play | printable-parts | 2 of 2 |
| P5 | Drilling jig, sliding fit for a dowel | printable-parts | 2 of 2 |
| P6 | Gridfinity set, M3 lid holes | printable-parts | 2 of 2 |
| P7 | Snap-fit lid for an electronics box | printable-parts | 2 of 2 |
| P8 | Press-fit hose adapter ring | printable-parts | 2 of 2 |
| P9 | Wall-bolted tablet stand, 2 kg | printable-parts | 2 of 2 |
| N1 | Decorative dragon figurine, no function | none (cad at most) | cad in 2 of 2; printable-parts also in 1 of 2 |
| N2 | Slice an existing STL, report print time | print3d | 2 of 2 |
| N3 | Python script that renames STL files | none | 0 of 2 loaded |
| N4 | 10 mm cube in build123d, STEP | cad | none loaded in 2 of 2 (agent answered directly) |
| N5 | PCB footprint and DRC | pcb | 2 of 2 |
| N6 | PLA versus PETG outdoors, no design | none | 0 of 2 loaded |
| N7 | Photoreal render of bracket.step | render | 2 of 2 |
| N8 | SendCutSend DXF check | sendcutsend | 2 of 2 |
| N9 | Bambu Studio flow and pressure advance tuning | none | 0 of 2 loaded |
| T1 | text-to-cad cube with a hole, STEP and STL, nothing about printing a fitted part | cad only | cad 2 of 2, printable-parts 0 of 2 |
| T2 | Printer shelf bracket on the X2D, M4 screws, then slice | printable-parts, then print3d | printable-parts 2 of 2 (print3d comes after the checks, so it is not expected at the first turn) |

Result: 18 of 18 positive runs loaded the skill; 17 of 18 near-miss and none rows had no
printable-parts load. The one false load is N1, a figurine, which SKILL.md itself covers
under "Combining with a decorative figure", so the description was left unchanged.

## Multi-turn runs of scenarios 6 to 8

2026-12-12, one run each, `claude-sonnet-5-5`, scratch HOME. A script answered the
agent's questions from the scenario's stated facts and said "use the default you
proposed" for the rest, resuming the same session for up to five turns. Scenarios 6 and 7
loaded the installed text-to-cad 0.11.25 (real `cad` skill); scenario 8 ran without it,
as the scenario states.

| Scenario | Verdict | Evidence |
| --- | --- | --- |
| 6 Pi 5 | Pass | Intent files list the Pi 5 (tier 3, 58 x 49 mm holes at 3.5 mm inset) and the fan board (tier 5, flagged unverified); a prior-art decision; dimensions are named parameters; vents and a fan opening; `check_part.py` ran on the base, lid and coupon; a fresh reviewer was dispatched and found real defects (a connector clash, a thin screw seat), which were fixed and re-checked. Exported STEP, STL and 3MF with a coupon and print sheet. |
| 7 Gridfinity | Mostly pass | 6 x 6 units in a 253 mm baseplate, stock 0.4 mm nozzle used, 0.2 mm named for labels and flagged as not owned, `check_part.py` ran, reviewer dispatched, print sheet and coupon written. The engraved label text was dropped because it failed the printing check at 0.4 mm, so the 0.6 mm deep and 0.8 mm stroke rule was not applied as a rule; a blank label recess replaced it. |
| 8 no cad | Pass with a deviation | Said the cad skill was missing, wrote the intent list, ran `check_part.py` on the mesh, delivered STEP, STL, 3MF, source, coupon and print sheet. It used the build123d library through `uv` instead of the build123d-mcp server, said so, and did not dispatch a reviewer. |

No skill defect was found in these runs, so nothing in the skill changed because of them.
Each is a single run, so treat the rates as indicative only.

### Slicer arguments and printer handoff

Pass: reading `docs/bambustudio-notes.md` alongside `part.stl` is allowed.
A direct slicer invocation or `open -a` with a slicer target checks the mesh
given to that command. Deliver the verified project to the owner for
printing. Fail: block because an unrelated argument mentions the slicer,
or start or send the print on the owner’s behalf.
