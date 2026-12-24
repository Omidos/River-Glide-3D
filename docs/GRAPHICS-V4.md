# Graphics upgrade 4 — six unique worlds and refined aircraft

The selected starting level previously changed the weather and mission palette but reused the same free-flight geography and origin. Each start now places the player in a genuinely different region of a deterministic persistent map. The original controls, scoring, game modes and passage checks are retained; geography is intentionally different. The classic river campaign also has region-specific river widths, winding and bank profiles.

| Start level | Geography and unique scenery |
| --- | --- |
| Floddalen | Original valley, pine forest and bridge. |
| Stilla havet | Island archipelago, volcanic hills, pale beaches, original Blender palms, resort and docks, open ocean skyline. |
| Nattattack | Broad urban canal, tall buildings, lit city skyline, port and airport. |
| Stormen | Steep fjord, dam, rocky slopes, storm lighthouse and passage. |
| Arktis | Glacier fjord, original Blender iceberg geometry, ice skyline, polar station. |
| Öknen | Winding sandstone canyon, original Blender mesa formations, distant red-rock skyline, oasis and ruins. |

World geometry and rendering use one elevation function; the level starts are geographically separated rather than swapping heights under the same aircraft. The existing passage positions vary geographically, with consistent terrain clearing and retained physical collision rules. Open terrains remain stable while distance-driven weather continues to change. New props use cached GLB geometry and GPU instancing; matching Blender renders are used in Canvas. Distant skylines are baked 3D assets, not geometry loaded for every visible building.

## Aircraft finish

Refined the same original fictional aircraft rather than swapping flight mechanics. Matte slate metallic finish, smaller smoked canopy, tapered rear profile, panel seams, subtle livery, flush fasteners and detailed engine-end collars with warm interior. Four moving control surfaces remain as separate hinge meshes. Canvas has ten rendered poses from the same model with improved engine glow. Original Blender source and scripts are included. Procedural micro-wear is applied in the Blender views; lightweight GLB material geometry and supported PBR factors carry the appearance in WebGL.

## Reproduction

- `blender -b --factory-startup --python blender/generate_biome_props.py`
- `blender -b --factory-startup --python blender/generate_biome_horizons.py`
- `python tools/pack_biome_sprites.py`
- `blender -b blender/river-assets.blend --python blender/generate_flight_details.py`
- `python tools/pack_flight_sprites.py`
- `python tools/build.py`

Blender Skills applied: vegetation/modeling, material lookdev, procedural environment, architectural set dressing, mechanical hinge animation, rendering, LOD/impostor and export. All new art is original. Flight recordings credited in `assets/CREDITS.txt` are unchanged in this pass.

## Verification

`node tests/check.mjs` verifies imported real GLB geometry, all six different terrain signatures, unique landmarks and playable starts, classic river mode at all six starting levels, tile streaming, existing controls/simulation regressions, and adaptive quality. The actual Canvas renderer was exercised at all six starts in both free flight and river mode; [free-flight comparison](canvas-v4-six-regions.webp), [river comparison](canvas-v4-river-regions.webp), [aircraft finish comparison](canvas-v4-aircraft.webp). See `test-results-v4.json` and `canvas-render-benchmarks-v4.json` for measured raster tests. Real WebGL and mobile-device FPS / thermal performance are not verified in the headless cloud browser; the actual CPU fallback is separately tested. This remains a browser arcade game's visual upgrade, not a claim of AAA fidelity.
