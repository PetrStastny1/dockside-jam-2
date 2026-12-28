# Dockside Jam 0.4.5 – uncut native-input game footage

Run from `postcard/` after a clean production build (`npm ci && npm run build -- --outDir dist-v045`). A supported Chromium with WebGL 2, Playwright, FFmpeg and ffprobe are required. The recorder modifies **no** production sources. For headless Linux with no window-manager session, use the matching Chrome-for-Testing **headless shell** with SwiftShader; set `QA_CHROME` to its executable.

```
PROMO_BUILD=dist-v045 PROMO_FPS=25 PROMO_LEVELS=10,30,80 \
  QA_CHROME=/path/to/chrome-headless-shell \
  node tests/campaign045/media-capture.mjs
```

A fresh browser origin per level seeds only previously cleared levels to navigate to the requested stage. All actions on the selected stage are actual touchscreen taps on the production UI (solver chooses car IDs, but never changes game state). The capture verifies the selected level, confirms each click was accepted via the normal saved-attempt state, waits for the real win/award and includes its first 0.9 seconds. Each MP4 starts before the first tap and contains every rendered frame through victory, encoded in chronological order. There are no joins, crossfades, cuts, inserted frames, speed ramps or retiming after capture. Three separate clips avoid claiming seamless transitions between nonconsecutive levels. Timebase: one second of game time equals one second of video. The original game's own WebAudio graph and effect calls are rendered offline at 48 kHz stereo; no added music or foley. This is native-input Chromium playback, not footage from an iPhone or a claim about a real device's frame rate or speaker output.

Reports include the captured production bundle SHA-256, native tap IDs and times, actual victories, console errors, picture frame counts, MP4 hashes, decoded loudness and three review-frame positions per level. Final files must pass full FFmpeg decode and matching audio/video durations, and actual start/middle/end frames must be reviewed.

For interrupted captures, rerun with the same output directory, build and FPS. Each complete take has its own verified report containing the immutable production JS hash and video hash; the runner validates the full decode before reusing a take. Set `PROMO_EXPECT_SHA` to the final JS SHA-256 to guard against inadvertently filming an old or mutable build. Rehearsals are always placed in a distinct temporary directory and never delivered or shipped as evidence of 0.4.5.
