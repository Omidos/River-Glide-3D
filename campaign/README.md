# Brightwater — connected campaign playtest

A complete first playable story arc in the River Glide 3D world, using the exact Canyon Flight terrain, water and bridge modules from the approved original preview and the same original aircraft GLB. The classic 12-level campaign is preserved with its existing saved data and controls.

## Play

Open `index.html` in a WebGL2-capable modern browser. It is self-contained, including Three.js, original model assets and the credited existing jet sound; no network, server or installation is required. English is the default and Swedish follows the existing River Glide language preference. A separate local checkpoint stores progress in this campaign. The public entry is `https://omidos.github.io/River-Glide-3D/campaign/`.

- **A/D or arrows**: steer; **W/S or up/down**: altitude.
- **Shift**: faster; **X / Ctrl**: slower. **Space**: arcade pulse. **Q**: turn around.
- **F** toggles unrestricted heading in the open base and ocean zones; the canyon retains its guided corridor. **E**: peaceful signal when the mission calls for it. **Esc**: pause.
- On a touchscreen use the joystick and action buttons. The SFX button mutes both engine sounds and original radio beeps.

## Story and mission variation

1. Take off from Brightwater and clear the Canyon training gates.
2. Turn back, land, taxi and receive a new briefing without loading another map.
3. Protect the base across two waves of fictional arcade intruders, including aircraft and helicopter models.
4. Protect a crew marked by green smoke: flying, water and ground objects, then remain close while rescue arrives.
5. Follow the river into open ocean and rendezvous with the tanker.
6. Escort an evacuation transport to the coast. Losing contact can fail the chapter.
7. Identify and signal an unknown aircraft without firing.
8. Land on the carrier and finish the story.

The chapters share a continuous map and story; they are not eight unrelated resets. Canyon terrain and bridges are preserved, with terrain transitions, an airfield and open sea using the same proven water shader. Generic arcade visuals and controls are designed for fiction, not realistic weapon or military system training.

## Build and verification

```sh
python3 campaign/build.py
node tests/check.mjs
# With Playwright and a compatible Chromium available:
python3 campaign/tests/verify_campaign.py
```

The current build was exercised in Chromium software WebGL2. An instrumented temporary copy ran through all eight chapters using simulated player controls without modifying mission progress directly; no JavaScript or render errors. The test copy is not part of the production artifact. The production entry was exercised from the original homepage on desktop and a landscape touch-emulated device, including launch, steering, pause/resume, sound toggle and EN/SV selection. The original source regression suite remains passing. This is a new **playtest release**, not a claim of flawless physical mobile performance or AAA quality. Actual enjoyment, difficulty balance, and physical-device performance still require human playtesting. The map is a connected flight corridor with free turning in open areas rather than an unrestricted world simulation.

The original approved Canyon Flight `landscape.js` and `water-bridges.js` have not been edited. Three.js and the aircraft/boat models are reused from the author's repository. Audio credits and license text are retained in the HTML and `../assets/CREDITS.txt`.
