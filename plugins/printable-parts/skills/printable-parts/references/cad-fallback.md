# Fallback modeling tool: build123d-mcp

The required modeling path is the `cad` skill (text-to-cad). Use this only when the
`cad` skill is not installed and the owner cannot install it now. Say so in the
reply, so the owner knows the checks ran on a different toolchain.

Connect the build123d-mcp server with this MCP command:

```
uv tool run --python 3.12 build123d-mcp@latest
```

Its tools execute build123d code, render, measure, validate and export. If its tools
are not connected, say so and give that command line; do not model blind.

The rest of the workflow does not change:

- Build in millimetres, Z up, print orientation in place, every dimension a named
  parameter at the top of the script.
- Render from at least two views, measure the critical clearances and the bounding
  box against the build volume, and run validate before every export.
- Export STEP, STL, a 3MF with the print orientation set (build123d `export_3mf`) and
  the `.py` source, then run `check_part.py` on the exported
  mesh exactly as in step 3. The checks read the mesh, so they do not depend on
  which tool made it.
- The `cad` DFM command and assembly interference check are not available here:
  measure clearances with the server's measure tool and say which checks were done
  by hand.
