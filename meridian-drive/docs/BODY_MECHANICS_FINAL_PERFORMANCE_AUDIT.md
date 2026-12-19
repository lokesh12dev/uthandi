# BODY MECHANICS — Final Performance Audit

Measured 2026-12-19, headless Chromium (SwiftShader, software GL) — a floor, not desktop-GPU numbers. Same harness before/after fixes showed no regression.

| Scenario | Headless FPS (3 s rAF count) | Renderer memory (geometries/textures) |
|---|---|---|
| Original world (farm walk) | 21 | 2215 / 64 |
| Gym exterior from road | 21 | 2783 / 98 (people loaded) |
| Hall, NPCs visible + exercising | 23 | 2783 / 98 |
| Hall, NPCs hidden | 24 | 2783 / 98 |
| Hall after fixes (final QA) | 21 | — |

Notes:
- `renderer.info.render.calls` sampled post-reset (1) is not meaningful in this harness; geometry/texture counts are cumulative and show the gym+cast cost: +568 geometries, +34 textures over base world. Dumbbell rack is a single InstancedMesh; equipment reuses shared materials/geometries.
- NPC visibility toggles change headless FPS by ~1 — NPC/markup cost is negligible vs world rendering; exercise posing is ≤3 persons × analytic IK.
- Load: intro menu 6.7 s headless (final run). People GLBs (~24 MB total, local server) load lazily on first gym approach only; never fetched for non-gym sessions.
- Interior lights: 6 point lights, no shadow casting; sun shadow (existing system) shades interior via roof/wall shadows.
- Mobile: touch emulation run passed with same systems; quality tiers (Low/High/Ultra) unchanged and apply to gym scene identically.

Real-hardware target (≈60 FPS desktop GPU) is plausible given the negligible measured delta in-hall, but is **not claimed as measured** — verify with the in-game FPS counter (Settings → Show FPS) on the target machine.
