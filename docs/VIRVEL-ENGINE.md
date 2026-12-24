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

## Graphics leap + F/A-18 missions (2026-12-24)

Regression found and fixed: `tools/build.py` wrote GLB models as plain
`assets/...` paths, but the sync `model()` loader decodes base64 — `atob()`
threw, so every Blender model (aircraft, hinged ailerons/elevators, houses,
pines, boat) silently fell back to procedural shapes. GLBs are now always
embedded as data URIs (textures/sprites/sounds still load from `assets/`);
a test asserts the embed and the hinged control surfaces.

Tier diagnosis: on integrated GPUs the Governor started at Ultra, crashed
to Bas under load, and Bas switched film/dust/shadows completely off, then
recovered slowly. Now DRS absorbs stress first (55–112%), tier drops only
under sustained stress, recovery is faster, and the film grade, dust and
shadows stay visible on every tier (cheaper bloom/MSAA on low tiers).

Visible leap: stronger sun key + rim light + lower hemisphere fill, deeper
sky/fog/water colour, saturated terrain palette, drifting cloud shadows and
patchiness in the terrain shader, clearcoat physical canopy, env-lit GLB
materials, stronger bloom/saturation/S-curve, closer chase camera, wider
speed FOV and faster cruise presets.

Missions (`src/missions.js`, F/A-18 Interceptor inspiration): briefing at
takeoff, one objective at a time (Intercept, Lågt över vattnet, Eskort,
Stadsloppet, Bossjakt, Hemkomst), HUD progress and bonus points, fed by
existing game events in both modes.

Reference notes: raspberry.luruke.com is one hero object with offline
precomputation (230k-tri LOD0, baked AO/roughness/thickness, object-space +
detail normal maps, SH light-transport transfer textures, 97,784 fuzz
strands, subsurface/sheens, Khronos PBR Neutral). viperoneone.com is a full
F-16/F-35/F/A-18 sim (volumetric takram clouds, shadow caster proxies,
liveries/paint, glass, 12 combat missions, carrier). We take the lessons
that fit an open-world browser game at integrated-GPU cost: baked-style
detail via shaders, cloud shadows, clearcoat/env materials, mission
structure — not their asset budgets.

## Ski the Alps lessons (2026-12-24)

Reference: games.appbrain.com/game/ski — real Alpine terrain rebuilt from
swisstopo 2 m elevation data + OpenStreetMap/OpenSkiData pistes and lifts,
three.js, conditions (golden hour, fog sea, powder, storm, full moon).
The wow is real geography + altitude/slope shading + near-camera speed
particles, not raw polygon count. Taken in, on the existing base:

- Alpine terrain shading (`src/environment-art.js`): rock strata bands on
  steep faces, a snowline that only holds on gentler high ground, and
  valley-floor ambient occlusion — altitude/slope colour like real DEMs.
- Snow sparkle glints in the terrain shader (`src/game.js`).
- Speed streaks (`src/film.js` createSpeedStreaks): one LineSegments draw
  call rushing past the camera, alpha/length from airspeed + boost.
- Hero peak on the far horizon ring (`src/atmosphere.js` ridge()).


## Riktig höjddata: Alperna (Matterhorn)
Region 4 (tidigare Stormen) byggs nu från riktig DEM: AWS Terrain Tiles (terrarium, zoom 11) runt Matterhorn/Zermatt, 160×160 rutnät över ~41×41 km, speglad tiling utan sömmar. Attribution: Mapzen/AWS Terrain Tiles; höjddata från SRTM/GMTED och andra öppna källor (USGS m.fl.). Spawn i dalen söder om Zermatt, Matterhorn som landmärke norrut.

## Kampanj: 12 nivåer (2026-12-25)

Inget fritt val i början. Level för level: briefing → start → uppdrag →
landning / lufttankning / hangarfartygslandning → debrief + nästa briefing.
Autosave i localStorage (`river-glide-3d-campaign-v1`); död = omstart på
samma level. Väder/värld låst per level (ingen plötslig världsväxling).
Landning: för snabbt/vingel/brant sjunkning lågt = krasch; långsam + plant =
diskret hjälp som aldrig annonseras; hjul ut automatiskt på låg höjd.
Klarat uppdrag: egen Top Gun-inspirerad syntmusik (`celebrate()` i
src/audio.js, ingen kopierad melodi) + fyrverkerier. Nivåerna: Floddalen,
Stilla havet (tankning), Nattattack, Alperna DEM/Matterhorn, Arktis, Öknen
Desert Storm, Gryningsräden, Hangarfartyget, Midnight Hammer, Alpräddningen
(tankning), Isfalken, Finalen på hangarfartyget.

## Radar + auto-grafikoptimering (2026-12-25)
Radar längst upp till vänster (svep, fiende-blips, boss röd, flygplats grön
diamant, heading-up), SPD/ALT små under radarn. Auto-grafik: integrerad GPU
detekteras via WEBGL_debug_renderer_info (Intel/Iris/UHD/Adreno/Mali m.fl.)
och startar på Hög i stället för Ultra, klättrar snabbare vid headroom; DRS
finare steg; pixelbudgeter sänkta per tier; skuggkartor mindre + tightare
skuggkamera; film-target UnsignedByte under Ultra (halv bandbredd mot
HalfFloat), MSAA i film-target i stället för canvas-AA.
