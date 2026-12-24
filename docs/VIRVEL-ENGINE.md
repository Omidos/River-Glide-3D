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

## Film layer (HexGL / Afterlight / Feather / Shopify / Spite / three.js lessons)

Added on top of the Blender open-world base, nothing replaced:

- `src/film.js` — one fullscreen grade pass on Three core (render target +
  quad, the EffectComposer chain in miniature): vignette, split-toning
  (teal shadows / warm highlights), animated grain, edge chromatic
  aberration and a cheap 8-tap bright-pass bloom. Strength follows the
  Governor tier (`filmStrength`, off on Bas) and the existing Bildfilter
  setting; any failure falls back to direct rendering.
- Dust motes: one Points draw call, positions wrap in the vertex shader.
- Fake volumetric sun glow: halo + horizontal streak sprites at low sun.
- Iridescent fresnel rim on the canopy material and in the water shader,
  strongest at dusk (Feather lesson).
- Procedural two-scale micro-detail noise in the terrain shader, no extra
  textures (Shopify uber-shader lesson).

Why the reference demos look so good: small static scenes, heavy offline
precomputation (Afterlight bakes path-traced lightmaps) and filmic
post-processing. This game streams an open world, so the same tricks are
applied at integrated-GPU cost and scaled by the Governor/DRS.

WebGPU/TSL: `ShaderMaterial` and `onBeforeCompile` do not run on
`WebGPURenderer`; porting means rewriting water/sky/film materials in TSL.
The game therefore stays WebGL2 with the grade pass above until that port
is done deliberately.
