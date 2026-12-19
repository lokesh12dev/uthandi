# Meridian • The Last Set
## Uthandi club inspection and implementation plan

[Play the game](http://127.0.0.1:8765/) · [Listen to the 21 new takes](http://127.0.0.1:8765/tools/voice-review.html)

The game runs from the main entry point in meridian-drive. Use a hard refresh on an older tab. The working, animated roster is the default. The artist preview remains separate. The new club and equipment screenshots use the actual game meshes rendered in an isolated test scene. They omit the surrounding road and weather.

## Defects and priorities

| Severity | What went wrong | Current result and remaining work |
|---|---|---|
| Critical | The original pulldown occupied the stair opening. A seated actor and machine appeared suspended. | The station is on the supported floor. Tests enter and leave 15 stations. Check hands and hips at each phase of each rep before accepting the animation. |
| Critical | The entrance had mismatched steps, doors and collision. The stairs and lift had gaps, angled rails and ambiguous prompts. | The current path test walks through the entrance, climbs the stairs and rides the lift both ways. Lower rails follow the incline. The overhead sign was reduced and suspended. Check oblique approaches and rapid re-entry on a phone. |
| Critical | The user’s original screenshots showed 8–12 FPS. Earlier desktop samples ranged from 7 to 33. | Static meshes are batched. Scenery and shadow updates run less often indoors. Stable frame rates remain unproven. Measure frame times for the same route on a Mac and phone before adding more crowds. |
| Critical | New studio actors lacked action clips. Sana walked sideways with extended arms in the preview. | The default roster uses compatible animated rigs. Keep retargeting and clothing work separate until every pose passes. No exact player likeness or facial performance is claimed. |
| High | Seven characters repeated short routes and could occupy the same space. | Ten named NPCs now use staggered routines. A 70-second simulation observed the new members exercising. Separation, vacancy cooldowns and crowd responses are present. More realistic queuing and café visitors remain open. |
| High | The receptionist could become unavailable during the relay. Fighting actors could offer normal conversations. | Recovery instructions appear when Aisha is down. Fighting, stunned and fleeing NPCs are excluded from ordinary conversation. Use Q then 6 to reset the cast and the relay. |
| High | Attacks landed on keydown. The held prop lacked a hand. | Timed strikes, glove, kick view, recoil, flash and one-hit thrown projectiles are present. Body alignment, two-hand poses, dodge variation and wall clearance still need close-up work. |
| High | The chappal stayed in hand. Several requested tools were missing. | A pooled, spinning throw now has gravity, impact, bounce, settling and cleanup. Four original long-gun variants have different firing intervals and damage. They are stylised game props. Infinite ammunition is enabled. No manual magazine reload, precision blade mode or real-world replica claim. |
| High | White walls, a clipped reception logo and blank training surfaces made areas hard to recognise. | Warm timber, charcoal walls, graphite pads, glazed teal signs, amber strips, numbered lanes and original coastal graphics distinguish the rooms. A live screen counts free stations. The mirror still uses an environment reflection. Check mural visibility from behind the cable frame. |
| High | Two shops were solid boxes with the same flat sign. | Both 15 × 11 metre shells now have glazing, furniture, open central aisles, counter menus and bounded health recovery. The café and shop need staff, meal animation and a full service loop. |
| High | The voice controls could mute system speech while leaving recorded speech playing. Older audio callbacks could interrupt newer dialogue. | Voice-off is checked before playback. Leaving the tour, muting and reset stop the active recording. A stale callback test passes. Topic playback preserves line boundaries. |
| High | The production manifest described one provider while the older recordings came from another. | The new 21 WAV files have per-take provider, model, selected voice, gain, duration and source checksum. The existing 400 MP3 recordings are preserved. Five duplicate script keys now prefer Gemini. There are 412 distinct indexed lines. |
| Medium | Generic posters, repeated street details and an incomplete salon weakened the location. | Board colours, trees, storefronts and building proportions draw on the supplied street and façade images. The result is an interpretation. A surveyed floor plan, playable salon and full street life remain open. |
| Medium | Short screens crowded the HUD, and switching modes had little feedback. | Mobile has a left stick, action cluster, tool labels and a compact mission card. Test thumb reach, simultaneous inputs, portrait layout and safe areas on real devices. |
| Medium | Combat outcomes were hard to read. | Hit cues, panic, limited retaliation, stun and reset are supported. Tests cover multiple grounded actors at a shared location. The current placement check is approximate and does not simulate full ragdoll contact. |

## Sound session

I used the signed-in Google AI Studio Audio playground through Chrome. Its Audio list showed Gemini 3.8 Flash TTS, Gemini 3.8 Flash Lite TTS and Gemini 3.1 Flash TTS Preview. The recording run used Gemini 3.8 Flash TTS with no API key selected. No billing change was made.

| Speaker | Preset | New cues |
|---|---|---|
| Aisha | Aoede | Three tour shots, four English relay cues, five Tamil relay cues |
| Vikram | Fenrir | Stairwell |
| Mira | Kore | Window lanes |
| Rohan | Puck | Cardio |
| Dev | Orus | Strength |
| Sana | Leda | Last set |
| Kabir | Charon | Breakfast bet |
| Nila | Callirrhoe | Relay clock |
| Isha | Autonoe | Team name |
| Arun | Achird | Cycle ride |

All 21 files were checked for 24 kHz mono PCM, duration, non-silence and peak level. Chrome matched all 21 entries to their durations. Listening checks covered the opening audition, two live tour cues and two Tamil clips. Complete bilingual pronunciation review and consistent character voices across both providers remain open. The English and Tamil topic library still includes other recording and system voices.

## Controls and checks

Press V for perspective, Q for the wheel, J to use the equipped item, K to kick, B for speech and E to interact. Move with WASD, Shift and X. The wheel keys are 1 hands, 2 pistol, 3 bat, 4 chappal, 5 torch, 6 reset, 7 AK-style rifle, 8 SMG, 9 carbine and 0 shotgun. Hold J with 7–9 for continuous fire. At the counter inside Coast Café or Fit Mart, press E to choose a recovery item.

The regression run covers the desktop camera and walking route, kick timing, firearm damage, repeat throws, landing and cleanup, both shop aisles and menus, stair landing, both lift directions, 15 stations, dialogue double-clicks and body separation. The content and playback tests check the dialogue graph, file index, interrupted queue and all eight tour lines. They do not establish frame rates or visual perfection.

Next, prioritise frame-time profiling and phone testing, then the squat grip and exercise contact review, followed by voice consistency and NPC activity outside the gym. Use the isolated renders to compare layouts, then repeat with the full environment active. Keep the original animated cast available until the alternative rigs pass movement, exercise and hit tests.

The new graphics and props were built locally with Three.js. Relevant references include [geometry extrusion](https://threejs.org/docs/pages/ExtrudeGeometry.html), [animation playback](https://threejs.org/docs/pages/AnimationAction.html) and [instanced meshes](https://threejs.org/docs/pages/InstancedMesh.html). Existing asset credits remain with the build.
