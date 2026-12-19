# BODY MECHANICS — Final QA Report

Date: 2026-12-19 · Build: post-audit fixes (D01–D16) · Harness: headless Chromium desktop 1280×720 + mobile touch, local server :8765. Companion docs: FINAL_DEFECT_REGISTER / VISUAL / GAMEPLAY / CODE / PERFORMANCE audits. Evidence: `docs/shots/` 01–10.

## Original MERIDIAN regression — all PASS

Intro menu · Map (8 depots incl. Body Mechanics pin 08) · Weather switch · Settings · Controls · Fast travel · Driving + nitro readout · Walking · Third-person toggle · Pause/Esc · Mobile touch pad + pause. 0 console errors, 0 page errors, 0 failed requests in final run.

## Body Mechanics — verified this audit

Exterior (road/lot/entrance) · Reception dialogue incl. check-in state · Stairs with real keys (0.02→3.62 m) · 14 stations (approach/grip/reps/exit screenshot-verified per station) · Occupied-station notice · Trainer spotting · NPC independent schedules over 3×60 s watches (incl. full lobby→stairs→hall routes) · Exercise cancel (E/Space) · Pause during dialogue · Mobile prompt/finish.

## Completion checklist

| Item | Status |
|---|---|
| Original game preserved (menu/drive/walk/camera/map/weather/nitro/pause/settings/mobile) | PASS |
| Port 8765, single portal/frontend/world core | PASS |
| No reused failed-project assets (hash/diff audit; only CC0 downloads + procedural) | PASS |
| Building in existing world (site (40,−280), road access, parking, entrance) | PASS |
| Exterior matches references (sign/glass/canopy/timber/neighbours) | PASS |
| Interior matches references (reception/cables/racks/mirrors/treadmills/columns/LED) | PASS |
| Equipment correctly positioned, collision + occupancy | PASS |
| Distinct characters (8 CC0 models, tints/scales) | PASS |
| Player walk/run/third-person + exercise posing (IK grips verified) | PASS |
| Bench/squat/dumbbell/cable/lat/row/leg/cardio/mat exercises functional | PASS |
| NPC independence (receptionist/trainers/members, schedules, spotting) | PASS |
| Reception + trainer + member conversations | PASS |
| Drive→park→enter→workout→exit→return-to-car flow (real keys) | PASS |
| Performance measured (headless; real-GPU 60 FPS not claimed) | PARTIAL |
| Character visual fidelity (stylized low-poly CC0; no facial animation) | PARTIAL |
| Lift (call/enter/ride both floors) + stair wayfinding | PASS |
| Driveway guardrail gap + vehicle-proof entrance doors | PASS |
| Mirrors (env-map panels, not planar reflections) | PARTIAL |
| Bench/mat foot-hand silhouettes (D15) | PARTIAL |
| NPC↔player collision | FAIL (documented; walk-through possible) |
| Photorealistic humans / mocap exercise clips | FAIL (not obtainable under verified permissive licenses in this pipeline; documented) |

## Remaining limitations

Stylized characters, env-map mirrors, no NPC–player collision, minor foot/hand silhouette imperfections (D15), headless-only performance numbers. Everything else above was exercised end-to-end after fixes and re-verified in the final regression run (0 errors).
