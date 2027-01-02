# River Glide 3D

## [🎮 Spela River Glide 3D direkt – Play now](https://omidos.github.io/River-Glide-3D/)

[![Spela direkt på GitHub Pages](https://img.shields.io/badge/SPELA%20NU-GitHub%20Pages-24834c?style=for-the-badge)](https://omidos.github.io/River-Glide-3D/)

[![Featured on Play Tabcade](https://playtabcade.com/badge/river-glide-3d.svg)](https://playtabcade.com/game/river-glide-3d)

**Web-only:** Play in a modern browser on desktop or mobile. No installation required.

An open-world flying and combat game (English first, Swedish selectable in settings) built with **Three.js (WebGL2)** and **Blender** — designed to look crisp and atmospheric on both mobile devices and laptops with integrated Intel graphics.

## Operation Iris · Ny grafik och nya uppdrag

En färja saknas. Flyg genom tre övningsringar, ta examen och möt luftdrönaren och markroboten i hamnen. Försvara sedan radiotornet och följ spåren efter de saknade hela vägen hem.

**New graphics and new missions.** Follow the missing ferry across twelve chapters with updated water, terrain and reflections. Choose English or Swedish in the game.

| Chapter | Mission |
| --- | --- |
| 1–3 | Flight school, handling exam, harbour battle |
| 4–6 | Base defence, radio triangulation, ice trail photography |
| 7–9 | Canyon run, refuelling, rescue escort |
| 10–12 | Radio delivery, peaceful contact, carrier homecoming |

## What's Inside

- **12-level campaign** (`src/missions.js`): briefing → start → mission → landing / aerial refueling / aircraft carrier landing → debrief & automatic save (`localStorage`).
- **6 distinct regions & real DEM terrain**: Floddalen, Stilla havet, Nattattack (city), Alperna (real Matterhorn/Zermatt DEM via AWS Terrain Tiles, `src/dem-alps.js`), Arktis, and Öknen.
- **Wow opening, no intro film**: the game opens inside the real 3D hero scene — golden Alps, low sweep over the valley, plane crossing the camera with afterburner, title and menu already present; any press settles the sweep.
- **Real landing phase**: runway, markings, approach/edge lights, tower/hangars, marker with name & distance, automatic gear at low altitude, subtle assist when slowing down, and no enemies once objectives are complete.
- **Minimal HUD**: rotating radar top-left with discreet `SPD` / `ALT` right below; full unobstructed sightline in the center.
- **First 20 seconds**: new players tap once and fly — no menu, no briefing wall, three training rings. Returning players get Continue / Restart / Settings / language (English default, Svenska selectable).

## Controls

- **Arrows / WASD**: Steer & altitude
- **Space**: Fire
- **Shift**: Brake
- **B** (hold): Rechargeable afterburner
- **R**: Rocket action
- **P / Esc**: Pause
- Full **touch** (joystick + action buttons) and **gamepad** support.

## Graphics & Performance

- **Cinematic film layer** (`src/film.js`): bloom, vignette, split-toning, animated film grain, subtle edge chromatic aberration, dust motes, sun glow, iridescent Fresnel canopy/water, alpine snowline/strata shading, snow sparkle, cloud shadows, and speed streaks.
- **Auto-graphics / VIRVEL Engine** (`src/quality.js`): detects integrated GPUs, starts at **Hög**, uses continuous **dynamic resolution scaling (55–112%)** inside the tier *before* dropping quality level so effects stay visible across devices.
- **Blender asset pipeline** (`blender/` + `assets/models/`): original `.blend` source files and 13 exported `.glb` models (`aircraft.glb`, hinged `aileron-left/right.glb`, `elevator-left/right.glb`, `boat.glb`, `house.glb`, `iceberg.glb`, `mesa.glb`, `palm.glb`, `pine-high/mid/low.glb`).

## Development & Verification

Open **index.html** in a modern WebGL2-capable browser (with `assets/` alongside it), or build the self-contained bundle with `RG_EMBED=1 python3 tools/build.py`. No Blender, backend, or install is required to play.

```bash
# Rebuild index.html from src/
python3 tools/build.py

# Run syntax, GLB bounds, campaign, DEM, opening & Governor tests
node tests/check.mjs

# Preview locally
python3 -m http.server 8000
```

### Blender Skills

Asset modeling, optimization, PBR materials, and export conventions follow the [arjun988/blender-skills](https://github.com/arjun988/blender-skills) skill pack (`vehicle-artist`, `materials`, `asset-optimization`, `export-pipeline`, `qa-review`).

## Docs & Credits

- [Development history & original screenshots (2025–2026)](docs/history/README.md)

- [VIRVEL Engine](docs/VIRVEL-ENGINE.md)
- [Arcade Boost](docs/ARCADE-BOOST.md)
- [Graphics Upgrades 1–4](docs/GRAPHICS-V4.md)
- [Asset Audit](docs/asset-audit.json) & [Credits](assets/CREDITS.txt)

## Known Limitations

- The recovered standalone export does not include a live multiplayer backend; LAN mode remains disabled.
- Blender MCP interactive GUI is not required or used in browser play; headless Blender CLI is used only at build/asset-generation time.
