# BODY MECHANICS — World Layout & Site Selection

## Site (chosen, verified against live `atlas.js` data)

- Centre: **(40, −280)** — east side of the main bend road, just south of the Kitano city edge. `spot()` zone: North Road.
- Footprint: 28 m (X) × 16 m (Z), west facade facing the road (entrance at x≈26).
- Ground height ≈ 0.00–0.02 m across footprint (range 0.02 m) — effectively flat; foundation pad set at y=0.02.
- Road: main road centreline x≈bend(−280)≈0, half-width ≈9.9 m → road edge x≈10. Parking/gravel shoulder strip x 10–26 between road and facade (matches reference gravel forecourt).
- Verified empty: no `W.buildings` within 70 m, no `W.trees` within 40 m, no crop fields (`field()` is west-side only), no road overlap (`roadInfo` min ≈16 m at footprint west edge).
- Scan method: Node script importing the real `makeWorld()`; 332 candidate rectangles evaluated for height range, building overlap, road distance. City-block alternatives (e.g. (40,−640)) were rejected: correct height but surrounded by towers/trees and no gravel forecourt; the roadside site matches Reference A and keeps the existing city fabric untouched.

## Coordinates (world, metres; north −Z)

| Element | Position |
|---|---|
| Building footprint | x 26…54, z −288…−272 |
| Entrance (west face centre) | x≈26, z=−280 |
| Parking lot | x 10…26, z −292…−268 (gravel pad mesh; `W.land` wrapped to `gravel` here) |
| Fast-travel depot "Body Mechanics" | on main road at (bend(−280)−2.46, −280) heading north (x≈−2.5, z=−280, yaw 0) — car spawns on road, gym visible across the lot to the east |
| Lobby floor | y = 0.02 (ground) |
| Gym floor (upper) | y = 3.62; stair along south wall x 40…52, z −286.5…−284.5 rising west→east... final stair geometry defined in `src/gym.js` (`GYM` constants are the single source) |
| Interior floor plan | Reception front-left of lobby (north-west of lobby), cable stations along north wall of gym floor, dumbbell racks + mirrors along south wall, treadmills along east window wall, benches centre, squat rack rear-centre, stretching mats north-east corner |

## Navigation/collision contract

- Exterior walls: thin OBBs via `W.block` with a door gap at entrance; canopy columns blocked; neighbouring context kept outside.
- `W.floor` wrapped by gym module: inside footprint returns lobby/upper/stair heights; inside parking returns pad height. Outside gym area, original floor unchanged.
- `W.land` wrapped: parking = `gravel` (correct drive surface/audio), interior = `city` (hard surface) — car cannot enter (door gap < car width + wall OBBs), player on foot unaffected.
- Player flow: drive main road → turn east into gravel lot → park → F exit → walk west-facade entrance → lobby/reception → stairs → gym floor. Return path identical; BMW remains parked outside (existing persistence: car state never reset by gym code).
