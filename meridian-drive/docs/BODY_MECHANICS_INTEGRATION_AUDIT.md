# BODY MECHANICS — Integration Audit (Phase 0)

Date: 2026-12-19 · Status: complete, no game code changed during audit.

## 1. Existing architecture (verified by inspection)

| Item | Finding |
|---|---|
| Project root | `/Users/m.lokesh/Gymgameblender/meridian-drive` (served dir; shell cwd is a different mount — always use absolute paths) |
| Startup | `python3 -m http.server 8765 --bind 127.0.0.1` (pid 75225, cwd = project root) → `http://127.0.0.1:8765/` |
| Build step | None. Static ES modules + importmap (`three` → `vendor/package/build/three.module.js`, `three/addons/` → `vendor/package/examples/jsm/`) |
| Language/framework | Vanilla JavaScript (ES modules), no framework, no bundler, no `package.json` in project |
| Renderer | Three.js r180 (vendored, MIT — `LICENSE-three.txt`), `WebGLRenderer`, ACES filmic tone mapping, PCFSoft shadows |
| World | `src/atlas.js`: 1 unit = 1 m, north = −Z, east = +X. Heightfield terrain (5 m grid), procedural city grid (avenues every 120 m, streets every 128 m), main bend road, outer roads at x≈±780, 7 fast-travel depots |
| Scene modules | `ground.js` (terrain/roads/pavement), `architecture.js` (batched procedural buildings + custom facade shader + district reflection probe), `streets.js`, `flora.js`, `traffic.js` (AI cars), `bmw.js` (GLTF BMW M8 + cockpit/gauges), `climate.js` (sky/weather/HDR probe), `sky.js`, `exhaust.js`, `brakes.js`, `wake.js`, `prime.js`, `finish.js` (post/blur compose) |
| Player controller | `src/control.js` — **first-person only**. `walk{x,z,yaw,pitch,speed,bob}`, camera at walk position +1.623 m + bob lift. No character mesh, no jump, no third-person mode |
| Vehicle | `src/drive.js` arcade step + `control.drive/pose`; F enters/exits (must be stopped, needs clear space); chase cam + cockpit cam (C), wheel zoom |
| Camera | FPS walk camera; driving chase/cockpit cameras with boom collision against `W.blocked` |
| Collision | Analytic, no physics engine: `atlas.spatial()` hash of OBBs `block(x,z,w,d,yaw,h)`; `W.blocked(x,z,r,y)`; walk step rejects moves with floor-height delta ≥0.4 m or blocked; `W.floor(x,z)` = terrain height (+0.128 city sidewalk) |
| Animation | None for humans (there is no human). Vehicle wheels/steer only. `GLTFLoader` used only for BMW; `HDRLoader` for skies |
| Lighting | Directional sun + hemisphere fill (`climate.js`), HDR environment, cube probe sampled near car (`makeProbe`) |
| Materials/textures | `MeshStandardMaterial`, Poly Haven CC0 textures in `assets/env/`, facade atlas `assets/architecture/facades.png` |
| Audio | `src/sound.js` `Soundscape`: WebAudio, fully synthesized (engine worklet, wind, rain, cues `enter/exit/bump`); volume setting |
| UI | `src/ui.js` DOM HUD/menus (intro, Map, Weather, Settings, Controls), `src/touch.js` DOM touch pad mapped onto game keys, `src/mouse.js` pointer lock |
| Save | `localStorage['meridian1']` — settings only (weather, quality, blur, volume, ev, sensitivity, showFps) |
| Tests | No tests inside project (`tools/` contains only `Meridian.ico`; `game.js` qa hook imports missing `../tools/qa.js`). External Playwright QA from the English-translation pass exists in temp dir and is reused/extended |

## 2. Existing functionality (regression surface)

Intro menu (Start Driving / Walk on Foot), fast travel to 7 depots, 6 weathers, quality tiers, driving (nitro, handbrake drift, reverse), walking (sprint), camera modes, headlights, map (M), weather (P), find-car (R), hide HUD (H), pause (Esc), settings (brightness/sensitivity/blur/volume/FPS/fullscreen), mobile touch pad, traffic AI, credits page.

## 3. Source locations

Entry `index.html` → `src/game.js:start(qa)` wires all modules. Shared edits must be minimal and additive; new code lives in new modules (`src/gym.js`, `src/people.js`, `src/gymui.js` planned).

## 4. Integration opportunities

- `game.js` already calls `create*` factories per system → add `createGym(scene, world, car)` same pattern.
- `W.block()` registers wall collision OBBs; enterable building = thin wall OBBs with door gaps, not one solid block.
- `W.floor`/`W.land` are plain properties on the world object → gym module wraps them (interior floors, gravel lot) without editing `atlas.js` core logic.
- `depots` array feeds Map UI + fast travel automatically → adding a Body Mechanics depot on the main road near the gym gives discoverable travel with ~2 lines in `atlas.js`.
- UI `data-act` command pattern + DOM panels → gym dialogue/equipment menus reuse `hud` patterns via a small gym UI overlay module (no second frontend).
- Touch pad sends synthetic key codes → gym interactions bound to existing keys (E interact? — E is currently unused; F is vehicle seat) work on mobile via one added touch button.
- Audio `cue()` pattern → new synthesized gym cues (door, plates, treadmill) additive.

## 5. Required extensions

1. Gym building exterior + enterable interior (lobby, reception, stairs, upper gym floor, mirrors, lighting).
2. Gym equipment models + exercise state machines (approach → align → exercise reps → exit).
3. Human character system: rigged avatar(s) with idle/walk/run + procedural exercise posing; player third-person follow camera (toggle, default FPS preserved); NPCs with state machines (receptionist, trainers, members).
4. Dialogue/interaction UI in existing style.
5. Collision/floor overrides for multi-level interior + stairs.
6. Assets: humanoid GLB(s) with verified license (browser-acquired, see `BODY_MECHANICS_ASSET_CREDITS.md`).

## 6. Technical risks

- **No human rig exists** — character quality is the largest unknown; depends on downloadable licensed GLB + available animation clips.
- **First-person camera** — exercises need third-person framing; must not break existing FPS/chase/cockpit behaviour.
- **Multi-level floor** — `W.floor` is single-valued per (x,z); stairs must be modelled as height function over stair rectangles; floor-delta walk rule (<0.4 m per 120 Hz substep) permits treaded stairs.
- **Custom shaders** (`architecture.js`, `finish.js`) — new meshes must use standard materials; avoid touching shared shader chunks.
- **Probe/reflection sampling hides named objects** — gym interior meshes should be named to avoid accidental hiding cost; interior lit mainly by its own lights (no shadow-casting interior sun dependency).
- **Performance** — interior adds draw calls; keep equipment/NPC counts bounded, reuse geometries/materials, no per-frame allocation in hot loops.

## 7. Asset requirements

Humanoid character GLB with walk/run/idle (+ sit if available), permissive license (CC0/CC-BY/MIT), ≤ ~15 MB. Equipment/building built procedurally in code (Three.js geometries composed into detailed assemblies — frames, pads, plates, cables, screens) with PBR standard materials and existing Poly Haven textures where suitable. No failed previous Body Mechanics/Blender project assets are used (verified: none present in this project).

## 8. Performance constraints

Quality tiers already cap pixel ratio/shadow cost. Gym must remain visible/usable at Low; NPC update staggered (not every frame for far agents); target: zero console errors and zero failed requests in QA; FPS measured headless + reported honestly (headless ≠ desktop GPU).

## 9. Rollback

- Pre-gym checkpoint: `meridian_pre_gym.tar.gz` + `pre_gym_sha256.txt` in the OpenCode temp QA dir (51 MB tar of project; hashes for src/html/css).
- Gym module is additive: rollback = remove `src/gym*.js`/`src/people.js`, revert the `game.js` wiring lines and the `atlas.js` depot/spot lines (each documented in `BODY_MECHANICS_PROGRESS.md`), restore from tar if needed. Server and port 8765 unchanged throughout.
- No other user projects in the workspace are touched.

## 10. Baseline (pre-gym, English build)

- Server 200 on `/` and `/credits.html`; Cyrillic scan 0 hits.
- Headless Playwright QA (1280×720, swiftshader): load-to-menu ≈14.5 s, 0 console/page errors, 0 failed requests; screenshots `desktop-intro/weather/map/settings/controls/walk/drive/nitro/pause`, mobile equivalents, credits — preserved in temp QA dir, copied into `docs/baseline/` references in progress log.
