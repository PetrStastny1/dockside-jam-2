# Dockside Jam 2 — 0.4.7

Base: `1e959da45451447e12410a27e6fd4ab77867bd71` (0.4.6). Original painting reference: `c984cc69d9ecf6d9de63ec1cace186c020da5e6e` (0.4.5).

This is a strictly visual revision prompted by the owner after approving 0.4.6 traffic and computation. The previous request to paint asphalt beneath every possible swept path has been withdrawn; rare crossings of the decorative original painted scene are accepted. Do not confuse the aesthetic change with physical collision safety.

## Scope

Restore the original stone edge along the water, both red mooring cleats and ropes to the water, lower side walls and foreground stonework/iron rings/flowers/olive. Extend original asphalt only in the P row in source-pixel coordinates, erase the two obsolete striped posts, old coiled landward rope, protruding stones and the right post's shadow; retain an irregular painted edge. The original photograph, model and sea assets remain untouched. Frame widths from 0.4.6 are retained. The change is isolated to the fragment shader helper in `quay-paint046.mjs`, and the shipping version metadata. No changes to routes, movement interpolation, speed, traffic/scheduling, level data, gameplay rules, economy, controls, camera, or audio.

## Graphics acceptance

At source resolution 1080×1920, independent real WebGL2 framebuffers for the original 0.4.5, 0.4.6 and final 0.4.7 were captured at the same three wave times (0.5, 2.25, 8.5 seconds) using Chrome for Testing 151.0.7922.34. Raw decoded RGB comparison, not visual approximation. The original source art and independently defined narrow region establish the expected result; the retained 0.4.6 P markings are checked separately.

- Every wave sample: 95,465 pixels changed vs 0.4.5 (4.60% of the 2,073,600-pixel image); exactly 0 changed beyond the narrow painted row plus the localized explicit cast-shadow repair. 1,818,105 pixels outside that allowed footprint are identical.
- The 1,538 changed pixels below the nominal row are solely the projection of the removed right bollard shadow, x943–1019/y1072–1100. This small exception is required for complete stain removal; not a broad extension of asphalt.
- All nine independently checked protected original regions (water, shore stones, left/right cleats, rope over water, sidewalls and entire foreground) are bit-identical in all three framebuffers. The complete generated parking-markings texture exactly equals 0.4.6 (PNG SHA256 aa70b7aaaf490afb5ab04779b328ba4c9e0f77c10b38058678b571436f67858f).
- Visual inspection of actual scene, full 1080×1920 plateau and enlarged details: both striped posts and landward coil gone, tied right mooring rope finishes against the original cleat, no residual cast shadow on the pale paving. The original stone lip and foreground are kept. Final shader SHA256 8f4127ed16eb19c74550a149de2ff8321d3fca34323372edeaf265e92e480b1f.

Evidence: `evidence/campaign047/plate-diff.json`, `plate-change-mask.png`; reproducibility: `tests/campaign047/plate-proof.md`.

## Motion and calculation unchanged

Independent comparison of all 67 production inputs: 64 identical, 2 release-version metadata changes, 1 paint-only shader string; zero violations. The production-minified JavaScript is byte-for-byte identical before and after the single changed GLSL background string; CSS is also byte-identical. This includes the compressed forward-only data and synchronous scheduling code. Final JS SHA256 `fe9dd0cdfc30e2deac7dc48f83209c5782c4a51b7c1f2324c943964dbfe11dfe`. Raw bytes 3,200,885→3,201,126 (+241 shader bytes); same Node zlib level 9 on both: 900,564→900,812 bytes (less than 0.03% increase).

- 100 levels × 2 (tap cadences 0.8/0.4 s), 200 winning runs, 189,568 fixed 60Hz frames and 2,168 accepted taps in each version. The archived 0.4.6 run, fresh control run and final 0.4.7 run all have identical motion hashes and exact matching per-run metrics except CPU duration. All 200 pose fingerprints SHA256 `c9617cffde79a956fa75c3e43fb718b9ddc0aa4abd016000c6f034e436b6fbaf`. No rejected legal taps or reverse displacement.
- At 0.8s cadence: mean settled 15.2925s (levels 1–20), 16.7975s (21–100), identical; idle 17.57%/13.55%, concurrent 58.58%/69.60%, identical. 91/1084 taps >3s launch delay at 0.4s, identical.
- Fresh same-host CDP 4× timing for 2,168 calls per version: median 4.0→4.0ms; P95 20.9→20.3ms; P99 44.1→42.9ms; max 182.8→161.6ms. No sample removed. These wall-clock CPU timings vary with system load, JIT and GC; the scheduling code is literally unchanged. No promise of constant maximum or physical-phone latency.

See `evidence/campaign047/motion-report.md`, `motion-comparison.json`, `motion-bundle.json`, `motion-levels.csv` and raw per-version runs.

## Release checks and remaining limits

`npm test` and `npm run test:forward` exited 0 on the final source; full 2,963-path certificate and 1,074,185 timed-sample parity check passed. Locked Vite build succeeded and all 35 generated files were copied byte-for-byte, retaining three existing videos without changes. This is a targeted visual-only regression, not a repeat of the 700 aided/unaided stress games from 0.4.6; gameplay source and exact shipping code are unchanged.
- Nine final production screenshots (levels 1/10/80 × 390×844, 375×667, 1280×720) plus a legally reachable level 80 extra-bay witness with both outer P spots occupied. All genuine unmodified shipping bundle captures in Chrome 151; zero runtime errors and zero off-origin requests. Matched L80 three-panel comparison has identical upper 540×240 area (129,600 pixels including water glint/HUD/ship cabins) across all versions, no retouching of screenshots. Separate private PNG comparison and ZIP of raw screenshots, capture evidence and checksums delivered to owner.
- No physical iPhone, Android or Safari device/frame-rate/latency test; no exhaustive arbitrary real-time schedules or aid combinations repeated for this art-only version. Rare visual overlaps between moving cars and the restored original decorative landscape are deliberately tolerated per updated instructions. No portal acceptance implied.
