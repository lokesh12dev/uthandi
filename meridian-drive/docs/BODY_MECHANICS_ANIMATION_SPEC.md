# BODY MECHANICS — Animation & Body Mechanics Spec

## Rig (all cast share it)

`Root → Body/Hips → Abdomen → Torso → Chest → Neck → Head`; arms `Shoulder → UpperArm → LowerArm → Wrist` (+finger chains); legs `UpperLeg → LowerLeg → Foot`. Height ≈1.86 m at rest (T/A-pose as exported). Rest-pose bone quaternions are captured at load; every procedural pose starts from rest and applies measured Euler offsets (signs verified by screenshot QA).

## Locomotion (from pack clips)

- Clips used: `Idle_Neutral` (idle/breathing base), `Walk`, `Run`, `Wave` (greeting), `Interact` (gesture while talking).
- The `Body` translation track is stripped from locomotion clips; the owning group is moved by game code at the clip's natural stride speed (Walk ≈1.4 m/s, Run ≈3.2 m/s for NPCs; player walk/sprint speeds come from existing `control.js`: 2.45 / 5.64 m/s, clip chosen by speed, playback rate scaled to match ground speed → no intentional foot-slide tuning beyond rate match).
- Crossfades 0.18 s between locomotion states; yaw turns rate-limited (≤2.2 rad/s) to avoid snapping.

## Player avatar

- Visible in third-person camera mode (key **V**, new) and forced during exercises; hidden while driving (existing behaviour: player is "inside" the BMW) and in default first-person walk.
- Position = walk position, Y = `W.floor`; yaw faces velocity direction (falls back to look yaw when stationary); idle breathing from `Idle_Neutral`.
- Smooth start/stop comes from existing walk acceleration (`drift` in control.js).

## Exercise posing (procedural, per station)

Each exercise defines: root placement (on machine/bench/mat, exact Y from station), root pitch (supine/seated/standing), and a periodic joint function `pose(phase)` driving shoulder/elbow/hip/knee/spine rotations plus the machine's moving part (bar, sled, handles, belt) from the same phase → grip/contact maintained by construction (dumbbells/handles parented to `Wrist.L/R` bones; barbell positioned from chest/hand targets each frame).

| Exercise | Base | Moving parts synced |
|---|---|---|
| Bench press | Supine on bench | Bar travels rack→chest→rack, plates parented |
| Dumbbell shoulder press | Seated incline bench | Dumbbells parented to wrists |
| Cable crossover | Standing centre | Handles parented to wrists, cable lines pulley→handle updated |
| Lat pulldown | Seated, knees under pad | Bar pulled to chest, cable line |
| Seated cable row | Seated floor pad | Handle to torso, cable line |
| Leg press | Seated reclined | Sled extends with leg phase, feet planted on sled plate (group-positioned) |
| Squat | Standing in rack | Bar follows chest bone world position |
| Dumbbell row | Knee+hand on bench, torso pitched | Dumbbell parented to rowing wrist |
| Treadmill | Standing on belt | Walk clip slow/in-place, belt texture scrolls |
| Bike / elliptical | Seated/standing | Hip/knee sine pedalling, flywheel/pedal cranks rotate |
| Mat core/stretch | On mat | Torso curl / stretch sine |

Transitions: 0.7 s eased blend from current pose to exercise start pose; exit reverses. No teleporting: root position lerps and yaw slerps.

## IK statement

Two-bone analytic IK is implemented in `people.js` (`aimTwoBone`): elbow/knee positions solved from shoulder/hip, hand/foot target and pole direction in world space; weights/handles are additionally parented to wrist bones (grip contact exact by construction). Verified visually per station (grip on bars/handles, feet on pedals/plates in QA screenshots).

## NPC animation states

Idle (working/waiting variants), Walk/Run between waypoints, exercise poses (shared functions), seated rest (bench/mat), Wave greeting (receptionist/trainer on player approach), Interact gesture while talking. Blinking/facial animation: not supported by rig — omitted, recorded as limitation.
