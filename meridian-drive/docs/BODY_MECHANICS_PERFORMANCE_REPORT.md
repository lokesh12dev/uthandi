# BODY MECHANICS — Performance Report

Measured 2026-12-19, headless Chromium SwiftShader on this Mac (software GL — indicative floor, not desktop-GPU numbers). No lag-free claim is made for real hardware without measurement there.

| Metric | Value | Notes |
|---|---|---|
| Load to intro menu (desktop, headless) | 6.7 s (final run) / 14.5 s (first English-build run) | Includes ~56 MB existing assets + lazy people GLBs (loaded only on gym approach: 8 × ~3 MB) |
| Hall FPS (headless SwiftShader, rAF count over 3 s) | 18 FPS | Software renderer; in-game counter showed 15–25 FPS in hall screenshots |
| Pre-expansion headless FPS (same harness) | ~21–26 FPS outdoor | Gym interior adds ~150 draw groups + 8 skinned characters; outdoor unaffected (gym is one site, frustum-culled by three.js) |
| Console/page errors, failed requests | 0 / 0 | Final QA run |
| Draw calls (gym interior) | Bounded by design: shared materials, instanced dumbbell rack (1 draw call for 22 dumbbells), merged plate stacks; equipment ~10–20 meshes per station | Not directly measurable headless (renderer.info not exposed); counted from construction code |
| Shadow cost | Interior point lights cast no shadows; sun shadow map unchanged (existing 3072² desktop) | Roof/walls cast shadows so interior is sun-shaded correctly |
| NPC update cost | 7 NPCs, waypoint steering + timers only; IK posing only for exercising persons (≤3 simultaneous typical) | No per-frame allocation in NPC hot path beyond small temp vectors in pose functions |

Optimisations applied: people GLBs lazy-loaded on first gym approach (never loaded for players who don't visit); dumbbell rack instanced; station props (dumbbells) re-used, not recreated; mirror uses envmap (no extra render pass); quality tiers unchanged (Low caps pixel ratio/shadow cost for the whole scene incl. gym).

Recommendation for real-hardware verification: open `http://127.0.0.1:8765/`, enable Show FPS in Settings, fast-travel to Body Mechanics (Map → 08), and read the counter on the gym floor at each quality tier.
