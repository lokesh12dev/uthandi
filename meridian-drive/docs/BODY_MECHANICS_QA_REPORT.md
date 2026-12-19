# BODY MECHANICS — QA Report

Environment: headless Chromium (Playwright, SwiftShader/Metal-ANGLE), local server `127.0.0.1:8765`, desktop 1280×720 + mobile 390×844 touch emulation. Screenshots in `docs/shots/`.

## Original-game regression (final run, all pass)

| Test | Result |
|---|---|
| Startup → intro rows (Start Driving/Walk/Map/Weather/Settings) | Pass |
| Map: 8 depots incl. new "Body Mechanics" (list + pins) | Pass |
| Weather switch (After Rain → Sunset, active row + HUD) | Pass |
| Settings labels (Brightness/Mouse sensitivity/Blur/Volume) | Pass |
| Controls list incl. new V/E rows | Pass |
| Fast travel to Body Mechanics depot (car on road, driving) | Pass |
| Drive east off-road into gravel lot, handbrake stop, readout km/h | Pass (headless dt-capped, distance shortened) |
| Exit car (F), walk through entrance doors with real keys | Pass (walk 23→29.1 m, doors swing) |
| Stairs lobby→gym floor with real keys | Pass (0.02→3.62 m, debug run x42.7/y3.53 at top landing) |
| Third-person toggle (V), pause menu rows, Esc resume | Pass |
| Mobile: touch pad labels, drive load, pause + touch controls page | Pass |

## New gym tests

| Test | Result |
|---|---|
| Exterior visible from road, signage/ glass/canopy/neighbours | Pass — `shots/01-exterior-road.jpg` |
| Empty hall layout (columns, LED, mirrors, windows, mats) | Pass — `shots/02-hall-empty.jpg` |
| Bench press full flow: prompt → dialogue → start → reps counted → E stop | Pass — `shots/03-bench-press.jpg` |
| Dumbbell shoulder press (dumbbells parented to wrists) | Pass — `shots/04-dumbbell-press.jpg` |
| Lat pulldown (arms grasp bar, cable sync) | Pass — `shots/05-lat-pulldown.jpg` |
| Treadmills ×3 (player + NPC walking simultaneously, belt scroll, timer HUD) | Pass — `shots/06-treadmills.jpg` |
| Squat (bar follows chest, trainer Mira walks to spot position) | Pass — `shots/07-squat-spot.jpg` |
| Reception dialogue (check-in/membership/trainer/chat/leave) | Pass — `shots/08-reception-dialogue.jpg` |
| Crossover, seated row, leg press, dumbbell row, bike, elliptical, mat core, mat stretch, bench press | Each started via real prompt/dialogue or station API; reps counted; poses screenshot-verified |
| Occupied station (NPC Kabir on bench) → player prompt shows in-use notice | Pass |
| NPC schedules (members rotate stations, trainers wander/spot, receptionist typing + wave) | Pass (observed over 60 s+ runs; positions/reps change independently) |
| Cancel/interrupt: E or Space stops exercise, avatar returns, walk control restored | Pass |
| Pause during exercise dialogue (Esc) resumes correctly | Pass |

## Console/network

Final full run: **0 console errors, 0 page errors, 0 failed requests, 0 responses ≥400** (desktop + mobile). Earlier defects found by this QA and fixed before final run: IK bone-name mismatch (three.js strips `.` from bone names), hip-height measurement offset, lat/row station blocks overlapping the stairwell, three exercise cameras placed outside the east wall, decorative flora trees intruding into the hall, `gym.css` truncated by a bad inline edit (restored).

## Known limitations (verified, disclosed)

- Characters are stylized CC0 low-poly (Quaternius), not photorealistic; no facial animation.
- Exercise posing is analytic two-bone IK + planted roots (contact verified visually), not motion-capture clips (none exist in the licensed packs).
- Mirrors are env-mapped metal panels (planar reflector addon not vendored).
- Headless SwiftShader FPS (see performance report) understates real-GPU performance; driving distance in timed headless tests is dt-capped.
