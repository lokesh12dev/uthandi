# Forge Uthandi for Mac

This offline app uses the system WebKit engine on macOS 14 or newer. It includes both Apple silicon and Intel executables. The game assets come from the same build as the web edition, including the original M8, Ultra skies, music, missions and powers. The Mac build starts with desktop controls.

## Installation

Extract Forge-Uthandi-Mac.zip, move Forge Uthandi.app to Applications, open it and select Play on Desktop. Use Control–Command–F for full screen, Command–R to reload and Command–Q to quit. Initial shader compilation can take some time.

The public Mac package uses an ad hoc signature. It is not Apple notarized. If macOS blocks it, [play in the desktop browser](https://uthandi.vercel.app/play.html?controls=desktop).

## Build and check

Run from the repository root on macOS with Xcode Command Line Tools, Node.js and Python 3 installed.

```sh
bash macos/build.sh
python3 macos/package.py
```

The packaging test extracts the ZIP, checks both architectures, verifies the signature, compares every file, then opens the extracted app for a short gameplay check. Keep the app visible while it runs. The screenshot goes to work/mac-game.jpg. The archive and SHA-256 checksum are in outputs.

A local HTTP listener serves the bundled game files only on 127.0.0.1 while the app is open. It tries to reuse its last port for saved settings. A port change creates a fresh WebKit storage origin. The app does not require a separately installed browser or server.
