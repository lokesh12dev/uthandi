# The Last Set
## Body Mechanics • Uthandi, East Coast Road

[Play the local build](http://127.0.0.1:8765/) and choose **Gym · Mac / Desktop** or **Gym · Mobile**. Choose **My player** to save your relay name and hoodie colour. This is an original game chapter. The hero is a customisable avatar. The BMW starts to your left. Pause and choose **Switch to mobile** or **Switch to desktop** to change layouts without losing your place. The existing free-drive world is still available. The main page now loads the enhanced game directly from `src/game.js`.

### Build brief

Start with one recognisable stretch of ECR. Let the player see the yellow roof sign from the road, cross a shaded shopfront and find reception through the double doors. A runner is stuck in traffic. Take their place in a two-part team relay, meet the regulars and get the result at the desk. Keep both routes between floors open. Let the cast train independently while the player explores. Keep combat optional, with a clear way to restore the scene.

### Audit in priority order

| Priority | Evidence from the original build | Change and remaining risk |
|---|---|---|
| Critical | The west floor ended at z = −282.4 while collision assumed solid ground to the rail at −285.5. The pulldown extended over the hole. | Extended the slab and timber finish, shifted the machine, added floor checks, and checked station approaches and exits for clearance. |
| Critical | Both lift entrances shared one door offset. The rear opening lacked a matching gate. The frozen player had no moving camera in first person. | Only the active landing opens. Call, enter, ride and leave are separate states. The cabin uses an eye-level view. Check both directions after any change to dimensions. |
| Critical | The stair sides were open to sideways movement, and a cable tower occupied the landing. | Added side constraints, adjusted tread edges, widened the landing and moved the tower. Stairs still use a smooth collision slope. |
| High | Talking and exercising considered horizontal distance alone. NPCs picked straight lines through equipment and could stay at bench height after finishing. | Added height filtering, local grid routing and a return to a clear exit. Crowds can still overlap one another. |
| High | The game mixed several skeletons and costumes, including a survival outfit. Its default view hid the player. | Use the local animated cast with compatible rigs. Follow the hoodie avatar by default and pull the camera inward near obstacles. A personal face model is still needed for a likeness. |
| High | The original roof lettering crossed the coloured end panels. The shop awning, salon band and entrance planting barely resembled the reference. | Redrew the signage, added recessed glazing, timber screens, retail frontage, verge trees and overhead lines. The salon is scenery. The playable building contains the lobby and training floor. |
| High | The screenshots showed 8–12 FPS. The map was drawing reflections and frequent shadow updates even when walking indoors. | Reduced reflection and shadow updates, merged static meshes, chose smaller rigs and lowered the initial quality. Existing saved options take precedence. Large-map startup and exterior performance need further profiling. |
| Medium | Repeated generic dialogue, mismatched trainer movement, static displays and ornamental equipment made the gym feel empty. | Added a replayable relay, cast-specific lines, voice synthesis, a clearer cardio row, mats and improved displays. Treadmill screens show real set time, with a ten-second progress strip. Pulldown, row and crossover stacks move with each rep. Some contacts require further animation work. |

### How to play

The yellow arrow turns with the player. It points toward the entrance, reception, the lift or a free station for your current objective. It estimates distance directly to the destination in metres. Inside, the arrow can point around an obstacle. The lift is suggested by default. To take the stairs, walk left along the lobby to the trophy shelf. The arrow switches when you step onto the flight. Settings includes separate options for the direction arrow and spoken dialogue.


| Action | Mac / desktop | Mobile |
|---|---|---|
| Move and look | WASD and mouse | Drag left stick and swipe open space |
| Pace | Walk by default, Shift to run, X to sprint | Tap the pace button to cycle Walk, Run and Sprint |
| Camera | V on foot, C in car | View on foot, camera icon in car |
| Interact | E to talk, ride or start a set. E or Space to finish | Tap the contextual prompt, then Finish set |
| Jump | Space | Jump |
| Use tools | Q and a number from 1 to 6 | Tools, then tap a segment |
| Attack and kick | J or captured left click, K to kick | Attack and Kick |
| Car | F near the BMW. WASD, Shift for boost, Space for handbrake | Get in, then steer with arrows or tap Stick. Use Gas, Brake, Nitro and Handbrake |
| Voice | B to mute speech. Select தமிழ் at Aisha’s desk for Tamil relay lines | Tap the language button at reception. Use Settings for speech and volume |
| Recover | Q then 6 restores the cast and restarts the relay | Tools → Reset cast |

The wheel contains hands, an unlimited-ammo pistol, cricket bat, chappal, torch and cast reset. This is a fictional sandbox. The relay never requires attacking anyone. Members have 100 HP. A punch deals 35 damage, a kick 50, the bat 65, the chappal 20 and the pistol 100. A hit briefly interrupts the character’s movement. Reset cast restores the members, clears the effects and restarts the relay.

### Script and activity loops

1. **Arrival.** Aisha needs a substitute because the last runner is stuck on ECR. Choose **Check in · I’m in** at the desk to the right of the entrance.
2. **The first split.** Take the stairs left of the lift or use the lift prompt twice when the cabin is present. If the cabin is elsewhere, call it and wait. Take a free treadmill by the windows. Finish after the timer reaches ten seconds.
3. **The last set.** Complete at least three repetitions on a strength station and finish the set. A squat rack or bench press also calls a spotter. Short attempts leave the objective open.
4. **The result.** Return to reception. The relay clock runs in game time from check-in to your return to Aisha. Finish under 75 seconds for gold or under two minutes for silver. Longer finishes earn bronze. The best time is saved in the browser. Pick free roam or start another relay.
5. **Between rounds.** Rohan rotates between the treadmills and core mat. Kabir alternates bench and dumbbells. Sana moves between the row and pulldown. Vikram uses leg press and cables. Arun rides the bikes and elliptical, Nila works the mats, and Isha rotates dumbbell row and press. Mira and Dev circulate, and Aisha greets visitors. Ten members train independently with staggered timing; spoken lines are triggered by conversations and milestones. See `BODY_MECHANICS_UPGRADE_2026-12-19.md` for the takeover audit.

### Watch gym loop

From the opening menu choose **Watch gym loop**. Eight five-second shots run continuously in game time, with English captions and device-generated speech. The camera returns to the street every 40 seconds. People continue their routines across cuts, so their positions change on each lap. Use **Exit tour** or **Esc** to return. Spoken lines are scripted and do not use recordings of real staff.

| Scene | Speaker | Line |
|---|---|---|
| Street | Aisha | Early shift on East Coast Road. We’re one runner short. |
| Reception | Aisha | You made it! I saved you the last place on the relay. |
| Stairs | Vikram | The lift’s on the right. Me? I count the stairs as my warm-up. |
| Window row | Mira | Ten seconds on the belt. I’ll keep time. |
| Cardio | Rohan | If you beat my split, I’m buying breakfast. |
| Strength floor | Dev | Three clean reps to finish. Make each one count. |
| Final set | Sana | That’s the last one! Go tell Aisha. |
| The handoff | Aisha | Clock stopped. Same team tomorrow? |

### Reference notes

The [Google Maps listing](https://www.google.com/maps/search/Body+Mechanics+Uthandi+Chennai) places the entrance along ECR. A contributor photo credited to Mk Krish, August 2024, shows dark floorboards, bright ceiling recesses, mirrors, black cardio frames, lime bike details and a line of machines facing the windows. The supplied April 2026 [Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=12.8708679,80.2434284&heading=90&pitch=10&fov=80) screenshot and facade image establish the yellow roof sign, green frontage, salon strip and roadside trees. The live panorama did not render in the test browser. The two supplied signs disagree on the phone digits, so the model uses the location instead. No exact indoor survey was available.

The left-thumb movement and separate actions follow the control principles in [Apple’s game controller design guide](https://developer.apple.com/library/archive/documentation/ServicesDiscovery/Conceptual/GameControllerPG/IncorporatingControllersintoYourDesign/IncorporatingControllersintoYourDesign.html). Touch controls are an explicit choice so a desktop user can also try them.

### Next production passes

1. **Reliable frame pacing.** Record cold and warm starts, ten-minute routes, median frame time and the slowest 1% of frames on a Retina Mac and physical phones. Aim for at least 30 FPS on mobile and 60 on desktop. Stream the valley separately from the gym and profile the remaining draw calls before adding assets.
2. **Character pass.** Use a supplied likeness and a licensed athletic wardrobe, then align wrists, feet, bench contact and knee pads across all poses. Add a short mount and dismount for each station, foot planting on each tread and separation between moving characters.
3. **Architecture pass.** Measure the real stair and lift footprint if available. Build the intermediate salon as a separate level only if it will be playable. Refine the local tree species, model the shop interiors and add ECR traffic. Tune the existing Sunset preset for exterior signage.
4. **Story pass.** Add a visible rival team and a second challenge with user-selected difficulty. Replace synthesized speech with original licensed recordings and translate the remaining tour, trainer dialogue and menus into Tamil.
5. **Release checks.** Repeat the relay using stairs both ways, lift both ways and a mixed route. Check every exit while neighbours are occupied. Test interrupted gestures, camera toggles, losing browser focus, changing orientation and getting back in the car. Verify that reset restores all ten characters.

### Main project and development

The repository root is `Gymgameblender`. Serve the game from the `meridian-drive` subdirectory. The independent earlier release remains at `last-set.html` in the working project. The default game uses the full animation set in `src/roster.js`. The local [studio preview](http://127.0.0.1:8765/?cast=studio) selects the separate model assignments in `src/people.js` for OpenCode’s character work. Those GLBs lack several action clips. They are available in the local repository only and excluded from the portable archive.

With Node and Playwright Chromium available, run `node tests/gym.cjs` from the repository root with the game server running on port 8765. The test loads the real gym modules and actors in a simulated scene. It checks camera modes, jump, sprint, stairs, damage, panic, cast reset, lift travel, finite poses and exits at all 15 stations.

### Verification and backup

The last movement check exposed a tiny extra physics step at some frame durations. It reset sprint speed even on clear ground. With the correction in place, a simulated 3.65-second sprint from x = 7 reached x = 29.96 through the entry. A separate climb from x = 29 reached the training level at y = 3.62. The jump test peaked around 0.73 m and returned to ground level. A separate check with the direction arrow enabled also completed the stairs, lift and all stations. A targeted in-game hit triggered the death state, a five-second panic timer and a successful cast reset. The automated relay check advanced the exercise simulation to test both milestones, so its score is not a benchmark.

Two full-map headless Chrome tests lost their browser connection. A subsequent regular Chrome session completed the menu, tour, emulated phone controls and timed relay checks. The latest full game run included samples ranging from 7 to 33 FPS on the simulated mobile layout. For slower hardware, start with Low in Settings. The full driving world still loads at startup.


A final Chrome run switched from mobile to desktop and back to mobile, then completed the simulated relay and reached round two with the route hints active. Chrome testing covered the input selector, movement, a stair ascent, the lift, entry into the car, the tool wheel, a character hit and bystander response, Tamil dialogue display, a completed relay and the next round. The test moved directly between some locations. A separate browser simulation exercised the lift up and down and all 15 stations. Each started, produced finite bone transforms, released its movement lock and returned the player to a clear exit. A 70-second simulation also checked the independent member rotation. The tour test sampled all eight shots and the wrap back to the first. These checks cannot establish perfect posture, garment contact or audio quality. The mobile layout was tested at phone dimensions on a Mac. Physical phones remain untested.

To run the archive independently, extract the folder, open a terminal inside it and run the following command.

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

Then open [the backup build](http://127.0.0.1:8766/). The archive includes the default game assets and source, plus the existing credits. Browser speech uses the installed voices. No network service is required for the game assets.
