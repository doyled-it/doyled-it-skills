# FDM design rules

Starting values. Confirm with a tolerance test print; the owner's measured
tolerances in [printer-x2d.md](printer-x2d.md) override these rules.

- Walls: multiples of line width. 1.2 mm (3 lines) minimum for structural walls,
  0.8 mm only for non-load-bearing skins.
- Clearance per side: 0.2-0.3 mm for parts that slide or lift off, about 0.1 mm for
  snug press fits.
- Holes print undersized. M3 clearance 3.4 mm; M3 self-tapping into plastic
  2.8-2.9 mm; M2.5 self-tapping about 2.2 mm. Heat-set inserts: use the insert
  vendor's hole diameter and depth.
- Horizontal holes: teardrop or flat-top them to avoid sagging. Overhangs up to 45
  degrees print without supports; keep bridges short.
- Bottom edges: chamfer (about 0.5 mm) rather than fillet, which also hides
  elephant foot. Fillet vertical edges and stress corners.
- Strength: layers are weakest in Z. Orient so loads, snap-fit arms and screw bosses
  run along the layers, not across them. PETG for snaps and anything flexed; PLA is
  brittle.
- Embossed or engraved text: at least 0.6 mm deep and strokes at least 0.8 mm wide.

Every one of these becomes a named parameter in the model and a measured intent on
the exported mesh, not a number typed into the geometry.
