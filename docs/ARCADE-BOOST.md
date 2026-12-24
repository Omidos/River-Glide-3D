# Arcade speed boost and rocket action

- **B** (hold): afterburner speed bonus, rechargeable energy bar; release to recharge. Mobile: lightning button. Gamepad: RB / R1.
- **R**: separate arcade rocket shot with its own cooldown; original Space / fire action works unchanged. Mobile: rocket icon. Gamepad: X / Square. Arcade health points and existing game targeting are retained; this is fictional game behavior, not a physical weapon simulation.
- The afterburner has layered warm-to-violet exhaust visuals in WebGL and Canvas, a small widened view, and a louder mix of the existing licensed engine recording. No new audio source was imported.
- Both classic river and free-flight modes support the additional actions. Boost depletion, recharge, speed difference, cooldown, ordinary flight, and the original six regions and asset/streaming tests are covered by `node tests/check.mjs`. Actual renderer screenshot: [portrait boost](canvas-v5-boost.webp). Real physical-device GPU performance remains unverified.
