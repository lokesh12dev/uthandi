# BODY MECHANICS — Final Code Audit

Scope: diff vs pre-expansion checkpoint (SHA-256 manifest) + full read of new modules.

## Shared-file changes (complete list, all previously ledgered in PROGRESS)

| File | Change | Justification |
|---|---|---|
| `index.html` | 1 line: `gym.css` link | Styling for gym overlay; no second frontend |
| `src/atlas.js` | Depot `08 Body Mechanics`; `spot()` gym zone | Map/fast-travel integration via existing systems |
| `src/control.js` | `frozen` flag gates `tick` movement + camera branch in `pose`; `setFrozen/setWalk` exports | Exercise sessions own player/camera without touching drive/FPS paths (inactive = byte-equivalent behaviour, regression-verified) |
| `src/game.js` | `registerSite(world)` before flora; `createGym` after controller; `gym.update` after `game.pose`; `gym` on api + `window.meridianApi` debug handle | Standard `create*` wiring used by every existing system |
| `src/ui.js` | 2 Controls rows (V, E) | Discoverability |
| `src/touch.js` | 1 appended touch-help row | Discoverability (sentinel first row `Swipe` unchanged) |
| `src/sound.js` | 5 additive `cue()` branches (plates/rep/checkin/treadmill/door) | Existing synth pattern; unknown cues were no-ops before |
| `style.css`, `credits.html`, all original modules | Unchanged (hash-verified) | — |

New files: `src/gym.js` (1235 lines), `src/people.js` (288), `gym.css`, `assets/people/*.gltf` (8 CC0 files, registry in ASSET_CREDITS).

## Findings

- Event listeners: exactly 3 added (`gym` keydown E/Space, `people` keydown V, prompt click) — all once at construction, no per-frame registration, no leak pattern found. Dialogue buttons rebuilt via `innerHTML=''` per open.
- Async: people loading is a single cached promise (`ensureLoaded` idempotent); failures logged and degraded (FPS-only play continues; prompts still work). Receptionist wave uses one `setTimeout` guarded by `loaded`.
- IK: `aimBone` frame-correct (current segment direction → target), `aimTwoBone` analytic; bone-name normalisation for three.js dot-stripping (`UpperArmL`→`UpperArm.L` aliases) — root cause of the original arm-pose failure, fixed and verified.
- Dead code removed this audit: `restDir` storage, `EX_PROPS`, unused temps, function-property door state.
- Known minor costs (accepted): pose functions allocate a few `Vector3` clones/frame (spine/squat/mat paths); NPC brains are O(7) per frame with early-outs; sessions iteration copies the Map values array per tick (≤4 sessions).
- No circular imports (gym → people/atlas/ground; people → atlas only). No GLSL/shared-shader edits. No changes to save format (`meridian1` untouched; gym state is session-only by design).
- `node --check` passes on all touched files; final browser run: 0 console/page errors, 0 failed requests.

## Rollback

Pre-expansion tarball (51 MB) and pre-audit tarball (56 MB) retained in QA temp dir with SHA-256 manifests. Rollback = restore tar, or delete `gym.js/people.js/gym.css/assets/people` and revert the 7 ledgered one-line edits.
