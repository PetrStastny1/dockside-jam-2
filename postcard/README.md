# Dockside Jam — Postcard Showcase

A fully playable **one-level vertical slice**, made specifically to assess the visual direction and the core convoy puzzle. It is not the previously planned 480-level campaign, and not a portal-approved release. The other review versions remain separate.

## Play
Tap a reachable car to dispatch the automatically selected same-paint convoy. Drag directly across side-adjacent matching cars to select a smaller chain if a ferry or the waiting lane cannot fit the whole convoy. Two ferries each have their own schedule; nonmatching cars enter the five-place holding lane and automatically board when their ferry arrives. A full ferry loaded with one convoy earns a bonus. Invalid selections consume no moves or currency. There is a final score, replay, undo, restart, pause, separate music/effects and reduced-motion options, and English/Czech UI. Personal records save locally under a new key so older checkpoints are untouched.

## Build and verification
Node 20.19+; npm ci --ignore-scripts --no-audit --no-fund; npm run build. Serve dist/ via a local HTTP server. The game has no external runtime dependencies, tracking or advertising. This is the ordinary HTML5 playtest edition; Poki/CrazyGames integrations and actual portal QA are not part of this one-level milestone.

## Visual direction / asset provenance
The art is explicitly photographic **2.5D**, not real-time Three.js. The harbor environment, ferry sprite and distinct independently moved and recolored car sprites were generated with the built-in image tool using the supplied reference. Every car is interactive; locations, ferry capacity, ramps, sinking, departure, arrivals and shadows are calculated live. Original local Web Audio procedural score and effects remain; no third-party music recording or paid external model assets. Runtime assets are optimized WebP, source visual files are retained privately. The owner should confirm rights to the supplied reference before commercial distribution. See ASSET-PROMPTS.md. No portal acceptance or human playtest claim.

## Portal requirements baseline
Reviewed official [Poki requirements](https://developers.poki.com/guide/requirements-quality) and [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/) on 2026-12-26. Responsive full viewport, local assets, touch/mouse/keyboard, and fail-soft storage are the targets of this checkpoint. A later commercial build needs a full SDK/review pass with live portal tools and physical-device tests.

Validation details and measured results: see the final test report.

```sh
npm test                         # exact solver, state graph, seeded policy simulation
npm run build
# Optional independent browser checks with Playwright available on NODE_PATH:
node tests/polish-browser.mjs
node tests/polish-browser.mjs --release
# Promo capture: normal-time native touch recording; requires Chromium, Playwright and FFmpeg.
node promo/capture.mjs
```

## 0.2.1 — Riviera video-reference polish
The owner preferred the 18-second scene at <https://petrstastny1.github.io/ruffo/dockside-jam/scena.mp4>. This revision uses that visual direction while retaining the real convoy rules: 12 cars on 4×3, four scheduled ships, larger clear lane markings, contextual dotted routes, ramp/wake and shared road movement, and a quieter title/score HUD. New save namespace imports only the older language and settings; the old 16-car level remains in Git history. See [QA-POLISH.md](QA-POLISH.md) for measurements and known limits.

## 0.2.2 — navigation correction
Visual-only fix requested after the 0.2.1 playtest: cars point in their legal arrow direction, and both ferry approach/departure paths remain in water rather than passing over the rocky island/lighthouse. Same puzzle and save key. See [QA-NAVIGATION.md](QA-NAVIGATION.md) for validation.

## 0.2.3 — consistent vehicle and ferry scale
Visual correction following the owner's mobile screenshot. The ferry must be sized for actual cargo, and boarding a ship must not cause a car to suddenly shrink. The existing Riviera puzzle and saved progress remain unchanged. See [QA-SCALE.md](QA-SCALE.md) for measurements and verification.
