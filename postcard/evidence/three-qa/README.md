# Independent 3-D acceptance test

The integrity check does not reuse the route planner’s separation or water tests. It taps real car locations via Playwright’s touch device and independently reads the transforms of the actual Three.js objects. No save game, rule state or win flag is injected. Only the QA build exposes the read-only review data and fixed-step scaffold. The separate release smoke test uses no app hooks or clock overrides.

## Replay
From `postcard/`, install its locked dependencies. To run the external tests, make `playwright` available to Node and set `QA_CHROME` to an installed Chromium/Chrome. Python 3 requires NumPy, SciPy and Pillow. No external service or uploads.

```sh
npm ci
npm test
VITE_REVIEW_QA=1 npm run build -- --outDir /tmp/dockside-review
QA_BUILD=/tmp/dockside-review QA_OUT=/tmp/owner-route node tests/three-browser.mjs
QA_BUILD=/tmp/dockside-review QA_OUT=/tmp/other-route QA_PLAY=solver node tests/three-browser.mjs
npm run build
QA_BUILD=dist QA_OUT=/tmp/native node tests/three-smoke.mjs
```

All 30 nominated simulation steps per second are sampled, regardless of software GPU throughput. Body SAT uses the specified 0.45×1.03 footprint **and** a conservative 0.493599×1.060186 rectangle (actual fitted mesh bounds). Ramp checking clips each rotated body to the unsupported gap from quay to stern, then checks against the 1.38-wide plank. Bow and stern can extend past the ramp when they are already above road or deck. All visible meshes, including cars transported on moving ships, are tracked. Heading-change monitoring catches flips even when no cars touch. The car root’s scale is checked at each step.

For ships, the real (decoded, indexed) hull triangles and the vessel’s world transform include heave, pitch and roll. Intersect the actual triangle mesh with the water plane, project the conservative convex waterline into the original sea mask with the real camera, rasterize **all covered pixels**, and check water luminance (dark <128 of 255). Moored ballast samples are excluded from the land test, not from ship/ship separation. Completely offscreen samples are counted separately.

`three-browser.mjs` issues a real WebGL draw every 30th fixed step by default. Set `QA_RENDER_EVERY=1` for all steps. Neither fixed-step capture nor headless Chrome/SwiftShader can substantiate a phone FPS claim. The ordinary release smoke test uses the real browser animation clock, framebuffer, keyboard, touch and mouse, checking EN/CS, pause, restore, undo, restart, screen layout, the clean seven-tap win, console and network.

Reports beginning `iteration-` are historical regression evidence, not the current release. Separate output folders allow rerunning either witness without overwriting earlier evidence.
