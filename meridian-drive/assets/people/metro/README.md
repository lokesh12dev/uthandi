# Uthandi cast

Adapted from [Avatar Studio](https://github.com/memoriesrohit/avatar-studio/tree/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models) by Rohit Biradar, based on the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox). See LICENSE and THIRD_PARTY_NOTICES.md for the MIT notices.

Run `uv run --with pillow python tools/prepare-street.py SOURCE_DIRECTORY` from meridian-drive. Place copies of the original files named NAMEalt.glb alongside NAME_outfit.glb for the separate tee, skin, shoes and trouser meshes. Ryan uses the shirt variant. Unused meshes, face morphs and excess animation tracks were removed and textures reduced to at most 768 pixels. The original Idle, Walk, Wave, Talk, Phone and Argue clips are retained.

## Motion credits

[Open Motion Project, ACCAD/The Ohio State University](https://accad.osu.edu/research/motion-lab/system-data), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The [Male 2 archive](https://accad.osu.edu/sites/accad.osu.edu/files/Male2_bvh.zip) supplies E1 JabLeft, E4 CrossRight, G17 PushKickLeft and G18 PushKickRight. The clips have been cropped, centered and retargeted with fist poses. Other action clips use the existing Quaternius CC0 animations.

Rebuild action.json from meridian-drive in this order. The first command overwrites the captured strikes with base clips. The second installs the captured strikes.

```sh
node tools/street-motion.mjs
node tools/accad-motion.mjs /path/to/Male2_bvh.zip
```
