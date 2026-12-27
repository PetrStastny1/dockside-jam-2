# Dockside Jam Riviera v0.2.3 — vehicle and ferry scale

Verified 27 December 2026. Scope: the owner's exact reported state (8/12 delivered, one green car on the five-car eastern ferry), and preservation of the one-level Riviera puzzle. No campaign expansion or portal publication.

## Correction
- Refit the photographed ferry into a broad-beam vehicle carrier with a longer unobstructed deck. All capacities use the same car footprint (up to three columns and two rows), with revised ramp hinge and berth positions.
- The animation interpolates the actual sprite scale and aligns with the final parked position. The parking grid and its car sizes remain unchanged. Safe ferry tracks and berth offsets account for the larger vessel, raised bollards and neighboring ferry.
- Same deterministic core, same save identifier and records. No new runtime assets or external requests.

## Measurements
In the exact reported board, 393×664 CSS px, the north-facing green deck car grew from 19.24 to 52.33 px (29.0% to 78.8% of its unchanged 66.39 px parked twin). The visible green paint measures 19→49 px compared with 63 px on the road. Ferry beam increased by 75.8% at this size. No abrupt >10% handoff step was observed; all five actual deck car sprites fit without overlap. At 1280×720, 390×844, and 844×390 the respective deck/parked ratios were 65.0%, 66.7%, 70.3%.

- Core: 7/7 test groups, 2,315 canonical reachable classes, 8,477 edges and 9,000 identical seeded simulations; unchanged rules and exact seven-move optimum.
- Geometry: 5,628 modeled poses across 14 sizes, two berths and 201 progress steps; 11,256 trim/load envelope samples, zero shoreline/quay/island intersections; 5,628 sibling-vessel raster checks, zero overlaps. The archived lighthouse-crossing negative control fails as expected.
- Independent Chromium 159 native touch against exact built HTML/JavaScript (Canvas draw inspection only, no game-state writes): 17/17 checks; four 7-tap wins at 393×664, 390×844, 844×390 and 1280×720, score 1275, three stars each. 4,904 unique observed on-screen production vessel poses and 71,152,411 opaque samples checked, zero island/coast/quay overlap. No console errors or external requests. See evidence/boarding-*.json.
- Final JS SHA256: `334f002b5575757a85146471b9a1eee1c9c4eab9cfa2d83e4f9cfc8ea5aaccf4`.

## Reproduction
`npm test && npm run build`; `python tests/navigation-waterline.py --sibling`; `python tests/navigation-waterline.py --regress-old`. See tests/boarding-scale-browser.mjs (production entry, native touch, Canvas read-only trace), tests/boarding-route-masks.py (actual GPU source alpha and positions), and tests/boarding-compare.py (independent screenshot pixel measurement). Browser emulation is not a physical iPhone test or portal approval.

## Updated playable promo
A continuous real seven-gesture 12-car run, with a pause on the exact green 1/5 state; 1,373 actual composited frames, 27.5 seconds, 720×1280 H.264 silent fast-start MP4 at 30 fps. Full decode and zero black intervals. 2,418,097 bytes, SHA256 `a6bc7213356eb8d08539828914b4ae4587c9af70b8b0f4ba12fa312b3e3f9c00`. See evidence/scale-promo.json. The owner's personal screenshot is not included in the repository.
