# Blender graphics upgrade — engineering record

## Source recovery

Remote was empty when fetched. Restored the original River-Glide-3D.html from the owner's previously saved self-contained export, unpacking its 27 original JS modules and 16 original assets. The first commit preserves that exact HTML byte-for-byte before our graphics changes. Three.js is r180. Single-player gameplay modules (engine, flight, passes, targeting, campaign, audio, input, cockpit and software renderer) are unchanged.

## Skills and production pipeline

Blender Skills repository: https://github.com/arjun988/blender-skills (MIT). Relevant SKILL.md and reference files were inspected and used as a production workflow:
* blender-director / vehicle-artist / hard-surface: silhouette and scale first, modular separated systems; PBR and beveled highlights.
* vegetation-artist / environment-artist / geometry-nodes: deterministic canopy LODs, repeatable modular houses, reusable Geometry Nodes scatter sample in .blend; engine performs runtime instanced placement.
* asset-optimization / export-pipeline: measured evaluated triangles and bounds, material batching, GLB export with +Y up, originals retained.
* lookdev: neutral studio/rim-light asset render, checked visually.
Blender 4.3.2 headless was available and used with bpy. The Blender MCP namespace was not exposed; no unnecessary server/add-on was installed. Generation scripts are committed and repeatable.

Production constraints: aircraft <=14k tris, boat <=8k, pine LODs <=140/80/30, house <=2k. Actual counts and bytes are in asset-audit.json. GLB primitive transforms are baked into material batches on import; GLB cache is shared across instances and protected from tile disposal. Original procedural models remain fallback if a GLB cannot be loaded. GLBs use solid PBR colors, so UV textures or KTX2 are not required for these assets.

## Verification

Run `node tests/check.mjs` to verify every module parses, actual Three.js imports, finite positions/normals, index ranges, asset bounds, foliage LOD budgets, material reuse, simulation progress in all three modes, low-tier world streaming and unload, and adaptive quality down/up and pressure cap.

Asset-only Blender render: [aircraft review](aircraft-blender-review.png). This is a genuine studio render, **not an in-game screenshot**.

Low texture tiers use eight 512×512 images rather than eight 1024×1024 images: 75% fewer texels (excluding other game textures). Low-tier open-world active tile target decreases from 49 to 25 (49% fewer). These are measured dimensions and counts, not an FPS or memory benchmark.

Real browser/physical mobile/WebGL performance and before/after in-game screenshots remain unverified in this environment: Chromium executable missing, Playwright browser download returned HTTP 403, and cloud-browser localhost preview could not connect. A software/headless GPU test is not a substitute for testing the user's actual hardware. The asset-only preview and Node smoke tests do not establish 60 FPS. Test on desktop Chrome/Firefox and Android/iOS Safari before calling this AAA/final. Existing multiplayer is disabled in the standalone source; no new multiplayer server or network features were implemented.

Blender Skills inspected commit: 7b6c2b12b00c9774d4e504f785db32ce9761f250
