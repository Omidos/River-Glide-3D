# River Glide 3D

## [🎮 Spela River Glide 3D direkt – Play now](https://omidos.github.io/River-Glide-3D/)

[![Spela direkt på GitHub Pages](https://img.shields.io/badge/SPELA%20NU-GitHub%20Pages-24834c?style=for-the-badge)](https://omidos.github.io/River-Glide-3D/)

A Swedish-language open-world flying arcade game. This repository restores the original standalone game, then upgrades its graphics without changing its simulation.

## Play

Open **index.html** in a modern WebGL2-capable browser (keep the `assets/` folder beside it, or build the self-contained file with `RG_EMBED=1 python3 tools/build.py`). No Blender, server or install is needed. The existing Canvas software fallback remains available.

- **Flyg och skjut**: exploration with optional aerial combat.
- **Fri flygning**: peaceful exploration.
- **Flodbanan**: classic river campaign.
- Arrow keys or WASD, Space to shoot, Shift for roll, hold B for rechargeable afterburner, R for the separate arcade rocket action, P/Escape to pause. Touch and gamepad controls include the same actions.
- The settings panel controls graphics ceiling, render scale, reflections, clouds, and the existing accessibility/camera controls.

The recovered standalone export did not include a functioning multiplayer server. LAN mode is disabled in that export; the original single-player and local fallback behavior is preserved. No new multiplayer backend is claimed.

## Development

- `src/`: original source modules unpacked from the user's saved standalone version (Three.js r180 included).
- `assets/`: existing images and sound effects, original Blender GLBs, derived low-resolution water textures, credits.
- `blender/river-assets.blend`: source geometry and reusable Geometry Nodes foliage scatter sample.
- `blender/generate_assets.py`: reproducible asset generation/export.
- `tools/build.py`: deterministic self-contained HTML packager. Run `python3 tools/build.py`.
- `node tests/check.mjs`: syntax checks, actual Three.js GLB imports and bounds, gameplay and streaming smoke tests, adaptive-quality tests.
- `node tests/browser-smoke.cjs index.html after`: optional Chromium/Playwright smoke test when Chromium is installed (set CHROMIUM_PATH or let Playwright use its installed browser). It captures desktop/mobile-sized tests, not physical hardware benchmarks.

For an HTTP preview: `python3 -m http.server 8000`, then open http://localhost:8000.

## Arcade flight upgrade 5

Rechargeable afterburner with animated jet trails and a separate arcade rocket action. [Controls and verification](docs/ARCADE-BOOST.md).

## Blender Graphics Upgrade 4

Six distinct worlds with their own real terrain, landmarks, original Blender props and skylines. Refined aircraft material, seams, fasteners, cockpit and exhaust. [Six-region and aircraft screenshots, implementation and tests](docs/GRAPHICS-V4.md).

## Blender Graphics Upgrade 3

Completed bridge approaches and raised lift bridges, moving wing/tail controls, turn-dependent wing vapor, distant forest canopy, expanded ports/cities, and recorded continuous aircraft audio. [Details, real screenshots and tests](docs/GRAPHICS-V3.md).

## Blender Graphics Upgrade 2

Original Blender-rendered forest, mountain panoramas, clouds, aircraft and buildings, terrain materials and higher-detail environments. The software fallback now uses these same raster assets instead of polygon-only vehicles and trees. [Visual before/after and verification](docs/GRAPHICS-V2.md).

## Blender Graphics Upgrade 1

- Original fictional swept-wing player aircraft and boat, PBR materials, bevels, panel accents, cockpit glazing.
- Three original foliage LODs, cached GLB geometry and GPU instancing; modular pitched-roof houses in close open-world tiles.
- Animated propellers and procedural boat wake; stronger shoreline foam and adaptive rain/snow/sparks.
- Existing procedural terrain, weather, reflections, sky, explosions, camera, shaders, controls, gameplay, scoring and CPU renderer retained.
- Lower-capability devices start conservatively and adapt using measured frame time; 25 instead of 49 open-world tiles at the two lowest quality levels, reduced distant shadows, 512px water maps on lower tiers and asynchronous swap to 1024px on high tiers.
- No new third-party dependencies, paid services or external requests at play time.

See [implementation and verification](docs/GRAPHICS-UPGRADE.md), [asset audit](docs/asset-audit.json), and [existing asset credits](assets/CREDITS.txt). Source art is original; flight recordings added in upgrade 3 are separately credited and licensed.

## Combined version

The Blender open-world game is the base. On top of it: continuous dynamic
resolution (62–112 %) inside the quality tiers, speed-predictive streaming
lookahead, speed FOV feel and navigation strobes — see
[docs/VIRVEL-ENGINE.md](docs/VIRVEL-ENGINE.md). Assets load from `assets/`
instead of being embedded in `index.html`; `RG_EMBED=1 python3 tools/build.py`
builds the self-contained file.
