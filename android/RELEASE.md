### Download the full offline game

- **[Download for Mac · ZIP · 252 MiB](https://github.com/lokesh12dev/uthandi/releases/latest/download/Forge-Uthandi-Mac.zip)** · [Mac checksum](https://github.com/lokesh12dev/uthandi/releases/latest/download/Forge-Uthandi-Mac.zip.sha256)
- **[Download for Android · APK · 249 MiB](https://github.com/lokesh12dev/uthandi/releases/latest/download/Forge-Uthandi.apk)** · [Android checksum](https://github.com/lokesh12dev/uthandi/releases/latest/download/Forge-Uthandi.apk.sha256)

**Mac** · Requires macOS 14 or newer. Unzip the download, move Forge Uthandi to Applications, open it and select Play on Desktop. Includes the game files, characters, vehicles and audio for offline use. The first launch may take time to compile graphics shaders. Use Control–Command–F for full screen.

The Mac app contains Apple silicon and Intel builds. Gameplay was tested on Apple silicon. The app is locally signed and has no Apple notarization. If macOS blocks it, [play in your browser](https://uthandi.vercel.app/play.html?controls=desktop). [Mac build source](https://github.com/lokesh12dev/uthandi/tree/v2.2.0/macos)

### Changes in 2.2.0

- The power wheel previews a power as you touch it. Drag into the center to cancel. Keyboard users can browse with the arrow keys and select with Enter.
- Gun returns to the last firearm used. Firing keeps the scope active. Selecting fists gives Attack back to melee, and a quick guard returns to the selected power.
- New shield throw and catch gestures, a dash pose, launch and healing effects, and paired teleport gates. Storm Hammer retains its one-handed spin and return.
- Offline builds use higher-resolution character and BMW textures with optimized meshes. Mac includes the 4K rim map. The Android version keeps a smaller rim texture to limit memory use.
- Mobile Ultra renders the world directly, staggers shadows and reflections, and adapts resolution to frame times. The target is 60 FPS. Performance varies by device, scene and temperature.

### Android compatibility

- Android 8 or newer with a recent Android System WebView, WebGL 2 and OpenGL ES 3.0. Device support and performance vary.
- Open the downloaded APK and review the Android install prompt. Installing over the previous signed version keeps your app settings.
- New Android installs start on Balanced. Existing settings are preserved. Try Smooth for lower-end phones or High and Ultra for more detail. Show FPS displays frame rate and the 95th percentile frame time.
- Tap Powers or slide to a sector and release. Slide back to the center to cancel. The steering wheel uses Forward and Reverse.
- Play online with [mobile controls](https://uthandi.vercel.app/play.html?controls=mobile) or [Mac and desktop controls](https://uthandi.vercel.app/play.html?controls=desktop).

The APK runs the bundled WebGL game in Android System WebView. The checksum file is provided beside it.
