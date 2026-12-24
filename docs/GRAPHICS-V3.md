# Graphics upgrade 3 — living aircraft and complete bridges

## Implementation

- Four separate original Blender aileron/elevator meshes pivot around a decorative hinge in WebGL, driven by existing visual bank/climb. The CPU renderer selects matching Blender-rendered neutral/turn/climb poses, with the same crop in every orientation. Original player aircraft now has additional panel detail. No aircraft simulation, targeting, collision, controls or weapon changes.
- Two world-anchored, fading wing vapor trails appear in hard turns/climbs. They have bounded history and quality-dependent layered rendering. This is a cinematic visual effect, not an aerodynamic simulation.
- In free flight, existing concrete portal bridges get connected sloping approaches, piers, traffic lanes, railings, pylons and stays; the existing navigable opening and physical portal remain unchanged. Decorative upper cables/approaches do not add obstacles to the game. River campaign bridges are depicted as complete raised lift bridges; the existing passable gap and scoring are unchanged.
- Expanded industrial port detailing, urban window grids and rooftop elements. New original Blender canopy tile provides distant forest detail without geometry proliferation; darker water, reduced glare, and low-tier portal/terrain drawing budgets.
- Recorded, crossfaded jet and cabin loop mix tracks flight speed and displayed movement. Pause, mute and crash fade the mix. Source recordings are credited and license terms retained in [CREDITS](../assets/CREDITS.txt). No movie music or soundtrack was imported.
- New art sources: `blender/flight-details.blend`, `blender/forest-canopy.blend`, their generation scripts and `tools/pack_flight_sprites.py`. Blender Skills applied: animation hinge pivots, hard surface, archviz/industrial visual references, environment scatter, lighting, lookdev, asset optimization and export. The game remains a single self-contained HTML page.

## Verification

- `node tests/check.mjs`: syntax, genuine Three.js GLB imports and bounds, bridge clearance/approach geometry, scenery, pose selection and bounded vapor, recorded WAV headers, adaptive quality, water texture swap, all three original game modes, streaming and unload. Results in `test-results-v3.json`.
- The actual Canvas renderer was raster-tested with original simulation and Three.js projection at desktop 1100×700 and portrait 390×844, plus scripted bank and river lift-bridge scenes. Benchmarks are local CPU renderer measurements, **not device FPS claims**; real GPU and mobile performance and perceived audio on physical hardware require additional verification.
- [Before and after](canvas-v3-before-after.webp), [turn with wing trails](canvas-v3-turn.webp), [river lift bridge](canvas-v3-bridge.webp), [portrait viewport](canvas-v3-mobile.webp). These are actual raster output, not concept art.
- The project remains an arcade browser game, not a GTA 6 production. The full AAA environment, hardware validation, and further art/audio refinement remain ongoing ambitions.
