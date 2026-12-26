# Dockside Jam 2: Harbor 1 review distribution

This is a private-development review milestone of the first harbor, not the full game, portal submission or approval. No commercial advertising ID, contracts, payments, player account, analytics service or third-party game assets are required.

## Dependencies and runtime

- Three.js 0.180.0 pinned; MIT copyright/licence included at licenses/three-MIT.txt. The model/lighting/render system and locally generated original artwork are our game implementation, not a third-party asset collection.
- Vite 7.1.12 pinned; development/build tool only. Lockfile pins transitive development dependencies. All runtime JavaScript, fonts (if any), textures and music must be served from the same package or generated locally.
- npm ci and then npm run build produces dist/ with relative paths, suitable for a local HTTP server or later approved project Pages. npm run dev starts a loopback-only server. iOS Safari can play a private HTML5 hosted URL; downloading HTML to Quick Look does not test the Safari runtime.
- npm run build:poki, npm run build:cg-basic and npm run build:cg-full produce physically separate out/ subdirectories. Preview code includes no remote SDK or ad driver. Only each edition's own SDK code is compiled; CG Basic has no ad driver. These commands aid local simulated testing and do not upload, publish or assert commercial readiness.
- npm run verify:preview validates the built local relative asset references, byte count (internal cap 8 MB), hashes, and absence of unrelated SDK code. Example to inspect the separate local package: node tools/verify-preview.mjs out/poki poki.
- After building, npm run test:portal checks platform lifecycles, ad callbacks, pause/unmute safety, Data read/write/account migration, local storage denial and no preview advertising. Browser testing separately must inspect layout, touch, console, site subpaths and GPU performance.

## Current official documentation reviewed

Reviewed public documentation on 2026-12-26. Portal account-only requirements and real live advertising remain unverified.

| Portal | Local implementation | External checks later |
|---|---|---|
| Poki | [HTML5 SDK](https://developers.poki.com/guide/sdk-html5); bounded initialization and fail-open startup, loadingFinished, actual gameplay start/stop, ads only via transition chosen by UI, strict positive rewarded result. No app-controlled ad interval or forced timeout after an actual ad. | [Requirements](https://developers.poki.com/guide/requirements-quality), [Inspector](https://developers.poki.com/guide/inspector), correct partner callback timing, real ads, consent, real human playtests. Consider [exclusivity/partnership types](https://developers.poki.com/guide/revenue-deal-types) before publishing anywhere. |
| CrazyGames Basic | [Current launch grades](https://docs.crazygames.com/requirements/intro/) and [SDK](https://docs.crazygames.com/sdk/intro/). Basic includes loading/gameplay events, host mute, locale, Data, cloud account switching; **no** ad request code. Local tests use doubles, not venue approval. | Signed-in Preview/QA tools, safe-area variables in real app, host environment, Full invitation and current launch checklist. |
| CrazyGames Full | [Ads](https://docs.crazygames.com/sdk/video-ads/), [game](https://docs.crazygames.com/sdk/game/), [storage](https://docs.crazygames.com/sdk/data/). Ad callbacks end the input lock; duplicate/error handling; no reward on failure. Data size guard and read-before-write prevent replacing existing account state with blank state. | Current [technical limits](https://docs.crazygames.com/requirements/technical/) and actual live SDK. Full is not an entitlement granted by Basic. |
| Universal preview | No SDK, external ads, tracker or network account. All resources are local. | Actual target devices; host licensing, permissions, usability and platform-specific rules if a new release is approved. |

No ads are needed for gameplay or unlocking. At this first harbor review only, no commercial invitation/CTA is required. Future portal UI must explicitly ask to continue, preserve pause while hidden or advertisement active, restore only the pre-break audio state, and render rewarded offers distinctly and voluntarily. No ads should happen in the first experience.

## Audio

“Harbor Glass” is an original synthesized 8-bar score at 78 BPM built from independently composed open chord voicings, soft bell-like partials and brushed percussion. Vehicle/ferry movement, mechanical dock latch, splash, bell, invalid tap, undo and success are original procedural effects. No recording samples, protected melody or external service. Logical SFX/music settings are independent; host mute and background/advertisement state must override both. A local WebAudio graph check can verify signal and mute behavior but not subjective sound quality or real iPhone output.

## Evidence standards

A headless Chromium/software GPU score is not a measurement on common physical phones. Logical progression, UI usability, actual human fun/retention, visual polish and 60 FPS physical-hardware performance are distinct. At this stage do not advertise portal approval, guaranteed support, completed campaign or guaranteed commercial performance. Verify actual size and hashes for the final candidate separately.

CrazyGames app safe areas use its SDK's --safe-area-inset-top/right/bottom/left variables; a standalone browser may fall back to env(safe-area-inset-*, 0px). See [native app guidance](https://docs.crazygames.com/resources/crazygames-app/). Preview mode does not request these external values. SDK master mute always overrides local SFX and music options. The SDK account Data adapter is not intended to fall back to an unrelated browser/localStorage account after a failed cloud read.

Optional browser tooling: provide Playwright 1.62.1 via a temporary Node installation or NODE_PATH and installed Chromium. QA_CHROME may explicitly select a compatible executable. Run npm run qa:audio for original synthesis/mute evidence; browser package smoke is tests/packaged-browser.mjs. No Playwright browser or library ships in dist.

## Development-iteration evidence (before freeze)

- 19 mandatory unit/regression test groups pass, including the 13 core/harbor groups and six platform adapter groups. Node 24.24.0 was used locally. No remote SDK was contacted by these tests.
- The initial 7-case real Chromium nested-iframe matrix passed: four local/mocked editions, two deliberately blocked SDK cases, and denied local storage. Per-HTML hashes and expected browser network errors are recorded in docs/evidence/packaged-browser-iteration.json. This was an intentionally evolving development tree, not proof that the eventual distributable is byte-identical.
- A clean source-only copy installed from the pinned offline npm cache and built byte-identical preview contents (that snapshot's index SHA-256 ba244d72b9fe491723039108cd637f96adcd98d8ef7d9ab7d202f5e1971038b7). The actual frozen build must be verified separately.
- Headless Chromium measured nonzero synthesis for both original music and effects individually, with muted master output at zero and both-off effectively zero. Exact audio-source hash in docs/evidence/audio-browser.json.
- Preliminary software-WebGL performance data in docs/evidence/performance-iteration.json are during overlapping QA; reported gaps are rAF callback samples, not presentations. They show software GPU throughput well below physical 60 FPS goals. Renderer optimization (reduced texture bake, cached static shadow, compressed material groups and lower mobile DPR) followed. No stable real-device frame rate claim is supported until physical mobile testing.

## Frozen Harbor 1 review package — verified 2026-12-26

Final preview index SHA-256: c5a65535520700683cfa1a52c11902bdee9fe70c5425b18b8f66bbe00d48070b. JavaScript SHA-256: 54ca9bbfcf7e6e9281b8ef25b428df47cf8283241fff9837b894ad8f6bcf5142.

- 625,357 uncompressed bytes across four files. ZIP 172,296 bytes, SHA-256 c1dbfaec7d2ad3c8ef30ccd9162ab182fb8165bdf0a1b717f8ca76ecb046a8c0. Well below the 8 MB internal initial-package target. No SDK, external material request, or QA state observer in preview.
- Both CrazyGames builds and Poki local release-candidate packages were built separately, statically verified, ZIP reopened/extracted and all per-file SHA checks matched. See final *-manifest.json evidence, and delivery/SHA256SUMS.txt. The earlier real browser SDK-mock matrix is development-stage evidence; no claim that these local RCs are live portal-approved. First harbor review uses only the SDK-free preview.
- Exact reopened preview ZIP served from a nested local HTTP path, unmodified normal-time play. Chromium 159 Linux, emulated 390×844 mobile touchscreen. Two actual taps on visible red and blue convoy respectively emptied both dock badges, displayed the three-star Bon voyage result with +91 coins, and Next opened H01-02. Zero JS/console errors or external requests. First logical ferry departure observed 4.010 s after first touch; visible win 14.814 s after first touch. Host software contention, protocol input overhead and animation timings are not physical-phone latency. Evidence: production-native-smoke.json, production-first.png, production-first-won.png. No QA observer or fake time was used.
- Platform/core regression test log: automated-unit.log, 19/19 pass. Original audio analyser: audio-browser.json. Independent campaign/viewport checks and remaining concerns are in QA.md.

### Final exact local performance probe

The reopened ZIP was also served from /harbor/ with local HTTP cache disabled, emulated 4 Mbps and 80 ms latency. Chromium Linux used SwiftShader **software WebGL**, not a phone's GPU. QA/video render jobs were closed before sampling. The app deliberately throttles ambient idle rendering to 24hz; a requestAnimationFrame callback is not the same as a submitted WebGL frame. Local probe records both observed callbacks per real wall time and approximate frames that submitted draw calls. The 2-second steady and 2.3-second first-convoy sample windows are short. Input-to-next sampled callback is a single software sample, not physical display latency.

| View | Effective canvas | Cold to ready | rAF/s steady | WebGL submission frames/s steady | rAF/s first convoy | WebGL submission frames/s first convoy | Input to next sampled callback |
|---|---|---:|---:|---:|---:|---:|---:|
| 390×844, requested DPR2 | 507×1097, DPR1.30 | 4.562 s | 12.48 | 4.49 | 2.10 | 1.68 | 482.1 ms |
| 836×470, DPR1 | 836×470 | 3.353 s | 9.92 | 3.47 | 1.69 | 1.27 | 374.6 ms |

Both loaded 625,176 HTTP bytes, with no unexpected external requests or JS errors. Raw observations: docs/evidence/performance.json (exact index hash above). Prior CPU-throttle and dense level probes are in performance-iteration.json, explicitly not the exact final revision. Latest actual level 5 WebGL observation at DPR1: 182 draw calls /169,199 triangles portrait, 256 /178,155 landscape, independent QA viewport evidence. Static shadows, material batching and mobile DPR cap reduce cost, but **the 60 FPS physical-device goal is not demonstrated**. The slow local software rendering is an unresolved performance-validation concern and must not be presented as an actual iPhone frame-rate measurement. Test on real iPhone Safari / Android Chrome before expanding or submitting. The owner is being asked to play this 10-level representative harbor before any content expansion.
