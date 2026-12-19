# Sound design and asset manifest

## Procedural bank (implemented)

`src/sfx.js` synthesizes every effect locally with Web Audio: no samples, no
network, no licence risk. Channels: voice, ambience, equipment, footsteps,
combat, ui. A 28 ms per-name guard prevents double triggers.

| Event | Sound | Where |
|---|---|---|
| Pistol fire | `gun` (noise burst + falling body + tail) | chapter strike |
| Punch / kick | `punch`, `kick` | chapter strike |
| Bat swing | `bat` | chapter strike |
| Chappal slap | `chappal` | chapter strike |
| Hit confirm | `hit` | chapter strike on target |
| Station start | `plates`, `treadmill`, `bike` | `startExercise` |
| Set complete | `uiConfirm` | `finishStop` |
| Dialogue open / close / select | `uiOpen`, `uiClose`, `uiSelect` | dialogue functions |
| Entrance door | `door` | gym update |
| Elevator arrival | `ding` | available for lift events |
| Relay start / result | `relayStart`, `relayDone` | available for story events |

Settings → Volume now updates the bank live (`volumechange` event).

## Combat audio state (Phase 3)

NPC confrontations play the same filtered strike bank at the contact event; the
player's guard changes the impact timbre and reduces damage to 25%.

## Sourced samples

`SAMPLE_SOURCES` in `src/sfx.js` maps a name to a URL; dropping a licensed
file in makes it replace the synth version with no other code change. It is
empty: **no external sounds were downloaded.**

Pixabay (`https://pixabay.com/sound-effects/`) returned HTTP 403 to automated
access from this machine, and audio suitability cannot be verified without
listening. Downloaded assets are therefore **BLOCKED**, not skipped.

When assets are added, record for each: asset id, original filename, source
URL, contributor, download date, licence, format, duration, sample rate,
intended use, modifications and project path. Do not redistribute the raw
files as a standalone pack.

## Spatial audio

Not implemented: the bank plays non-positional 2D audio. Three.js
`PositionalAudio` for nearby speakers/machines is a documented next step.
