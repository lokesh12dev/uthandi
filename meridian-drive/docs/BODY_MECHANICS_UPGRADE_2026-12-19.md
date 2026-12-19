# Upgrade continuation — 2026-12-19 (takeover from Codex session)

Scope: finish the plan Codex left at the usage limit — indoor perf throttle,
cast expansion, tool rebuild + strike timing, tour framing, mobile HUD —
then the visual-zone pass Codex had not started. Verified against the live
build on http://127.0.0.1:8765/ and `node tests/gym.cjs`.

## Worst defects found (ranked, evidence first)

| # | Sev | Defect | Evidence | Status |
|---|---|---|---|---|
| 1 | P0 | Main cast silently lost every combat animation. `relay-cast.js`/`roster.js`/`CAST` had been synced to studio `.glb` rigs; all seven `.glb` files carry only Idle/Walk/Run/Interact. `Person.play()` falls back to Idle, so punches, kicks, gun, hit reactions and death did nothing visible in the main game. Damage logic (and the old test) still passed. | Clip listing per file, 2026-12-19: `.glb` = 4 clips, `.gltf` = 14 clips | Fixed — main cast back on full-clip `.gltf` rigs (`src/relay-cast.js`) |
| 2 | P0 | `woman.glb` (Sana + Isha in main) walks sideways with arms extended; forward is −90° from +Z and the Walk clip itself is arms-out. Untracked 2.9 MB file was also referenced by the default cast, which would break a fresh clone / portable zip. | Render tiles at rotY 0/±90/180 | Fixed — main + studio cast use working rigs; `woman.glb` gitignored pending a corrected re-export |
| 3 | P0 | 7–33 FPS in earlier mobile-layout Chrome runs; valley/traffic/flora updated every frame indoors and shadows refreshed every 4th frame. | README measurement; `src/game.js` draw loop | Mitigated — scenery throttled to every 6th frame indoors, shadows every 18th, probes skipped inside. Headed-Chrome sample after fix: 52–60 FPS (`#fps` + rAF count). Physical phones still untested |
| 4 | P1 | Cast split-brain: three identical copies of the roster (`roster.js`, `relay-cast.js`, `people.js` CAST) plus a dead `?cast=experimental` branch identical to default. Any one-file edit silently desynced. | `diff` of the three lists | Fixed — `relay-cast.js` is canonical; `roster.js` is a re-export shim; experimental branch removed |
| 5 | P1 | Hits landed on keydown, before the swing reached the target; missed attacks gave no feedback; one noise burst served every action. | `src/chapter.js` attack() | Fixed — damage applies at 41% of the swing (test asserts no damage on keydown), per-tool filtered audio + thump, hit-marker reticle, slide recoil |
| 6 | P1 | Tools were boxes/capsules: rectangular bat, capsule-sole chappal, lens-less torch, floating pistol with a geometric flash and no hand. | Old `equip()` in `chapter.js` | Fixed — rebuilt in `src/props.js` (extruded pistol silhouette with moving slide, serrations, sights, trigger guard; shaped willow bat with grip rings and sticker; curved chappal straps over layered sole; ribbed torch with lens rings) + first-person glove/boot. Verified by isolated renders. Still an original prop: no reference gun was ever specified, so "100% match" to a real model is not claimable |
| 7 | P1 | Seven NPCs repeated short routines, overlapped, shared escape destinations; relay arrow kept pointing at a dead/panicking receptionist; tour could frame empty stations. | Codex audit + `brainTick` | Fixed — +Arun (bike/elliptical), Nila (mat stretch/core), Isha (dumbbell row/press) with own dialogue and palettes (10 NPCs); escape destinations staggered; recovery banner pauses the relay clock when Aisha is down/panicking; tour reframes on the occupied station |
| 8 | P1 | Interiors read as one blank hall: no zone identity, mirrors were bright envmap panels, reception/stairs/exterior forecourt undecorated. | Screenshots | Improved — floor wayfinding decals (CARDIO / STRENGTH / FREE WEIGHTS / STRETCH / CHECK IN), teal cardio wall band, charcoal strength and mirror bands, mirror sheen plane + darker tint, desk front slats + queue stripes, UPSTAIRS sign at the stairwell, forecourt walkway stripes, planters and a bike rack. Mirrors are still not planar reflections |
| 9 | P2 | Mobile HUD covered the scene on short screens; tool wheel showed no selected state or item name on hover. | `gym.css`, wheel code | Fixed — mission bar docks top-centre on short viewports, wheel highlights the equipped item and names the hovered one |
| 10 | P2 | Per-frame `updateMatrixWorld(true)` calls in bone IK and station helpers for statics. | `people.js`, `gym.js` | Fixed — relied on `getWorldPosition`'s own ancestor update; station locals resolved without forcing updates |

## Remaining / not claimable

- Physical-phone frame rate and touch feel (only emulated layouts tested).
- `woman.glb` and the other studio rigs: no combat clips, walk orientation
  uncalibrated. Studio preview (`?cast=studio`) keeps them for artists;
  the main game does not use them.
- Mirrors reflect the environment only (no planar reflector — perf).
- NPC separation: members can still overlap each other; no mount/dismount
  animation per station.
- Exterior neighbours and salon remain scenery; trees are shared meshes.
- Arun/Nila/Isha reuse Rohan/Mira/Sana base rigs (only 7 full-clip glTF
  rigs exist); distinction is palette, height and routine.

## Verification (this pass)

- `node tests/gym.cjs` — passed (movement, cameras, delayed kick damage,
  reset of all 10 NPCs, lift both floors, 15 stations finite + exits).
- Clip inventory for all 14 candidate character files.
- Isolated prop renders (pistol profile/front, bat, chappal, torch).
- Live headed-Chrome screenshots: reception, mirror wall, cardio,
  strength floor, lift/stairs signs; `#fps` 52–60.
