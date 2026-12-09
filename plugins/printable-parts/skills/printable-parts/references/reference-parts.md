# Reference parts

Published dimensions for two common parts. Use them as intent-list inputs and as
tier 1 to 3 sources in [reference-hardware.md](reference-hardware.md). For anything
not official, ask the owner for caliper measurements of the critical features; never
guess a dimension that something has to fit.

## Raspberry Pi 5

Official mechanical drawing; dimensions approximate per Raspberry Pi.

- Board 85 x 56 mm. Four mounting holes, diameter 2.7 mm (M2.5), spaced 58 x 49 mm,
  inset 3.5 mm from the left edge and both long edges.
- For port cutouts (USB, Ethernet, micro-HDMI, USB-C, fan header), import the
  official STEP model from pip.raspberrypi.com rather than estimating, and leave
  about 0.5 mm clearance around each connector.
- Leave airflow or an active cooler path; the Pi 5 throttles when enclosed without
  ventilation.

## Gridfinity

Community standard by Zack Freedman.

- Grid unit 42 x 42 mm; height unit 7 mm.
- Bin outer size = units x 42 mm minus 0.5 mm (0.25 mm clearance per side).
- Base profile is 4.75 mm tall; optional magnets are 6 x 2 mm.
- Prefer an existing Gridfinity library or published spec drawing for the exact base
  and stacking-lip profiles instead of redrawing them.
- Check plate and bin size against the build volume: 6 x 6 units (252 mm) is the
  most that fits on the X2D (see [printer-x2d.md](printer-x2d.md)).
