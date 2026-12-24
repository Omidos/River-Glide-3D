# Graphics pass 2 — natural scenery and rendered impostors

The same original gameplay simulation, collision heights, flight controls, three modes, audio, scoring, camera, and modes are retained. The change is additive and rendering-only.

## Blender and art assets

- Original detailed spruce and pine with tens of thousands of slender procedural needle faces per tree, rendered to compact transparent WebP impostors. Runtime GPU foliage uses alpha-tested crossed instanced cards (two or four planes), with earlier mesh foliage still available when a card is unavailable or snow is active. The CPU fallback uses the same art, scaled through the original 3D perspective camera.
- Aircraft chase and top views rendered from the existing Blender aircraft. CPU renders the image with existing flight bank, position, shield and jet glow. Boat and roofed house impostors likewise use original Blender meshes.
- Procedural 3D mountain landscape, with three ridgelines, rock/snow materials and physically lit slopes rendered to a panoramic image. The CPU panorama uses a mirrored repeat behind the world, and the GPU uses a textured cylindrical background. The original horizon silhouettes remain a fallback.
- Original Blender volume cloud with noise density and soft shading. Existing weather and moving cloud grid remain intact.
- Two generated terrain materials: neutral microdetail and colored meadow/soil. World-space biome colors blend with altitude and slope; near CPU terrain uses texture overlays, GPU terrain receives bump detail at higher quality.
- Detail distribution, foliage clustering and contact shadows, CPU boat wakes, adaptive texture and geometry cost, fewer river strips at the lowest tier. No new third-party dependencies in the game and no new sound or copyrighted external art.
- Editable .blend sources and reproducible background Blender Python scripts. Followed Blender Skills vegetation, lighting, materials, texture-workflow, LOD-pipeline, environment-artist, rendering and QA review. Blender 4.3.2/bpy used; Blender MCP was not exposed.

## Verification

- All Node syntax checks, original three simulation smoke tests, GLB import validation, streaming, quality governor, async texture swap and new biome/foliage geometry tests pass. See [test results](test-results-v2.json).
- Actual native Canvas2D raster output using the game's software renderer and original Three.js camera math: [before/after at an identical deterministic flight state](canvas-before-after.webp) and [portrait-size raster preview](canvas-mobile-preview.webp). These are offline renderer captures, not fabricated concept art or screenshots from a physical phone.
- Run the optional renderer test with `node tests/render-canvas.cjs . docs/canvas-review.png` (requires @napi-rs/canvas). Add `--mobile --quality=0` for low-tier portrait resolution. Measured five-frame median CPU render times are in [benchmarks](canvas-render-benchmarks.json). This local off-browser test has different performance characteristics from a mobile browser. It is not a real-device FPS benchmark; the medium-quality CPU path is slower than 60fps, and the governor can select lower resolution/quality.
- The previous live GitHub Pages test was limited to Canvas because the cloud browser has WebGL disabled. The new GPU terrain shader, reflections and material lighting still need real-device testing. Do not equate this update with GTA VI or claim AAA production/runtime fidelity. The large open world is procedural; these are original graphics improvements, not a reconstruction of another game.

## Regenerate

1. `blender -b blender/river-assets.blend --python blender/generate_environment.py`
2. `blender -b --factory-startup --python blender/generate_mountains.py`
3. `blender -b --factory-startup --python blender/generate_ground_tile.py`
4. `python3 tools/pack_environment.py` (Pillow + NumPy, to compress and crop)
5. `python3 tools/build.py` and `node tests/check.mjs`

GitHub Pages serves the self-contained index.html from main. The remaining WebGL verification must occur on a device with working hardware acceleration.
