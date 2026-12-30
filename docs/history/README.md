# River Glide 3D – development history

[Play the current game](https://omidos.github.io/River-Glide-3D/) · [Source repository](../../README.md) · [Play Tabcade](https://playtabcade.com/game/river-glide-3d)

This is the project's living development timeline: how an Atari-inspired top-down 2D experiment grew into a 3D browser flight game. It documents actual milestones, recovered screenshots, and confirmed contributions. It is not a new game release.

## From 2D to 3D

The first prototype was a small JavaScript/Canvas river game in September 2025, inspired by **River Raid**. It had basic top-down movement, and early iterations were far from reliable: the plane and river could disappear. The idea of a moving background and depth led to a more immersive direction. The original 2025 screenshot has not yet been recovered.

In December 2026 development moved to **Three.js**, with a camera behind the plane. The preserved first 3D deployment shows a simple low-poly river valley, terrain, trees, a HUD and a Swedish start menu.

![First preserved 3D start screen, 17 December 2026](early-3d/version-01.jpg)

*Original saved deployment screenshot, version 1 (17 Dec 2026). It shows the start screen, not proof of a historical gameplay test.*

### Before the GitHub repository: 12 recovered screenshots

Between 17 and 20 December, the start screen, water, landscape, camera composition and menu evolved. The screenshots below are actual saved development images, not newly generated illustrations.

| Version 5 · 19 Dec | Version 11 · 20 Dec | Version 12 · 20 Dec |
|---|---|---|
| ![Version 5](early-3d/version-05.jpg) | ![Version 11](early-3d/version-11.jpg) | ![Version 12](early-3d/version-12.jpg) |

![Contact sheet of all twelve archived screenshots](early-3d/contact-sheet.jpg)

*Contact sheet assembled from twelve original captures. Publication dates are UTC, and the original files are linked individually.*

| Version | Saved deployment (UTC) | Original image |
|---|---|---|
| 1 | 2026-12-17 15:43:34 | [Original 01](early-3d/version-01.jpg) |
| 2 | 2026-12-17 16:01:10 | [Original 02](early-3d/version-02.jpg) |
| 3 | 2026-12-17 16:04:26 | [Original 03](early-3d/version-03.jpg) |
| 4 | 2026-12-17 16:21:18 | [Original 04](early-3d/version-04.jpg) |
| 5 | 2026-12-19 22:55:23 | [Original 05](early-3d/version-05.jpg) |
| 6 | 2026-12-20 00:39:05 | [Original 06](early-3d/version-06.jpg) |
| 7 | 2026-12-20 00:58:25 | [Original 07](early-3d/version-07.jpg) |
| 8 | 2026-12-20 01:06:01 | [Original 08](early-3d/version-08.jpg) |
| 9 | 2026-12-20 01:21:40 | [Original 09](early-3d/version-09.jpg) |
| 10 | 2026-12-20 09:21:26 | [Original 10](early-3d/version-10.jpg) |
| 11 | 2026-12-20 09:33:53 | [Original 11](early-3d/version-11.jpg) |
| 12 | 2026-12-20 11:41:11 | [Original 12](early-3d/version-12.jpg) |

## The GitHub era

The web game was restored from a standalone HTML export in GitHub on 24 December. From there, the public commit history provides a reproducible record of the changes.

| Date | Milestone | Public evidence |
|---|---|---|
| 24 Dec | Standalone game code restored to GitHub | [f05c9e3](https://github.com/Omidos/River-Glide-3D/commit/f05c9e3) |
| 24 Dec | Original Blender models exported as GLB; adaptive rendering | [505734a](https://github.com/Omidos/River-Glide-3D/commit/505734a) |
| 24 Dec | Landscape and foliage pass, improved bridges and flight animation | [5cc021b](https://github.com/Omidos/River-Glide-3D/commit/5cc021b), [a07086e](https://github.com/Omidos/River-Glide-3D/commit/a07086e) |
| 24 Dec | Six distinct regional worlds and more detailed aircraft | [5de98c2](https://github.com/Omidos/River-Glide-3D/commit/5de98c2) |
| 24 Dec | Rechargeable afterburner, rocket action and mobile control improvements | [df35dbd](https://github.com/Omidos/River-Glide-3D/commit/df35dbd) |
| 25 Dec | Campaign with 12 missions, progression and landing/refuelling stages | [3b39ddd](https://github.com/Omidos/River-Glide-3D/commit/3b39ddd) |
| 26 Dec | Separate native Linux preview using Godot 4 | [2eb7f12](https://github.com/Omidos/River-Glide-3D/commit/2eb7f12) |
| 28–29 Dec | The old intro was discarded in favour of opening directly in the actual game world; later English-first, tap-to-fly onboarding | [7daebfb](https://github.com/Omidos/River-Glide-3D/commit/7daebfb), [07175dd](https://github.com/Omidos/River-Glide-3D/commit/07175dd), [3fea947](https://github.com/Omidos/River-Glide-3D/commit/3fea947) |
| 30 Dec | Tabcade ownership verification | [d93aae8](https://github.com/Omidos/River-Glide-3D/commit/d93aae8) |

### Genuine historical imagery

| Early graphics upgrade | Aircraft model review |
|---|---|
| ![Original before and after visuals](git-era/canvas-before-after.webp) | ![Original Blender model review](git-era/aircraft-blender-review.png) |
| Original QA, 5cc021b; Canvas fallback | Original Blender review, 505734a |

| Bridges and turning | Aircraft details |
|---|---|
| ![Bridge and turning improvements](git-era/canvas-v3-turn.webp) | ![Aircraft before and after](git-era/canvas-v4-aircraft.webp) |
| Original QA, a07086e; Canvas fallback | Original QA, 5de98c2; Canvas fallback |

![Original comparison of six regions](git-era/canvas-v4-six-regions.webp)

*Six distinct regions, original QA screenshot from 5de98c2 (Canvas fallback).*

<img src="git-era/canvas-v5-boost.webp" alt="Historical mobile control and boost test from df35dbd" width="300">

*Original mobile QA image from df35dbd. This evidence does not establish performance on physical hardware.*

### Additional Git archive images and Claude's historical audit

Claude independently reviewed the Git history and recovered older historical assets that had been removed from the current source tree. The following five images complete the 11-image Git-era set. Each is the original Git blob from 24 December 2026.

| Historical image | Source commit |
|---|---|
| [Mobile preview](git-era/canvas-mobile-preview.webp) | [5cc021b](https://github.com/Omidos/River-Glide-3D/commit/5cc021b) |
| [Bridge comparison](git-era/canvas-v3-before-after.webp) | [a07086e](https://github.com/Omidos/River-Glide-3D/commit/a07086e) |
| [Bridge detail](git-era/canvas-v3-bridge.webp) | [a07086e](https://github.com/Omidos/River-Glide-3D/commit/a07086e) |
| [Mobile preview after bridge update](git-era/canvas-v3-mobile.webp) | [a07086e](https://github.com/Omidos/River-Glide-3D/commit/a07086e) |
| [Six original river-region comparisons](git-era/canvas-v4-river-regions.webp) | [5de98c2](https://github.com/Omidos/River-Glide-3D/commit/5de98c2) |

![Early bridge improvement comparison](git-era/canvas-v3-before-after.webp)

*Historical project QA image from a07086e, Canvas fallback.*

Claude reported recovering 44 historical file revisions, including the 11 images, earlier intro source, documentation and tests. His contribution here is historical source review and recovery, not an asserted earlier development role. No prior code contribution by Claude was established. The Blender review image above preserves the original pixels; nonessential embedded metadata was removed before archiving it in this folder.

## Omid's mobile playtests: the city, the Alps and the sky bug

These four original gameplay screenshots were supplied by Omid on 30 December 2026. Their exact capture dates and build numbers are not independently established. They document the actual mobile UI and what the game looked like during testing, including imperfections.

| Neonintercept at low altitude | Neonintercept over the city |
|---|---|
| ![Mobile playtest above city rooftops](mobile-tests/neonintercept-low-altitude.jpg) | ![Mobile playtest looking towards city skyline](mobile-tests/neonintercept-city.jpg) |
| The HUD displays 60 FPS. | The HUD displays 33 FPS. |

| Matterhorn round | Pacific escort sky-colour bug |
|---|---|
| ![Mobile playtest in the alpine region](mobile-tests/matterhorn-round.jpg) | ![Original screenshot of the green and blue sky rendering bug](mobile-tests/pacific-sky-colour-bug.jpg) |
| Alpine peaks, snow and mobile HUD; display reads 50 FPS. | The sunset sky contains conspicuous neon-green and blue patches. This is a genuine historical rendering problem, not an intended visual effect. |

The sky was another difficult part of development. The public Git history records two targeted fixes, [01f645f](https://github.com/Omidos/River-Glide-3D/commit/01f645f) (restricting aurora effects to night and synchronising the background) and [981f275](https://github.com/Omidos/River-Glide-3D/commit/981f275) (correcting the sunset colour handling in the film layer). The screenshots' frame-rate counters are single captured readings, not a reproducible benchmark; the exact relationship between the supplied images and the commits is unverified.

## What mattered most

- Turning a flat top-down concept into a convincing behind-the-plane flight experience.
- Making water, terrain, bridges, aircraft and camera movement feel coherent.
- Iterating on an introduction, then removing it in favour of an immediate playable opening.
- Preserving responsive controls on mobile and making the campaign accessible.
- Keeping the browser version playable independently of the separate Godot experiment.

## Technology and collaboration

- JavaScript/Canvas for the early prototype.
- Three.js and WebGL for 3D browser gameplay, with a Canvas fallback.
- Blender for original 3D modelling and GLB assets.
- Git and GitHub Pages for version history and hosting.
- Godot 4 for the separate native experiment.

Omid directed the concept, visual choices and testing feedback; AI assistants supported development and iteration. **Individual AI contributions are being documented and verified**. Do not assign work to a named assistant solely on the basis of memory or a proposal.

### Gemini's prototype report (implementation not yet independently verified)

Gemini contributed a retrospective describing a modular browser-game prototype, a transition from a multi-file Node.js development environment to a consolidated preview, GLSL water and sky shaders, procedural audio, a green tactical HUD and the goal of PWA compatibility. The report names Three.js, TypeScript, Vite, WebGPU/WebGL2 and Rapier 3D as an intended or reported prototype stack.

The project also had a historical technical design brief proposing these technologies. This supports that they were considered; it does not establish that each was implemented in a working build. The current public web game is documented as JavaScript/Three.js with WebGL2 and Blender assets, and is delivered as standalone HTML. The separate Godot experiment is documented independently.

**Evidence still needed:** the specific prototype date/version, source files or a runnable export showing its implemented dependencies, and authentic screenshots. No images from this Gemini report have been recovered yet.

### How to add a verified milestone

Contributions to this history are welcome from project participants. Add only factual, project-specific information and screenshots that are approved for public sharing. Include the following:

| Date or version | What actually changed | Contributor and role | Technology | Public source or image | Verification / uncertainty |
|---|---|---|---|---|---|

- Prefer original screenshots; label any image re-rendered from old source as a rerun with the original commit and capture date.
- Separate a design proposal from implementation and actual testing.
- Keep confidential conversations, credentials, personal information and employer data out of this public repository.
- Document gaps rather than inventing missing images or attribution.
- Keep the work documentation-only; coordinate additions so there is one coherent timeline.

## Open historical questions

- Find the original 2D image or preserved prototype from 2025.
- Confirm the individual contributions of the participating AI assistants and add any earlier authentic images.
- Distinguish visual evidence, automated tests and physical-device verification.

The archive is a historical record, not a claim that every original version or rendering mode has been independently tested on every device.
