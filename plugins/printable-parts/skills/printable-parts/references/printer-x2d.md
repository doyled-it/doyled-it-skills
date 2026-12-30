# Printer profile: Bambu Lab X2D

## Contents

- Hardware
- Default settings by job
- Measured tolerances
- Handing off to Bambu Studio and the printer

Use these values for every design and slicing decision. Lines marked TODO are not
known yet: ask once when a design depends on one, and suggest the owner record the
answer here. Never guess a TODO.

## Hardware

- Printer: Bambu Lab X2D, enclosed CoreXY, actively heated chamber.
- Build volume: 256 x 256 x 260 mm (main nozzle); 235.5 x 256 x 256 mm when both
  nozzles are used.
- Main nozzle: direct drive, 0.4 mm hardened steel (stock). TODO: other nozzles
  owned (0.2 mm for minis and fine detail?).
- Auxiliary nozzle: Bowden. Good for support material or a second rigid color;
  not TPU.
- Filament system: AMS. TODO: AMS model and slot count, and the filaments usually
  loaded.
- Build plate: textured PEI (stock). TODO: other plates owned.
- Slicer: Bambu Studio. Use its X2D system presets; read exact preset names from
  Bambu Studio rather than guessing them.

## Default settings by job

Starting points. The user's tuned presets win.

- Functional parts: 0.20 mm layers, 3-4 walls, 15-25% gyroid infill, PETG for
  anything flexed or warm, PLA otherwise.
- Load-bearing parts (brackets, mounts, tools): 4-6 walls and 40%+ infill; walls
  add more strength than infill.
- Miniatures and fine detail: 0.08-0.12 mm layers, 0.2 mm nozzle if owned, tree
  supports.
- Dual-nozzle jobs: support interface from the auxiliary nozzle; PLA plus TPU only
  with TPU on the main nozzle.

## Measured tolerances

From the owner's own tolerance test print. These override the rules in
[fdm-rules.md](fdm-rules.md).

- TODO: sliding-fit clearance, press-fit clearance, and printed hole sizes for M2.5
  and M3.

## Handing off to Bambu Studio and the printer

- Deliver a 3MF alongside STEP and STL, with the print orientation already set, so
  the owner can open it in Bambu Studio and tweak it visually. Record in the reply
  the layer height, walls, infill, supports and filament the part was designed for.
- To pick up the owner's changes, ask them to save the project 3MF and read it
  back. Bambu Studio stores print settings in the 3MF's Metadata folder
  (`project_settings.config`).
- If a Bambu printer MCP server is connected, read live status and the AMS's loaded
  filaments before suggesting materials. Never start or send a print. The owner
  checks the bed and starts the print from the handoff. Ask for the owner’s
  explicit approval in the same turn before canceling or changing an active print.
- Slicing and the handoff still go through the `print3d` skill, after the checks
  pass. See [print-sheet.md](print-sheet.md).
