# River Glide 3D – Wild Edition (0.1.0 preview)

An independent, native Linux build of the existing River Glide 3D web game. Not affiliated with or endorsed by Wild OS. This does not replace the Three.js version or its GitHub Pages deployment.

## Build and run

Requires Node.js, Godot 4.8 with matching Linux release export templates, and dpkg-deb (for Debian packaging). From this directory:

```sh
node tools/prepare.mjs
godot --headless --path . --editor --import --quit
godot --path .
# Debian 13 / x86_64 standalone binary + deb:
./tools/build-linux.sh
```

All game data, terrain, models and sound effects are prepared from the parent repository; nothing is fetched by the installed game. The Debian package installs the app, icon and desktop entry. On Debian 13/Wild OS use the Store/local package installer to open the .deb, or `sudo apt install ./river-glide_0.1.0_amd64.deb`. The standalone binary does not need the Godot editor. If necessary use `river-glide --rendering-method gl_compatibility` or set `RIVER_GLIDE_RENDERER=compatibility`.

## Controls

WASD/arrows steer and climb, Shift rolls, B is rechargeable boost, Space/R trigger arcade actions, P/Escape pauses, F11 fullscreen. Standard gamepad: left stick, A/X, bumpers. Swedish and English UI options, adjustable sound, free flight and campaign progress saved locally.

## What is ported

- Six heightfields generated from the existing deterministic terrain functions (including the Alps DEM); 12 existing mission definitions and progression.
- Original Blender GLBs, GPU-instanced scenery, dynamic water, environment lighting, animated control surfaces and wing condensation, recorded jet audio.
- Compact native HUD, flight/altitude controls, rechargeable boost, simplified marked-target objectives, gates, fuel, landing/refuelling and free flight.
- Graphics scale adjusts to observed FPS on supported rendering methods. Compatibility renderer is available.

## Limits / open work

This is a playable development preview of the native port, not feature parity or a claim of AAA graphics. The browser remains the reference. The full intro, detailed enemy behaviour, original scoring/landing grades, weather, procedural landmark placement, detailed cities, water physics, and seamless terrain streaming are not yet ported. Touch and multiplayer are not included. Native graphical and audio quality, GPU FPS and physical gamepad behaviour require testing on the target machine. Automatic smoke tests exercise flight/boost, mission transitions, objective actions and landing/refuel for all 12 stages in the Godot process.

The draft Flatpak manifest is solely for local testing, and is not submitted or verified against Flathub. Before public distribution, the owner must select a license for the original game code, review all third-party asset licenses, supply real screenshots/metadata and validate the package on Wild OS. The project already records asset attribution in assets/CREDITS.txt; the Godot license and copyright notices accompany the build. No use of Wild OS branding or claim of official endorsement.
