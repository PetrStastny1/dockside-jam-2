# Dockside Jam 2 — sunny harbor, second review

The owner rejected the first review for visual and gameplay experience. This second slice replaces the old direction-locked, automatic connected component with a directly controlled convoy: tap a car with an open route to dispatch a suggested same-color chain or draw a shorter chain yourself. Empty parking bays open new paths; the two ferries and five waiting spaces remain the central puzzle. Parking positions, departure routes, ferry capacity, waiting arrivals and outcomes are deterministic. No penalty for an invalid input. The first level has no losing state. The next 470 levels remain deliberately out of scope until the owner approves this slice.

## Design decisions

- 10 distinct authored shifts, 141 cars, 2–11 optimal moves (2,4,4,8,10,4,9,9,10,11). The new core proves all 10 solvable. Six later levels have a reachable fork where a shorter manual convoy preserves a winning state and the automatic fullest chain does not.
- Visuals rebuilt using genuine Three.js geometry: custom lofted retro cars, ferry hulls and bridges, textured warm port paving/road, water, façades, railings, harbor objects and a lighthouse. Neutral compact HUD leaves both ships and cars visible. This remains a stylized 3D interpretation, not a photoreal replica of the reference.
- English/Czech, immediate play, tap and drag, restart/undo, one modal at a time, settings, separate music/effects and reduced motion. A separate local save key preserves the prior review's saved data. Stars reflect verified par and undo use; repeated completed levels award only improvement, not unlimited coins.
- No part of this review has been sent to a game portal. The older game and original first review remain intact.

## Reproduction

npm ci --ignore-scripts --no-audit --no-fund; npm test; npm run build; npm run verify:preview.

For deterministic simulator tests: DOCK_SIMULATE=1 node --test tests/rework-core.test.mjs. Independent browser harness is in tests/rework-browser-e2e.mjs; set QA_CHROME and make Playwright available on NODE_PATH. --fast suppresses raster drawing after the real initial scene to isolate input and game logic; normal rendering is covered separately. See evidence/rework-qa for results. Old tests and data remain as regression baselines.

No human playtest, physical iPhone test, verified physical-device 60 FPS, or commercial approval is claimed.

## Observed results for the second review

- 38/38 combined unit/regression test groups. Optional 20,000 strategy trials independently passed; all ten exact optimal routes verified, tutorial 64 reachable states/272 transitions and no losing branch.
- Four independent unplanned policies, 40,000 trials total. Random legal taps: L5 19.9%, L10 26.0%; matching-first legal taps: L5 39.6%, L10 40.9%. Example normal L4/L7/L8/L9 matching-first: 84.5%/75.6%/79.9%/74.5%. These are bot measurements, not human engagement.
- Browser input-only traversal: 75 native touch gestures (65 taps and 10 drawn convoys), all 10 wins, 30 stars, 795 coins, saved without duplicate reward on reload. Raster draws suppressed after initial rendered frame. Separate real-render run: 3 levels and control/reload tests passed before final art polish.
- Final dense layout: six requested sizes, all 18 car centers reachable and controls unobscured, no offscreen/tiny buttons; visual awning occlusion on landscape identified and corrected. Closest car center spacing 47.08 CSS px. DPR1 on Linux software GPU, not real iPhone.
- UI-only: 84 combinations and 11 trusted touch actions, no JS errors.
- Final SDK-free preview 609,007 bytes before compression. See build manifest for content hashes.
- [Independent critique](../evidence/rework-qa/CRITIC.md): still stylized and less photographic than the reference; further content requires owner testing. No portal submission.
- Final additional 3D sightline test covered every level at six sizes, 4,230 sightlines including 846 car centers, zero decorative-geometry occlusions. Moving vehicles use carried contact shadows; stale frozen shadows and berth route obstruction seen during art review were corrected.
- Known small UI caveat: a replay result displays the saved best star rating rather than a separate current-attempt rating. The saved best and incremental coin rewards are still preserved. This can be refined during campaign expansion if the new gameplay is approved.
