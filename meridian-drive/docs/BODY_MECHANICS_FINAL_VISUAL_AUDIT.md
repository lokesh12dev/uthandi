# BODY MECHANICS — Final Visual Audit

Method: fresh headless captures from 20+ viewpoints (road, lot, oblique, entrance, reception, lobby, stairs, both hall corners, mirrors, cardio, cables, crossover front, 7 character close-ups, 4 exercise close-ups) compared against the four supplied references. Evidence: `docs/shots/` (10 images) + audit captures retained in QA temp dir.

## What matches the references

- Exterior identity: yellow rooftop BODY MECHANICS sign with red GYM blocks, teal glass upper band, white band, green ground-floor canopy, timber slats, shutter, roadside strip with neighbouring shops, gravel forecourt (`shots/01`).
- Interior layout per Reference B: reception front-left with marble desk + logo wall, cable machines on the west/north wall, clear centre aisle, dumbbell racks + mirror wall on the south, treadmills facing the east windows, adjustable benches, yellow columns, dark ceiling with recessed lights + LED strips, wood floor (`shots/02`, `09`).
- Activity read (References C/D): bench press with spotter, dumbbell press, squat with bar on shoulders, lat pulldown grip, treadmill pair walking, mat work — all present and animated (`shots/03–08`, `10`).

## Defects found and disposition (see Defect Register for IDs)

- Flora canopy cards crossing walls into the hall (D04, P1) — **fixed** via precinct planting exclusion; after-shot `shots/09` is clean.
- Trainer/member outfits wrong for a gym (D08/D09, P2) — **fixed** by CC0 model swaps (punk trainer, women-punk member).
- Mirror panels washed-out (D12, P2) — tint/roughness adjusted; still env-map mirrors, not planar reflections (documented).
- Lobby bench spawn intrusion (D10) — fixed.
- Exercise HUD overlap (D13) — fixed.
- Bench feet crossed/toes-up, mat-core hands wide (D15, P3) — partially improved; functional grips verified, silhouettes imperfect at some angles.

## Remaining visual weaknesses (honest)

- Characters are stylized low-poly CC0 models: simple faces, blocky hair, uniform skin shading. Distinct silhouettes/outfits per person, but not photorealistic (D18).
- Equipment is detailed assemblies (frames, pads, plates, stacks, screens) built from engine primitives with canvas textures — reads correctly at gameplay distance, not hero-closeup quality.
- Signage typography is canvas-rendered Arial bold — close to reference lettering, not the exact brand font.
- Exterior south/east approaches are tree-lined (original world flora); the roadside hero view matches the reference best.
