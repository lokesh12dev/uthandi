# BODY MECHANICS — Final Gameplay Audit

Continuous sequence driven with real keyboard/UI input (headless Chromium), repeated 3× across QA stages; final run after all fixes:

`Map → 08 Body Mechanics → drive east into lot → park (handbrake) → F exit → walk through doors → reception dialogue → stairs (real W key, lobby→top landing y 0.02→3.62) → machine prompt (E) → dialogue → Start → reps counted → E stop (exit blend) → walk restored → pause/settings/map unaffected`

## Exercise-by-exercise (approach/alignment/grip/reps/exit)

| Station | Approach | Grip/contact | Reps/HUD | Exit | Verdict |
|---|---|---|---|---|---|
| Bench press | Prompt at bench side | Hands track bar (low↔lockout) | Counts, plates cue | Blend to exit point | PASS |
| Squat | Prompt in front of rack | Bar follows chest, hands grip | Counts | Blend | PASS |
| Dumbbell press | Prompt at incline bench | Dumbbells parented to wrists | Counts | Blend | PASS |
| Dumbbell row | Prompt at flat bench | Support hand on bench, dumbbell in rowing hand | Counts | Blend | PASS |
| Cable crossover | Prompt centre | Handles follow hands, cables pulley→hand | Counts | Handles hidden, blend | PASS |
| Lat pulldown | Prompt at seat | Hands reach bar ends through cycle | Counts | Blend | PASS |
| Seated row | Prompt at pad | Handle pulled to torso, cable sync | Counts | Blend | PASS |
| Leg press | Prompt at seat | Feet planted on sled plate, sled travels with phase | Counts | Blend | PASS |
| Treadmill ×3 | Prompt inside hall (D01 fixed) | Walk clip on moving belt, timer HUD | Time display | Blend | PASS |
| Bike / Elliptical | Prompt inside hall | Feet on pedals (crank/ellipse sync), hands to bars | Counts | Blend | PASS |
| Mat core / stretch | Prompt at mats | Supine curl / seated reach cycles | Counts | Blend | PASS (silhouette notes D15) |

Occupied-station behaviour: NPC-using station shows "in use" notice and cannot be double-started (verified with Kabir on bench). Cancel paths: E/Space stop, Esc closes dialogue via pause sync, dialogue Leave/Cancel verified.

## NPC audit (3 × 60 s watches + targeted probes)

- Receptionist: typing pose at desk, faces approaching player, waves on approach (cooldown), full dialogue tree incl. check-in state change. PASS
- Trainers: wander stations, walk to spot position when player starts bench/squat, face player while spotting, dialogue tips. PASS
- Members: independent sequences (Rohan treadmills/mat, Kabir bench/dumbbell press, Sana row/lat, Vikram leg press/crossover), occupancy respected, exit-first routing. PASS after D02/D03/D05/D14 fixes.
- Stuck detection: position sampling showed two walkers wedged pre-fix (D14); post-fix watches show continuous independent motion for all 7 NPCs, incl. full lobby→stairs→hall routes. Watchdog (4 s no-progress → recovery walk) guards residuals.
- Known gap: NPCs do not collide with the player (D17, P3).

## Transitions

No lost position/camera/state observed across drive→park→exit→enter→stairs→exercise→exit→pause cycles in repeated runs. Exercise camera snaps only on session start (blend covers avatar), walk camera restored on stop.
