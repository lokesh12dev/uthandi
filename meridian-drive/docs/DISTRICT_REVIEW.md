# Uthandi district review

## Current street build

[Play locally](http://127.0.0.1:8765/) and use V for first person. A hit outside a sparring bout dispatches Unit 07. Use Q then 6 to reset.

The street cast now uses 18 civilian faces in 24 outfits and one uniformed officer from [Avatar Studio](https://github.com/memoriesrohit/avatar-studio), based on Microsoft Rocketbox. The motion-captured walk retains the original vertical movement and lateral sway. Its forward travel is removed and the playback speed follows the measured stride length. Punches and kicks use four captured Ohio State ACCAD performances. Running uses a real human CMU mocap stride (subject 09_04, 3.62 m/s) retargeted by `tools/retarget-mocap-run.mjs`; reactions and falls use retargeted Quaternius actions. The 800 residents share these base models, with 24 animated residents active at once near the gym. The player and ten indoor actors have different faces within the gym. The player and officer have reserved identities. Indoor supporting faces can reappear outdoors. See [sources](OPEN_SOURCE_ASSETS.md).

The new interceptor uses [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick, Darmstadt Graphics Group GmbH, CC BY 4.0. The model has a custom patrol livery, lightbar, wheel pivots and glazing. Pursuit now uses speed-dependent following gaps, turn-sensitive braking, obstacle checks, a short reverse maneuver when stuck and a cooldown that depends on separation. A clear lead over 105 m accelerates escape. The officer leaves the car when it stops near a pedestrian target and returns when the player drives off.

[Live street frame](../../work/high-street.jpg) · [Live patrol frame](../../work/high-car.jpg). These are canvas captures from the regular game in Chrome using the High graphics preset at 820 × 480, first-person mode and normal scene composition. The new forecourt uses granite, brass inlays and dynamic pedestrian shadows. The High preset now reduces near-camera haze and bloom and preserves more color. The test injects a dispatch event and advances the patrol simulation to frame the response. The integration test separately checks a weapon hit, death, vehicle approach, foot deployment, vehicle collision boundary, reset, a straight driving pursuit and a right-angle turn and remote population streaming.

Remaining limitations include shared faces, occasional garment clipping, no animated door entry, no citywide route planner, limited performance sampling and no certification of all traffic and weather combinations.

## Localhost performance

Chrome reported Apple M5 via ANGLE Metal. High preset, 820 × 480. The script visits both shops, dispatches a level-two response, walks through the entrance in third person, then places the BMW in a travel lane for the driving sample. Rates count changes of the game clock observed on animation frames. Settling windows after entry are excluded and reported separately. Results vary with load.

| Sample | Distance | Active civilians | Settle stall | Frames | Seconds | Mean FPS | 95th percentile |
|---|---:|---:|---:|---:|---:|---:|---:|
| Walk (before, `final-live.json`) | 21.5 m | 24 | 204.7 ms | 234 | 10.04 | 23.3 | 75.3 ms |
| Walk (after, `after-v2.json`) | 21.5 m | 24 | 107.3 ms | 380 | 10.03 | **37.9** | **32.6 ms** |
| Drive (before, `final-live.json`) | 266.9 m | 6 | 1250.5 ms | 314 | 10.00 | 31.4 | 59.5 ms |
| Drive (after, `after-v2.json`) | 247.2 m | 6 | **308.0 ms** | 454 | 10.13 | **44.8** | **19.8 ms** |
| Walk (`v4-live.json`) | 21.4 m | 24 | 138.1 ms | — | 10.00 | 37.1 | 39.8 ms |
| Drive (`v4-live.json`) | 318.8 m | 6 | 311.7 ms | — | 10.00 | 52.9 | 26.3 ms |
| Walk (`v5-live.json`) | 21.3 m | 24 | **114.6 ms** | 359 | 10.00 | 35.9 | **37.5 ms** |
| Drive (`v5-live.json`) | 304.8 m | 6 | **66.6 ms** | 523 | 10.01 | 52.3 | **24.2 ms** |

The v5 pass is performance-neutral within run-to-run noise: walk 35.9 FPS (was 37.1) with a better p95 (37.5 vs 39.8 ms), drive 52.3 FPS (was 52.9) with a better p95 (24.2 vs 26.3 ms) and a much shorter entry settle (66.6 vs 311.7 ms). It fixed the running camera shake (smoothed speed + hysteresis + damped boom, no x=23 snap), removed the sleeve/collar shader chevrons, corrected the retargeted run's double-pitched spine and grounded its planted foot, added an upper-body aim overlay while moving armed, a single reticle ray with one muzzle-to-impact tracer, wall spark/mark impacts, headshot zones, spring recoil and crosshair bloom, multi-pellet shotgun spread, faster pistol cadence, real armed-officer ranged bursts, batons, flank spacing and red/blue cruiser glow. Honest limits: `Sprint` reuses the corrected run stride at a higher playback rate (no separate captured sprint exists locally), and the shotgun's pellet count is fixed at seven.

[Final data](../../work/after-v2.json) · [Prior baseline](../../work/final-live.json) · [Test](../../tests/live-fps.cjs). Optimizations removed shadow casting on `Clipped privet` hedges (`276k` shadow triangles), tiny interior gym/shop props, and pedestrian hair/shoe/skin sub-parts (keeping batched soft contact shadows and sun shadows on the nearest residents), throttled BMW cubemap reflection sampling while excluding distant hedges, and tuned High preset MSAA/SSAO/raymarch passes (`2x` MSAA, 8 AO taps, 8 mist steps; Ultra unchanged). The gym, district, and obstacle-avoidance/indoor-boundary checks ran separately in Chrome without rendering the full valley. Isolated close-up studio previews of the peaked officer cap, livery, and player physique/strikes are stored under `work/verify-*.jpg`.

## Current local gameplay review

These are subjective scores out of ten for the daytime route. The earlier audit below is historical. Hold C in third person while unarmed for the close front view.

| Area | Score | Evidence and limits |
|---|---:|---|
| [Player](../../work/portrait.jpg) | 8.5 | Sculpted V-taper delts/biceps/forearms, clean number `7` print on the back and front left chest only (`src/jersey.js`, `src/people.js`), warmer sunlit skin, clean punch/kick mocap (`work/verify-luca*.jpg`, isolated). Limited facial expression remains. |
| [Gym exterior](../../work/player.jpg) | 8.5 | Moved frontage tree `[20.7, -283.4]` → `[20.2, -292.4]`; `Goodlife`, `BODY MECHANICS`, `GYM ↑`, and `MIGHTY MIXES` read 100% unobstructed. |
| [Reception](../../work/desk.jpg) and [lobby](../../work/walk.jpg) | 8.5 | Raised hero lightbox above Aisha's head, textured dark veined desk top with gold lip, added monitor rear vents/badge, and fixed officer indoor camera clipping. |
| Lift and stairs | — | Both routes passed movement checks. No new full visual walkthrough. |
| [Training floor](../../work/gym.jpg) | 8.5 | Swapped `WINDOW LANES / LIVE` into the clear sightline above treadmills 01–02; all five lane states readable from the main floor. |
| [Cardio](../../work/training.jpg) and strength equipment | 8 | Moved east `plate_tree` to `(43.8, -286.5)`, clearing the `CARDIO` floor graphic and treadmill sightline. Station checks cover all 15 machines. |
| [Café exterior](../../work/cafeOutside.jpg) | 7.5 | Dark slate perimeter curbs and side corner planters ground the patio pad into the lawn. |
| [Café interior](../../work/cafe.jpg) | 8 | Menu boards, stocked pastry case, barista and order markers. Repetition on side shelves remains. |
| [Café counter](../../work/coffee.jpg) | 8.5 | Walnut-and-gold serving tray anchors the kettle, teapot, cups, and saucers; clerks now cycle living `Interact`/`Talk`/`Idle` proximity states. |
| [Fit Mart exterior](../../work/martOutside.jpg) | 8 | Two posters leave sightlines into the store; perimeter curbs ground the patio pad. |
| [Fit Mart interior](../../work/mart.jpg) | 7.5 | Staffed counter, bright refrigerators, dark finishes. Open aisle remains clean. |
| [Fit Mart shelves](../../work/shelf.jpg) | 7.5 | Four legible product families; matte charcoal shelf ledges (`roughness: 0.88`) removed shelf strip glare. |
| Street population | 7 | 800 roster entries, up to 24 active, 18 civilian faces. Supporting faces can repeat across sites. |
| Combat | 7.5 | Four retargeted captured ACCAD strikes verified in isolated close-up (`verify-lucaPunch.jpg`, `verify-lucaKick.jpg`) and district tests. No physical ragdolls. |
| Patrol | 8 | Fitted peaked police cap with curved visor, gold braid, brass shield, radio mic (`verify-copCap.jpg`, isolated), cleaner transparent-backed `POLICE 07` livery, indoor lobby hold boundary (`copPos [21.47, 0, -274.83]`), traffic-blocker avoidance (`avoided: true`), right-turn, return, and cooldown checks passed. |

## Earlier campus audit

The playable entry is `index.html` at http://127.0.0.1:8765/. This review covers the src build. The separate last-set build was left alone.

## How to interpret the scores

These are subjective scores out of ten for the sampled daytime views. Five means functional with conspicuous issues, seven means visually coherent with gaps, and nine requires consistent close-ups, movement and lighting. Chrome loaded the local game. Full gameplay capture timed out. For repeatable stills, the capture script paused the normal draw loop and rendered the Three.js scene directly with shadows disabled and a 70 m far plane. This excludes final grading, overlays and continuous play. No FPS claim, night rating or device certification follows from those frames.

| Area | Score | Evidence and remaining work |
|---|---:|---|
| Gym façade | 7 | Distinct black and yellow entrance and visible upper windows. Tree overlaps the left mark. |
| Entry steps and plaza | 5 | Clear entry axis, but the patchy open surface and scattered white details distract from the door. |
| Reception and check-in | 7 | Large capacity board and strong contrast. Vertical slats cut through the yellow band. |
| Lobby floor and finishes | 7 | Herringbone grain catches light well. Repeated dark trim needs closer texture review. |
| Lift and stairs | — | Lift and stair movement tested. Incomplete visual coverage of landings. |
| Training floor layout | 7 | Distinct lanes and mat boundaries. Rack uprights obscure the far wall at eye level. |
| Racks and weights | 7 | Legible plate colors, consistent equipment scale. Flat metal surfaces at this distance. |
| Cardio and banners | 6 | Easy to identify. Repeated headings and partial obstruction by equipment. |
| Mirrors and reflections | — | Direct render cannot establish production reflection quality. |
| Café exterior | 8 | Full wordmark now clears the louvers. Secondary line remains small. |
| Café patio | 6 | Clear access. Repeated table sets and isolated trolley need more varied staging. |
| Café bar and display | 8 | Walnut slats, warm signage and pastry display establish a clear focal point. |
| Café menu and media | 7 | Lowered menus readable in the new view. Central food clip can dominate the surrounding typography. |
| Café seating and finishes | 7 | Warm pendant fixtures, art and chairs work together. Open center feels sparse. |
| Fit Mart exterior | 8 | Cyan identity, icon and full category line visible after adjustment. |
| Fit Mart window graphics | 6 | Four large posters limit views into the store. Right planter overlaps one. |
| Fit Mart interior | 7 | Clear counter, mural and branded mat. Main aisle feels empty. |
| Fit Mart product detail | 5 | Repeated tub colors and indistinct labels make shelves look uniform. |
| Street population | 5 | Residents space out along the frontage. Eight shared models, conspicuous hairstyles and short routes still repeat. |
| Combat | 6 | Damage, falling, reset and retaliation work in simulation. No physical ragdolls or bespoke move sets. |
| Police response | 4 | Dispatch, approach and officer deployment work in a controlled scene. The vehicle and officer reuse existing silhouettes. |

## Evidence

- [Street and gym](../../work/view-street.jpg), [reception](../../work/view-desk.jpg), [cardio](../../work/view-floor.jpg), [strength](../../work/after-strength.jpg)
- Café [before](../../work/view-coffee.jpg), [after](../../work/after-coffee.jpg), [interior](../../work/after-cafe.jpg)
- Fit Mart [before](../../work/view-store.jpg), [after](../../work/after-store.jpg), [interior](../../work/view-mart.jpg)
- [Patrol and pedestrians](../../work/after-patrol.jpg) shows the first white door panel. The current build uses smaller lettering with a gold rule. The empty lower space behind reception in the free camera is beneath the playable floor. The game places the player upstairs there.

## Play and verification

Use Q to select a weapon, J to attack, and Q then 6 to reset the cast. A hit outside a bout alerts Unit 07. Firearm kills add a spreading ground mark. A pool of 16 marks bounds the effect. Defeated residents stay unavailable after streaming out until reset or reload. Offscreen residents advance along their routes, while at most 24 outdoor pedestrian rigs run locally. The officer and gym cast are separate.

Run `node tests/district.cjs` and `node tests/gym.cjs` from the project root with Playwright available, CHROMIUM_PATH set to Chrome and meridian-drive served at 127.0.0.1:8765. The tests exercise actual modules without rendering the full valley. The district test checks 800 residents, 24 distinct local identities, a lethal shot, fall completion, dispatch, approach, reset, vehicle pursuit and remote streaming. The gym suite covers 15 stations and existing gameplay. Fixed-camera checks additionally observed the officer deployed.

## Continuation prompt

Continue the Uthandi game in meridian-drive/src. Preserve unrelated local changes and the separate last-set build. Read docs/DISTRICT_REVIEW.md and run both suites first. Keep the current CC BY interceptor and Rocketbox uniform. Animate the doors, seating and exit. Add intersection navigation, traffic collision and recovery when blocked. Test around corners, after leaving the vehicle and while switching floors. Replace short pedestrian reversals with connected destinations, roles at café and shop counters, social groups, avoidance and varied combat animations. Verify new decals, uniform fit, death poses and foot contact in moving close-ups. Improve the plaza surface, shelf labels, lighting and banner sightlines. Capture normal-render daytime and night walkthroughs with measured frame times before increasing the local rig count. Keep characters, branding and assets original.
