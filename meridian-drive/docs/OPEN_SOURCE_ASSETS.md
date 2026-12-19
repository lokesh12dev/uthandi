# Character and vehicle sources

| In game | Source and terms | Changes |
| --- | --- | --- |
| Player, gym, civilians and officer | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) via [Avatar Studio](https://github.com/memoriesrohit/avatar-studio), MIT | Player uses Luca with reshaped limbs and chest, a numbered jersey and selectable colors. The officer uses Ryan with a uniform and attached equipment. |
| Four fighting clips | [Ohio State ACCAD Open Motion Project](https://accad.osu.edu/research/motion-lab/system-data), CC BY 3.0 | Retargeted jab, cross and two push kicks. See [cast build instructions and notices](../assets/people/metro/README.md). |
| Athletic run clip | [CMU Graphics Lab Motion Capture Database](https://github.com/una-dinosauria/cmu-mocap) subject `09_04`, retargeted by `tools/retarget-mocap-run.mjs` | One seamless stride loop (3.62 m/s) aimed segment-by-segment onto the Rocketbox rig, hip-joint pelvis basis, grounded planted shoe, plus two-hand pistol/rifle aim & trigger-pull clips. CMU mocap data was created with NSF funding; retain the database acknowledgment. |
| Firearms (Pistol, AK-47, SMG, Carbine, Shotgun) | Quaternius via Poly Pizza / [deadops-cleanroom](https://github.com/andrewnakas/deadops-cleanroom/blob/main/assets/LICENSES.csv), CC0-1.0 | Normalized in Blender (`assets/weapons/*.glb`), PBR metallic/roughness tuned, grip pivot + barrel muzzle/foregrip metadata exported in `manifest.json`. See [weapon credits](../assets/weapons/CREDITS.md). |
| Unit 07 & Unit 11 | [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), Eric Chadwick, Darmstadt Graphics Group GmbH, CC BY 4.0 | Patrol paint, lightbar, markings, glazing, steering and wheel animation in src/unit07.js. Multi-unit squad and officer-down replacement in src/patrol.js. The older Kenney cruiser is unused. |
| Player BMW M8 | [blakebella](https://sketchfab.com/blake2theback) | Existing asset retained. Check its specific redistribution terms before publishing. |
| Traffic | [Vehicle credits](../assets/traffic/CREDITS.txt) | Includes CC BY 4.0 assets. |

The police and sports FBX texture downloads from the upstream library were incomplete. The playable models use the rigged Avatar Studio conversions. Keep all notices when redistributing. Individual asset permissions do not establish a license for the entire game.
