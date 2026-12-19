# BODY MECHANICS — Asset Credits & Registry

All character assets below were acquired live through the user's browser (Chrome, Google Drive folders linked from the publisher's pages) on 2026-12-19, then staged into `assets/people/`. No files from any previous Body Mechanics/Blender project are used.

## Characters (downloaded, verified)

Publisher: Quaternius. License (publisher page + pack License.txt): **CC0 1.0** — free for personal/commercial use, no attribution required. Source pages: `quaternius.com/packs/ultimatemodularcharacters.html` (Men), `quaternius.com/packs/ultimatemodularwomen.html` (Women).

| Project file | Source pack / file | Size | SHA-256 (first 12) | Role in game |
|---|---|---|---|---|
| `assets/people/men-casual2.gltf` | Ultimate Modular Men · Individual Characters/glTF/Casual_2.gltf | 3,058,092 | 55c654d09a2a | Player avatar |
| `assets/people/men-hoodie.gltf` | Men · Casual_Hoodie.gltf | 3,104,001 | dd74886c2699 | Member |
| `assets/people/men-beach.gltf` | Men · Beach.gltf | 3,166,143 | 76e001ea131f | Member |
| `assets/people/men-punk.gltf` | Men · Punk.gltf | 3,003,321 | f9224072f5e6 | Male trainer (Dev) — swapped in during final audit (replaced construction-worker model) |
| `assets/people/men-suit.gltf` | Men · Suit.gltf | 3,315,342 | 6c89fbb31b96 | Member (resting) |
| `assets/people/women-punk.gltf` | Women · Punk.gltf | 3,063,914 | 61cc7f85a8e9 | Member Sana — swapped in during final audit (replaced adventurer model) |
| `assets/people/women-casual.gltf` | Ultimate Modular Women · Casual.gltf | 3,131,788 | b0fe6e92219c | Female trainer |
| `assets/people/women-formal.gltf` | Women · Formal.gltf | 3,082,953 | fdfcf454c4de | Receptionist |

Technical inspection (parsed from file): each is a self-contained glTF (embedded base64 buffer, no external textures), 4–5 skinned meshes (Body/Head/Legs/Feet parts), 1 skin, 67–68 nodes, height ≈1.84–1.88 m, shared skeleton (`Root>Hips>Abdomen>Torso>Chest>Neck>Head`, `Shoulder/UpperArm/LowerArm/Wrist.L|R` + fingers, `UpperLeg/LowerLeg/Foot.L|R`), 24 animations: Death, Gun_Shoot, HitRecieve, HitRecieve_2, Idle, Idle_Gun, Idle_Gun_Pointing, Idle_Gun_Shoot, Idle_Neutral, Idle_Sword, Interact, Kick_Left, Kick_Right, Punch_Left, Punch_Right, Roll, Run, Run_Back, Run_Left, Run_Right, Run_Shoot, Sword_Slash, Walk, Wave.

Not used (available in same CC0 packs if cast expands): Men Farmer/King/Punk/Spacesuit/Swat; Women Adventurer/Medieval/Punk/SciFi/Soldier/Suit/Witch/Worker (Women Suit/Punk/Worker downloads were attempted in-browser; Suit/Punk/Worker files collided by name with the men's downloads and were not staged — registry records only staged files).

## Engine / existing project assets

- Three.js r180 vendored (`vendor/package`), MIT — see `LICENSE-three.txt`.
- Existing FORGE textures (Poly Haven CC0 etc.) reused only where already in project (`assets/env/`, `assets/architecture/facades.png`).
- Roof, entry and strength graphics use the bundled Barlow typeface. The strength graphic incorporates [Person Holding Barbell by Victor Freitas](https://www.pexels.com/photo/person-holding-barbell-841130/) under the [Pexels license](https://www.pexels.com/license/).
- The four portrait JPEGs in `assets/club` are supplied project artwork, reproduced unchanged. They retain original branding and contact text. Redistribution rights have not been independently verified.
- The other wayfinding graphics, timber and marble use canvas textures.

## Known limitations (honest)

- Stylized low-poly characters, not photorealistic AAA humans; no facial animation/blinking (rig has no speech bones); exercise poses are procedural bone rotations over the idle rig (no dedicated exercise clips exist in the packs).
- Cast has 2 female-presenting and 6 male-presenting models; variety comes from model, scale, and clothing tint.

## Last Bell and reception

The local WAVs are trimmed from the [documented CC0 sound collection](https://github.com/ValentinDelob/Claude-Of-Duty-Zombie/blob/main/docs/ASSETS.md). Original Freesound credits follow.

- Pistol by [morganpurkis](https://freesound.org/s/391328/).
- Rifle, SMG and draw by serøutōnin--deprivəd ([855841](https://freesound.org/s/855841/), [855652](https://freesound.org/s/855652/), [725400](https://freesound.org/s/725400/)).
- Carbine by [qubodup](https://freesound.org/s/854231/).
- Shotgun by [DeltaCode](https://freesound.org/s/668353/) and [LilMati](https://freesound.org/s/473846/).
- Swing by [Shamewap](https://freesound.org/s/389690/), body hit by [insanity54](https://freesound.org/s/276600/) and fall by [leonelmail](https://freesound.org/s/504626/).

The supplied 848 × 480 video is shown muted, with an optional 3840 × 2160 upscale. Salt Air and Night Run are original synthesized loops. The browser phone uses a local queue built for [M. Lokesh's Forge](https://theycallmelokesh.vercel.app/). No remote streaming service or Flutter binaries are included. Imported audio is saved in browser IndexedDB until removed or site storage is cleared. The [Tamil Top 10](https://songray.in/trending-south-indian-songs-this-week/) is a fixed weekly snapshot for December 7–13, 2026. The ten user-supplied M4A files are bundled locally in chart order.

## 2026-12-19 3-Building 3D Overhaul (Poly Haven CC0 + Blender 5.3.0)

### Poly Haven PBR Texture Sets (CC0 1.0, 1K JPG Diffuse + OpenGL Normal + Roughness)
Staged in `assets/pbr/`: `rubber_tiles`, `rubberized_track`, `herringbone_parquet`, `terrazzo_tiles`, `marble_01`, `brown_leather`, `american_walnut_veneer`, `white_stucco`, `clay_plaster`, `plaster_grey_04`, `metal_plate_02`, `granite_tile`.

### Poly Haven 3D Models (CC0 1.0, 1K glTF)
Staged in `assets/models/polyhaven/` (47 models covering Coastal Café, Fit Mart, Body Mechanics Gym, and the connecting promenade):
`CoffeeCart_01`, `coffee_table_round_01`, `outdoor_table_chair_set_01`, `bar_chair_round_01`, `dining_chair_02`, `round_wooden_table_01`, `tea_set_01`, `vintage_electric_kettle`, `carrot_cake`, `strawberry_chocolate_cake`, `croissant`, `standing_chalkboard_01`, `steel_frame_shelves_01`, `wooden_display_shelves_01`, `wooden_crate_01`, `plastic_crate_01`, `bananas`, `food_apple_01`, `food_lime_01`, `food_pomegranate_01`, `wicker_basket_01`, `russian_food_cans_01`, `plastic_bottle_gallon`, `jug_01`, `modified_thermos`, `pachira_aquatica_01`, `potted_plant_01`, `potted_plant_02`, `potted_plant_04`, `hanging_industrial_lamp`, `modern_ceiling_lamp_01`, `industrial_wall_sconce`, `mounted_fluorescent_lights`, `modern_arm_chair_01`, `modern_coffee_table_01`, `metal_trash_can`, `wall_clock`, `korean_fire_extinguisher_01`, `security_camera_01`, `WetFloorSign_01`, `planter_box_01`, `modular_street_seating`, `street_lamp_01`, `boombox`, `television_02`, `modular_airduct_rectangular_01`, `ceramic_vase_01`.

### Original Custom Blender 5.3.0 PBR Models (Articulated GLB)
Authored and exported directly for exact station IK kinematics (`assets/models/custom/`):
`bench_press.glb`, `squat_rack.glb`, `cable_crossover.glb`, `lat_pulldown.glb`, `seated_row.glb`, `leg_press.glb`, `treadmill.glb`, `spin_bike.glb`, `elliptical.glb`, `incline_bench.glb`, `flat_bench.glb`, `dumbbell_rack.glb`, `dumbbell_hero.glb`, `plate_tree.glb`, `kettlebell_rack.glb`, `locker_bank.glb`, `espresso_bar.glb`, `pastry_case.glb`, `beverage_chiller.glb`, `supplement_tubs.glb`.

### CGTrader Search Note
During browser inspection of `cgtrader.com` (free non-AI filter), downloads were gated by MTCaptcha (`service.mtcaptcha.com`). Automated download was halted immediately per policy; 0 CGTrader files are staged. All 3D models in this build are verified CC0 (Poly Haven) or original Blender 5.3.0 project assets.

## 2026-12-19 Coastal Café & Fit Mart Flagship Visual Overhaul

### Additional Custom Blender 5.3.0 PBR Models (`assets/models/custom/`)
`woven_pendant.glb`, `planter_palm.glb`, `trailing_vine.glb`, `apparel_rack.glb`, `lounge_sofa.glb`, `table_candle.glb`.

### User-Supplied Media (`Food snaps/`, transcoded muted H.264 480×854 + JPG posters)
Staged under `assets/cafe/` and `assets/fitmart/` with distance-gated playback (`< 24 m`):
- **Coastal Café**: `snap-iced-coffee.jpg`, `snap-pizza-fries.jpg`, `snap-cafe-art.jpg` (cropped bottom 10% to remove corner watermark), `reel-pizza.mp4`, `reel-food.mp4`, `reel-coffee.mp4` (plus `.jpg` posters).
- **Fit Mart**: `reel-protein.mp4`, `reel-energy.mp4` (plus `.jpg` posters).
- Note: Redistribution rights for third-party Pinterest/brand clips are not independently verified; supplied by user for local project build. TikTok links were not scraped directly.

### Original Generated Flagship Signage & Murals (`image-generator` / Nano Banana)
- **Coastal Café (`assets/cafe/`)**: `life-better-coffee.jpg`, `good-vibes-only.jpg`, `menu-coffee.jpg`, `menu-snacks.jpg`, `gallery-filter-coffee.jpg`, `gallery-bakery.jpg`, `chalkboard-welcome.jpg`.
- **Fit Mart (`assets/fitmart/`)**: `no-excuses.jpg`, `train-harder.jpg`, `hero-mural.jpg`.
- Vector neon overlays (`COASTAL CAFÉ`, `FIT MART — STRONGER YOU`, `Build Muscle / Boost Energy / Stay Healthy / Be Fit`, `FUEL YOUR GOALS`, food neon icons, branded floor runner mat) are rendered cleanly as high-res local `canvasTex` layers.

## 2026-12-19 Body Mechanics Gym Luxury Interior, Fit Mart Concept Facade, Radar & Street Crowd
- **Nano Banana Generated Assets**: `fitmart/protein-power.jpg`, `fitmart/window-benefits.jpg`, `fitmart/chalkboard-welcome.jpg`, `fitmart/card-{protein,coconut,oats,energy}.jpg`, `cafe/card-{coffee,limesoda,idli,bake}.jpg`, `gym_signs/cardio-banner.jpg`, `gym_signs/stair-wayfinding.jpg`.
- **Quota Note**: `gemini-nano-banana-3` reached HTTP 429 (`RESOURCE_EXHAUSTED`) during the final Gym batch; remaining brushed-obsidian & champagne-gold Gym signage (`reception-hero.jpg`, `strength-mural.jpg`, `reception-header.jpg`, `gym-floor-wayfinding.jpg`, `lift-sign.jpg`, `window-lanes.jpg`, `poster-lift.jpg`, `poster-conquer.jpg`) were rendered locally via Pillow using bundled `barlow2.ttf` and re-graded project athlete imagery (removing third-party logos).
- **Local Motion Graphic Reels**: `fitmart/reel-3d-gym.mp4` (rotating 3D cyan wireframe dumbbell + hex halo) & `fitmart/reel-products.mp4` (Nano Banana product drop showcase).
- **Gameplay Systems**: `src/radar.js` (GTA-VI rotating circular radar minimap with HP/stamina arcs, roads, landmarks, crowd dots, hostile blips), `src/crowd.js` (1,500-persona deterministic roster streamed across 18 active outdoor rigged pedestrians), upgraded pooled directional metallic blade/bullet spark bursts in `src/chapter.js`.
