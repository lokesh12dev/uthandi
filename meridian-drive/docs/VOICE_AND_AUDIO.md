# Voice and dialogue system

## Current release

See [the club audit](Gym-audit.md) for current counts and the verified AI Studio browser session. The original 400 Microsoft recordings remain available. The 21 newer Gemini takes include all eight tour lines. Open tools/voice-review.html on the game server to audition them.

## Historical status before the browser recording session

| Item | Result | Evidence |
|---|---|---|
| Voice registry for all 10 NPCs | **PASS** | `src/voices.js`; each character has a preference list, pitch, rate, Tamil voice and style |
| Data-driven dialogue library (EN + Tamil) | **PASS** | `src/dialogue.js`: 90 topics, 180 EN + 180 TA lines, 40 openings (22 turns per NPC); `validate()` returns no issues |
| Dialogue graph validation | **PASS** | `node tools/export-dialogue.mjs` fails on missing metadata, EN/TA count mismatch, duplicate ids or English pasted into Tamil |
| Production manifest (400 lines) | **PASS** | `assets/audio/voice/manifest.json`, 220 EN / 180 TA, 10 speakers with Gemini voice ids |
| Gemini TTS generation | **BLOCKED** | AI Studio's TTS playground demands a paid API key (billing), and no `GEMINI_API_KEY` exists. `tools/voicegen.mjs` is complete and dry-runs; it calls `gemini-3.8-flash-tts` once a key is supplied |
| Neural TTS via edge-tts | **PASS** | `tools/tts-generate.mjs` rendered 400/400 manifest lines (15 MB MP3) with 10 distinct Microsoft neural voices (en-IN Neerja/Prabhat/NeerjaExpressive, en-US Aria/Guy/Jenny/Michelle, en-GB Ryan/Thomas, en-AU William; ta-IN Pallavi/Valluvar). 396 unique lines are indexed; 4 collapse as duplicates |
| Recorded audio playback | **PASS (code), untested with real files** | `chapter.speak()` prefers `assets/audio/voice/index.json` entries, falls back to system speech |
| Distinct character voices | **PASS** | 10 distinct neural voices in the generated set; 10 distinct installed system voices as fallback |

## Voice registry

| Character | Gemini TTS voice | Style | System-voice preference |
|---|---|---|---|
| Aisha | Aoede | warm, professional, attentive | Samantha → Karen → Moira → Tessa |
| Mira | Kore | confident, motivating | Karen → Moira → Samantha |
| Dev | Orus | dry, practical | Daniel → Fred → Ralph |
| Rohan | Puck | friendly, energetic | Rishi → Junior → Ralph |
| Kabir | Charon | relaxed, wry | Fred → Ralph → Daniel |
| Sana | Leda | focused athlete | Moira → Tessa → Karen |
| Vikram | Fenrir | experienced, direct | Ralph → Daniel → Fred |
| Arun | Zephyr | curious beginner | Junior → Rishi → Ralph |
| Nila | Callirrhoe | warm, practical | Tessa → Samantha → Karen |
| Isha | Autonoe | chatty, upbeat | Kathy → Samantha → Tessa |

Tamil uses the installed `ta-IN` voice (Vani) for system speech; Gemini TTS
handles Tamil natively once generated. Tamil lines exist for every topic;
Aisha's reception menu labels themselves remain English (partial coverage).

## Generating audio

```sh
cd meridian-drive
node tools/export-dialogue.mjs            # rebuild the manifest from dialogue.js
GEMINI_API_KEY=... node tools/voicegen.mjs --limit 4
GEMINI_API_KEY=... node tools/voicegen.mjs --lang ta
```

Output is 24 kHz 16-bit mono WAV under `assets/audio/voice/`; the tool writes
`index.json` (`"Speaker|exact line" -> file`) which the runtime reads. Never
commit the key. Model can be overridden with `GEMINI_TTS_MODEL`.

## Known limits

- No real audio was generated here (no credential), so voice quality,
  intelligibility and Tamil pronunciation are unverified.
- Line count is 22 turns per character (9 topics × 2 + 4 openings), still
  below the 25–40 target.
- Delivery is system TTS until the Gemini clips exist.
