# BODY MECHANICS — Final Defect Register

Independent audit 2026-12-19 (fresh screenshots, runtime probes, 3× 60 s NPC watches, code diff vs pre-gym checkpoint). Severity: P0 critical · P1 high · P2 medium · P3 low. Status after fixes + retest.

| ID | Location | Defect | Sev | Fix applied | Status |
|---|---|---|---|---|---|
| D01 | Treadmill/bike/elliptical approaches | Approach points were east of the east wall (outside building): NPCs could never reach them (Rohan frozen at spawn 60 s), player prompt unreachable from inside | P1 | Approach/exit locals moved to hall side of machines (`src/gym.js` station defs) | Fixed — prompt + NPC treadmill verified |
| D02 | NPC movement inside equipment blocks | NPCs spawning/ending exercise inside a station collision block could never step out (destination always "blocked") | P1 | Movement allowed when current position already inside a block; Rohan spawn moved off deck | Fixed — NPC watches clean |
| D03 | Stairwell railing | Rail collision (x34–43) sealed the stair exit — NPCs (and route logic) could not leave the landing southward | P1 | Rail shortened to x34–41.5 (visual + collision), crossover block depth 1.8→1.4 m | Fixed — Vikram lobby→stairs→crossover verified |
| D04 | Flora around building | Scatter-tree canopy cards crossed walls into the hall (visible over columns/racks) | P1 | `W.plant` exclusion widened to precinct rect x14–66, z−306…−254 in `registerSite` | Fixed — hall shots clean (`shots/09`) |
| D05 | NPC exercise end | Members finished sets standing on the bench/machine (observed Kabir on bench over player) | P1 | On session end NPCs walk to station exit point first; start only marks `exercise` state on success | Fixed |
| D06 | Exercise start/stop | Player avatar teleported between walk position and machine root (camera cut masked entry, third-person/exit was a snap) | P1 | 0.7 s entry blend + 0.45 s exit blend (`blendEntry`/`exitingTick`) | Fixed — mid-blend sampled, stop verified |
| D07 | Entry blend (found while fixing D06) | Player entry captured group at world origin (avatar unsynced in FPS mode) → glide from (0,0,0) | P1 | Entry taken from walk transform for the player | Fixed — mid-sample (39.97,3.89,−279) |
| D08 | Trainer Dev | `men-worker` model wears hard hat + hi-vis vest — construction outfit on a gym trainer | P2 | Model swapped to Quaternius CC0 `men-punk` (downloaded via browser, registry updated) | Fixed — see hall shots |
| D09 | Member Sana | `men-adventurer` (beard + backpack) mismatched role/name | P2 | Model swapped to CC0 `women-punk` | Fixed |
| D10 | Lobby benches / Vikram spawn | Spawn point inside bench geometry (standing on seat); benches had no collision | P2 | Spawn moved beside bench; bench blocks registered | Fixed |
| D11 | Lat/row vs stairwell (pre-audit find) | Machine blocks overlapped stair path at ground level, wedging climbers at x36–38 | P1 | Stations relocated to west mezzanine end (previous stage), re-verified this audit: stairs climb clean with real keys | Fixed |
| D12 | Mirror wall | Env-mapped panels read as frosted glass (too bright/washed) | P2 | Tint 0xd7dee2→0x8fa3ad, roughness .05→.04, env intensity 1.6→1.35 | Improved (still envmap, not planar reflections) |
| D13 | Exercise HUD | "Finish set" prompt overlapped station-name status text | P2 | Status moved to bottom 7.5% (`gym.css`) | Fixed |
| D14 | NPC routing desk/stair/crossover corners | Waypoint adjacency to desk block and crossover block wedged walkers (Vikram/Dev static 24–48 s in watches) | P2 | Waypoints rerouted east of desk + south of stair exit; sidestep cap (6 tries) + 4 s watchdog with recovery walk | Fixed — 3 consecutive 60 s watches show continuous independent motion |
| D15 | Bench/mat foot & hand placement | Feet appear crossed/toes-up on bench; mat-core hands spread wider than head | P3 | Foot targets widened/raised; mat hands pulled to ±0.17 m of head | Partial — functional, imperfect silhouette at some angles |
| D16 | Dead code | Unused temps (`_d`,`_m`), `EX_PROPS`, `restDir` storage, function-property door state | P3 | Removed (`people.js ownership` temps, `restDir`, `EX_PROPS`, door state → closure var) | Fixed |
| D17 | NPC↔player | No NPC–player collision (can walk through each other) | P3 | — | Open (documented limitation; furniture/station blocks prevent most overlap) |
| D18 | Characters | Stylized low-poly CC0 faces/hair/skin; no facial animation available in licensed rigs | P3 | — (best legitimately downloadable rigged humans; see asset credits) | Open (documented limitation) |

No P0 defects remain. No crashes, no broken original systems found.

## V2 addendum (user-reported, 2026-12-19)

| ID | Location | Defect | Sev | Fix applied | Status |
|---|---|---|---|---|---|
| D19 | Roadside guardrail at lot | Continuous guardrail across the lot frontage — cars clipped through it to enter | P1 | Guardrail split with driveway gap z−296…−264 (`streets.js`); concrete apron + edge lines + blade sign | Fixed — car drives road→lot in QA |
| D20 | Entrance doors | Doors opened for vehicles; car could drive through glass into lobby | P1 | Doors open for foot traffic only (player on foot / NPCs); closed doors physically block vehicles (`doorOpen01` in `W.blocked`) | Fixed — car stops at doors (24,−280), foot entry verified |
| D21 | Vertical circulation | No lift; stairwell read as a yellow ramp (edge beam), stairs hard to find from entrance | P1 | Glass lift tower built (call/enter/ride both floors, doors, cabin light); stair trim darkened; hanging wayfinding sign + floor arrows; reception desk relocated south to free the lift corridor | Fixed — ride up/down verified (y 0.02↔3.62) |
| D22 | Characters | Requested "GTA-grade realistic humans": ReadyPlayerMe domain dead (DNS verified), Sketchfab downloads need login (unavailable), Blender pipeline down (addon outdated), PLANAR bases are unclothed mannequins with old rigs (downgrade), GTA assets are copyrighted/non-licensable | P2 | No unverifiable assets used. Presentation upgraded instead: caps/headphones/towels per role, better cast mapping (D08/D09) | Partial — documented, no fake claim |
| D23 | Interior colour/detail vs references | Floor too orange, missing reference details (trophy shelf, neon) | P2 | Trophy shelf beside logo, hanging sign, signposted lift, entrance header light + walkway lights | Improved (see shots 11–14) |
