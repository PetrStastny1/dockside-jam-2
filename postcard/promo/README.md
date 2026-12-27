# Postcard Crossing · gameplay recording

The MP4 is a single continuous run of the playable puzzle, not a render of the reference film. A fresh Chromium mobile-emulation context receives genuine touch and drag gestures. An observer-only build exposes the same game state and the car hit positions; the harness checks every move against the deterministic rules. It does not write browser game state or alter animation or wall-clock speed. No soundtrack, synthetic frames, speed ramps, cuts, or device-performance claims.

Run from the project directory after installing dependencies. Node must be able to resolve Playwright (a local installation or NODE_PATH); set QA_CHROME to the Chrome/Chromium executable and install ffmpeg and ffprobe on PATH:

```sh
QA_CHROME=/path/to/chrome node promo/capture.mjs
```

Output: `Dockside-Jam-gameplay.mp4`, `capture-report.json`, and three JPEG frames decoded from the finished MP4. The comparison uses the game's actual production rendering at 540×960 CSS pixels. Delivery is 720×1280 H.264, SDR BT.709 limited-range YUV420p, no audio, MP4 fast start. Frames are sampled on a 30 fps output timeline at their measured compositor presentation times; 30 fps metadata is not a claim that the source browser delivered 30 unique frames every second.

Verify the finished media and its capture report with:

```sh
node promo/check-video.mjs
```

This re-decodes the entire MP4, checks its checksum and container/stream constraints, and fails for unexpected black intervals or a capture that did not win. The browser trace in `capture-report.json` includes the source file hashes, each committed native input, seats delivered, the peak waiting count, final ferry totals and verified local results.

Navigation revision: the capture also emits thirteen additional real frames at fixed wall-time intervals, covering ferry departure/arrival and the final board. These are inspection evidence alongside the renderer's geometry-specific tests.

Scale revision: the default seven-move recording reaches the reported 8/12 state through six gestures (one green car on the five-place ferry, the four other greens still on the lot). The interaction pauses, without pausing the game clock, so the cars can finish boarding and their scale can be compared on screen. The final four-car convoy finishes the same puzzle. `scale-comparison.jpg` is a frame decoded from the resulting MP4 shortly before the final tap.
