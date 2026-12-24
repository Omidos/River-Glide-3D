# VIRVEL layer on the Blender open-world base

The base game is the Blender open-world version (six regions, GLB aircraft
with hinged control surfaces, open terrain streaming with a tile worker,
recorded engine audio). Nothing of that was replaced.

Added on top, in the existing modules:

- **Continuous dynamic resolution (DRS) 62–112 %** inside the existing
  Governor tier (`src/quality.js`). Resolution eases in small steps before
  any tier change, so the image never jumps between quality modes. The HUD
  chip shows tier and current DRS percentage.
- **Speed-predictive streaming lookahead** (`src/open-terrain.js`): tile
  priority/detail is computed from a point ahead of the aircraft that grows
  with speed and boost, so the world is prepared where the plane is heading.
- **Speed FOV feel** (`src/game.js`): a small extra field-of-view widening
  with airspeed, on top of the existing afterburner kick.
- **Navigation strobes** on the aircraft: red left, green right, blinking.

## Asset delivery change

`index.html` no longer embeds all assets as data URIs (11.7 MB). It loads
the same files from `assets/` (about 1.0 MB index), which loads faster and
stays pushable. Graphics are identical — same code, same asset files.
`RG_EMBED=1 python3 tools/build.py` still builds the self-contained file.
