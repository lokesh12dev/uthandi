# BODY MECHANICS — Progress Log

## Phase 0 — Audit & checkpoint (2026-12-19) ✅

- Inspected live project on port 8765 (pid 75225, cwd `/Users/m.lokesh/Gymgameblender/meridian-drive`): vanilla JS + vendored Three.js r180, no build step, first-person walk + BMW drive, analytic collision (`W.blocked`/`W.floor`), DOM UI.
- Baseline: English build verified (0 Cyrillic, 0 console errors in prior headless QA); screenshots preserved in temp QA dir.
- Checkpoint: `meridian_pre_gym.tar.gz` (51 MB) + `pre_gym_sha256.txt` (27 files) in OpenCode temp dir. Rollback = restore tar or delete additive gym files (see audit §9).
- Git note: workspace git repo does not track `meridian-drive/` (separate served dir) — checkpoint is the tarball; no git mutations made to user work.
- Site selected and verified with live `makeWorld()` data: (40, −280), flat h≈0, empty 70 m radius (see `BODY_MECHANICS_WORLD_LAYOUT.md`).
- Character acquisition via user's browser (Chrome/Drive): Quaternius CC0 Ultimate Modular Men + Women packs; 8 characters staged in `assets/people/` (see `BODY_MECHANICS_ASSET_CREDITS.md`). Mixed/duplicate downloads cleaned; only verified single copies kept.
- **Subagents**: this runtime exposes no parallel subagent tool; work runs sequentially under one writer (file ownership: `gym.js`/`people.js` new files, small documented edits elsewhere). Browser was used directly for asset acquisition as requested.

## Implementation plan (controlled phases)

1. **P1 World shell** — `atlas.js`: Body Mechanics depot + spot zone. `control.js`: busy-freeze hooks + `setWalk`. `game.js`: gym wiring. `src/gym.js`: exterior + interior shell, collision, floor/land wraps, doors, stairs. Verify regression (menu/drive/walk) + exterior/interior screenshots.
2. **P2 People** — `src/people.js`: lazy GLB cast, player avatar + V third-person camera, NPC waypoint locomotion. Verify visually.
3. **P3 Stations & exercises** — equipment assemblies, interaction (E + gym overlay UI in `src/gym.css`), bench press complete first, then remaining stations. Rep counter, start/stop, occupied state.
4. **P4 NPC life** — schedules, receptionist dialogue, trainer spotting, member conversations.
5. **P5 Polish** — gym audio cues (`sound.js` additive cues), touch prompt button, lighting/material tuning.
6. **P6 QA** — extended Playwright run (original regression + gym flow, desktop + mobile), perf numbers, final docs.

## Shared-file edits ledger (each justified + reversible)

- `src/atlas.js` — append one depot; `spot()` gym zone. Reason: map/fast-travel integration.
- `src/control.js` — busy flag gating `tick` movement + camera-freeze branch in `pose`, `setWalk()` export. Reason: exercise sessions must own the player without breaking FPS/drive paths.
- `src/game.js` — import + construct gym, call `gym.update` after `game.pose`. Reason: standard `create*` wiring pattern already used by every system.
- `src/ui.js`, `src/touch.js` — add Controls rows (V/E). Reason: discoverability.
- `src/sound.js` — additive gym cues. Reason: existing cue synth pattern.
- `index.html` — one `<link>` for `gym.css`. Reason: no second frontend.

## Completed phases (2026-12-19)

- **P1 World shell** ✅ exterior (signage/glass/canopy/timber/neighbours), interior lobby+stairs+hall, collision/floor/land/plant wraps, depot 08 + spot zone. Original regression green.
- **P2 People** ✅ 8 CC0 characterslazy-loaded, player avatar + V third-person, NPC idle/locomotion.
- **P3 Stations** ✅ 14 stations (bench, squat, crossover, lat, row, leg press, dumbbell press/row, treadmills ×3, bike, elliptical, mat core, mat stretch), prompt/dialogue/rep HUD, full start→exercise→stop lifecycle.
- **P4 NPC life** ✅ receptionist (typing/wave/dialogue), trainers (wander + spot player), members (independent station rotations, occupancy), conversations.
- **P5 Polish** ✅ gym audio cues (door/plates/rep/check-in/treadmill), touch Finish-set prompt, camera fixes.
- **P6 QA** ✅ final Playwright run: original regression + complete drive→park→enter→stairs→workout→exit flow, desktop + mobile, 0 errors/failed requests. See `BODY_MECHANICS_QA_REPORT.md`, `BODY_MECHANICS_PERFORMANCE_REPORT.md`, `docs/shots/`.

## Known deviations from brief (recorded, not hidden)

- Analytic two-bone IK aiming + planted roots (implemented in `people.js`) instead of a physics IK solver; contact verified visually per station.
- Env-mapped mirror panels instead of planar reflector (addon not vendored).
- Characters are stylized CC0 low-poly (best legitimately downloadable rigged humans found), not photorealistic; no facial animation.
- Player third-person is a toggle (V) + forced in exercises; default FPS preserved for regression safety.
