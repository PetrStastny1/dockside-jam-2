# Dockside Jam 2 — 0.4.6 release audit

Base: `c984cc69d9ecf6d9de63ec1cace186c020da5e6e` (0.4.5). Scope: only the painted quay and synchronous route-planning performance. All 100 board layouts, rules, prices, rewards, texts, original models, waiting locations, camera, ship animation and motion law remain unchanged.

## Painted quay

The original plate has not been replaced by a new picture. The shader uses the original painted asphalt beneath the existing waiting bays and the actual swept vehicle envelope. The worn frames retain the same centres. Decorative poles, ropes, wall and flowers were removed or displaced only where existing routes crossed their paint. Edges retain native texture and foreground decoration outside the sweep. The narrow edges of the two outer P markings now have about 6.6/6.4 CSS px of margin on the 375 px phone-size viewport (before 3.9/3.7).

- 2,963 bank routes, 2,272 routes selected by the reachable state/aid audit, 435,438 logical geometry states and 1,028,008 transitions.
- Final shader SHA256 `7d0370d97ce8a5c4838807cc25e7eb12436eff1b9ed2509763418991ffbffb0f`: three independent GPU sampling runs, each covering 1,169,911 in-frame projected vehicle footprint pixels. Zero unsafe/unclassified pixels; all came from original labeled asphalt. Visual comparison inspected at source-size and three device-size viewports.
- The previous camera and paths already allow 281 route records with at least one vehicle centre knot outside the source-picture bounds. The user required these unchanged. There is no painted surface to audit outside the frame.
- Actual level 1 never has a waiting car, level 10 can occupy P1 but not P5, even with aid use. Level 80 has a legal witness with both P1/P5 occupied after the extra-bay aid. The accompanying gallery labels the requested simultaneous dual-bay views of 1/10 as staged, not genuine reachable gameplay. Genuine rendered snapshots are separate.

See `tests/campaign046/sweeps-readme.md`, `quay-paint-readme.md`, and `evidence/campaign046/sweeps-*.json`.

## Exact route and scheduler representation

Lossless delta coding, only forward certificates in the production runtime, exact endpoint cache, existing speed/arc evaluation, static conservative swept bounds, repeated obstruction and safe suffix reuse, and exact apron computations. No faster vehicle or route fit was introduced.

- 438,796 route knots: bit-identical against 0.4.5; 1,074,185 timed samples at 120 Hz identical.
- 201,312 distinct ticket masks, 19,378,369 route/profile checks; no missing/differing choices. 2,963 apron intervals and 192,595 exact pose comparisons.
- 2,546 actual reservation inputs from all 100 levels at 0.4s and 0.8s cadence were independently replayed and compared in the same Node process. 155,306 matching pose samples; full digest `c20bde52e3131477790f52c26e4eb6ea1a65011ed1267fd3f4df33294822cbde`.
- 23 targeted original regression tests plus new conservative bounds regression passed on the frozen source.
- Original rule/data/asset file hashes and eligibility comparisons are checked separately.

See `tests/campaign046/atlas-readme.md`, `traffic-readme.md` and evidence JSON. These are geometry and deterministic replay results, not physical-device timing.

## Paired performance measurement

Same Chromium 151.0.7922.34 / CDP 4× environment, new browser profile each version, 100 levels × 2 click cadences = 2,168 accepted taps per version. No discarded samples. Time is the synchronous production scene.animate call, not the physical touchscreen or frame display. The precise values from the same host are preferable to comparing earlier measurements done under unknown/different load.

| Tap planning | 0.4.5 | 0.4.6 | Target |
|---|---:|---:|---|
| Median | 5.7 ms | 4.4 ms | ≤10 ms: pass |
| 95th percentile | 70.0 ms | 19.5 ms | improved |
| 99th percentile | 137.0 ms | 38.6 ms | improved |
| Maximum | 642.2 ms | 126.6 ms | ≤40 ms: NOT met |
| >40 ms | 227/2168 (10.47%) | 21/2168 (0.97%) | improved |

Across 200 matched winning runs per version, 189,568 fixed scene-clock frames per version, all movement fingerprints were identical (SHA256 `c9617cffde79a956fa75c3e43fb718b9ddc0aa4abd016000c6f034e436b6fbaf`), including all recorded visible vehicle/ship poses and body rotations. No tap rejected or reverse motion in the matched suite. Levels 1–20 at 0.8s cadence: mean 15.2925s, idle 17.57%, concurrent 58.58%; 21–100: 16.7975s, idle 13.55%, concurrent 69.60%. At 0.4s cadence 91/1084 taps took over 3s to launch, unchanged. No staged delays were hidden and no trajectory or animation speed altered. Maximum latency remains above target; expensive combinations and shared-host GC/OS timing vary. No timing sample was filtered.

Full before/after table and 200 per-level paired rows: `evidence/campaign046/performance-before-after.md`, `performance-levels.csv` and raw JSON.

## Distribution payload

Same Python gzip level 9 on the exact minified JS:
- 0.4.5: 7,054,822 raw bytes / 3,023,192 gzip bytes.
- 0.4.6: 3,200,885 raw bytes / 909,929 gzip bytes (69.9% smaller gzip), production SHA256 `17dd1cb57d681b1ffe8fa65814167f9c0e70e267be4c777cf21b5ddac9866951`.
- CSS and original public assets unchanged. This is measured compression of the JS, not measured network speed or full load size.

## Release regressions

- `npm test` and `npm run test:forward` exited 0 after final source freeze. New scheduler bounds test and original rules, test/assist and 100-level coverage tests included. Clean locked Vite build succeeded. The 35 build files are copied byte-for-byte; the 3 existing promotional videos remain unchanged in docs.
- Independent seed-identical stress against 0.4.5: 400 ordinary + 300 aided games over all 100 levels, 369,445 actual Chromium scene frames, 5,162 physically picked granted taps. Zero refused legal moves, zero OBB/mesh contacts, no rearward episodes above 0.0001 world units (largest numerical drift 0.00004860), no ramp/shore overhangs or entry onto unready ramps. 188 added bays, 200 crane lifts, 199 undos and 85 restarts. Every field of all 200 per-level result rows and all summary fields exactly match the archived 0.4.5 stress run.
- 100/100 solver wins; 21,120 unaided reachable states, all 43,581 legal dispatch edges, 20,225 bay offers and 67,269 crane opportunities unchanged. This demonstrates exhaustive logical-state parity plus finite physical stress, not exhaustive arbitrary real-time input sequences.
- No physical iPhone/iOS Safari or Android testing, physical touchscreen latency, mobile GPU performance, or device FPS measured. No portal acceptance or changes to game rules or audio. A guaranteed worst-case 40 ms on every possible move remains unverified and was not met in the actual measured suite.
- Uninstrumented minified production bundle opened from a nested local path at each of 390×844, 375×667 and 1280×720 for levels 1, 10 and 80: nine screenshots, genuine legal save states, no runtime console error, no external request or QA hooks. Separate staged dual-bay views are explicitly named. Comparison image and screenshot ZIP delivered separately.
- A supplementary native Chrome emulated-touch handler check accepted 42/42 inputs (levels 1, 10, 37, 80) on each production bundle; all stored command IDs matched, zero JavaScript errors. Full candidate pointerup median 28.2ms, P95 95.2ms, max 163.2ms during concurrent software-rendering/safety checks. Conditions differ from the earlier baseline, so these are **not** a matched route-planning benchmark, nor a physical phone result. See `native-input.md`.
- Final production gameplay smoke: native-touch full wins in levels 10, 30 and 80, including queued taps, pause/resume, undo, reload and restart; saved level/wallet remained correct, scores and coins were awarded. All 3 passed with no console errors or external requests (`evidence/campaign046/visual/native-smoke.json`).
