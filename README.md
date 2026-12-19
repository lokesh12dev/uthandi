# Forge · The Last Set · Uthandi

An original, browser-playable 3D training & driving game set in Uthandi on Chennai's East Coast Road.

You play as a local strength athlete in a number `7` jersey: check into **Body Mechanics Gym**, train across 15 working stations, hang out at the **Coastal Café** and **Fit Mart**, then step out onto a living ECR street with an 800-resident crowd, traffic, a driveable BMW M8, and an escalating police response (**Unit 07** / **Unit 11**).

Built with Three.js, no bundler: plain ES modules served straight from disk.

## Run

```sh
cd meridian-drive
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765/> in a WebGL-capable desktop browser (Chrome recommended).

## Controls

| Key | Action |
| --- | --- |
| `W A S D` | Move / drive |
| `Shift` | Run · `X` Sprint |
| `Space` | Jump |
| `V` | Third / first-person camera |
| `C` | Hold for the close front portrait (on foot, unarmed) |
| `Q` | Tool wheel (weapons, bat, chappal, torch, reset) |
| `J` | Attack / fire · `K` Kick |
| `RMB` | Aim down sights / block |
| `T` | Sparring bout |
| `F` | Enter / exit the BMW |
| `E` | Interact |
| `B` | Toggle voices |

## Tests

Start the local server first, then with Playwright available and `CHROMIUM_PATH` pointing at Chrome:

```sh
export NODE_PATH=/tmp/bmaudit17/node_modules
export CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
node tests/district.cjs
node tests/gym.cjs
node tests/live-fps.cjs v5-live
```

Run one browser at a time. `work/` holds captured verification frames and the recorded FPS samples.

## Layout

- `meridian-drive/` — the game (`index.html`, `src/`, assets, docs, tools)
- `tests/` — integration, gym and live FPS suites
- `work/` — captures and measured performance samples
- `meridian-drive/last-set/` — the preserved earlier build
- `Food snaps/` — unrelated local material kept as-is

## Credits & licenses

See [credits.html](meridian-drive/credits.html), [OPEN_SOURCE_ASSETS.md](meridian-drive/docs/OPEN_SOURCE_ASSETS.md) and the per-asset notice files. Third-party assets keep their own licenses (MIT, CC BY 3.0, CC BY 4.0, CC0-1.0, OFL); the game itself is © M. Lokesh.

Created & developed by **M. Lokesh** · <https://theycallmelokesh.vercel.app/>
