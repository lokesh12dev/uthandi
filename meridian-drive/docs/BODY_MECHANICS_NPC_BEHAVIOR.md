# BODY MECHANICS — NPC Behaviour Spec

Cast (8 NPCs, independent seeded timers — no synchronised crowds):

| NPC | Model | Station/home | Behaviour loop |
|---|---|---|---|
| Receptionist (Aisha) | women-formal | Behind lobby desk | Idle typing/arm motion, looks at player when near, Wave + dialogue on E |
| Trainer Mira | women-casual | Roams gym floor | Walks between stations, spots player during bench/squat, checks members, dialogue on E |
| Trainer Dev | men-worker | Roams + dumbbell area | Same pattern, demonstrates at cable crossover when idle |
| Member Rohan | men-hoodie | Treadmill → stretch mat | Cardio, then floor work, then rest |
| Member Kabir | men-beach | Bench press station | Bench press sets with rests |
| Member Sana | men-adventurer (tinted training kit) | Cable row / lat pulldown | Alternates pull stations |
| Member Vikram | men-suit | Seated rest bench / leg press | Leg press, rests, talks |

Cast: 7 NPCs (receptionist, 2 trainers, 4 members) + player (men-casual2). Model→role mapping single-sourced in `src/people.js` CAST table.

## State machine (per NPC)

`idle/work → choose goal → walk (waypoint graph) → approach → use station (exercise loop with set/rest timing) → rest (sit bench/mat, drink gesture = Interact clip head/arm) → talk (if paired) → leave station → …` Receptionist stays at desk (`work` state, gaze/head-yaw tracks player within 6 m). Trainers have `assist` state: when player starts bench press/squat, nearest trainer walks to spot position and idles facing player until player exits.

## Navigation

Hand-authored waypoint graph inside the gym (lobby door → reception → stair bottom → stair top → gym floor nodes → each station approach). NPCs move node-to-node at walk speed, yaw lerps to heading, collision checked with `W.blocked(x,z,0.35)` — node blocked by player → wait 0.6 s and retry (no pushing). Stairs: Y from stair height function (same one wrapping `W.floor`).

## Occupancy

Each station has `occupiedBy` (player or NPC id) or null. NPC goals skip occupied stations and pick another; if none free, NPC rests. Player E on an occupied station shows "in use" notice.

## Dialogue (existing UI pattern, new gym overlay)

- Receptionist: greeting → Check in (membership card animation = notice + sound), Membership question, Ask for a trainer, Casual chat, Leave.
- Trainer: Greeting, Exercise tips (station-specific text), Spot me (next bench set), Casual, Leave.
- Member: Greeting, How's your workout, Casual, Leave.
On open: NPC yaw faces player, player look-yaw faces NPC, interacting clip plays; on close NPC resumes schedule after 1 s.
