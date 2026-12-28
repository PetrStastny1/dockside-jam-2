# Dockside 0.4.5: visual-only waiting policy

`rework-core.mjs`, every level in `rework-levels.mjs`, rewards and the economy are byte-identical to release `b448dcbefd2799ac3970401900decdb635d80a55`. The move rule and the set of old permitted helper actions were not relaxed or tightened. The scene now renders an already accepted logical move at a certified physical spot. If a freshly generated level has a certificate gap, treat it as a build failure, never as grounds to refuse the player’s input.

Five painted locations alternate with the four columns of parked cars (world x −2.4, −1.2, 0, 1.2, 2.4; z −0.16). This keeps the original number of open bays on every board and prevents the parked nose in a front row from being pointed directly into a close waiting car. The saved logical state and player currency do not depend on these coordinates. Front and back bumper outlines, not just centerline containment, are checked against obstacles/pier at all times. Waiting bays share identical orientation, which allows joining a certified inbound + outbound car path through an unoccupied berth-facing marker when a single direct route is absent. That is one continuous drive; it does not allocate or charge a second space.

**Bay policy:** prefer next correct ferry/seat respecting named reservations and arrival order. Only when geometric lookahead requires a different free bay does the compact `waiting-allocator045.json` override that preference. Preferences for original 1–20 are preserved. `waiting-restore045.json` is the fallback arrangement for reconstructing an ordinary board with no history; normal saves replay the actual complete commands, so vehicles retain gaps when restored or rewound instead of shuffling. No placement depends on UI timing or player identity.

**Offline search:** `policy-build.mjs` explores all legal continuations for ordinary moves and selects bay assignments with minimum uncovered obligations, then `joint-policy.mjs` considers both orders of the old once-per-attempt crane and the paid extra bay. Every legal choice (AND) must succeed via at least one free physical allocation (OR). For the last four constrained aided boards (54, 57, 72, 97), 703 conditional rows collapsed to 556 distinct state/slot assignments with no conflicts; the actual collapsed runtime allocation was then re-enumerated, not assumed equivalent. `aid-masks.mjs` computes the stationary obstacles from actual grid occupancies, bay occupants and already occupied deck seats after each event. Suspended crane routes are certified separately from driving.

From `postcard/` after installing the supported Node version and dependencies:

```sh
QA_045_LEVELS=evidence/campaign045/level-equivalence.json node tests/campaign045/levels-and-saves.mjs
node tests/campaign045/allocation-check.mjs
npm run test:forward
```

The first command verifies the b448dcb hashes, wins all 100 boards, computes an independent exact strategy/oracle result, and restores 1,084 representative prefixes. The second runs *all* legal dispatches, including alternate no-history restore positions (39,859 edges, 19,824 states, 0 missing and 0 physical assignment failures on release candidate). The third independently collects all supported crane/extra-bay/ordinary combinations and revalidates the final release geometry. See `evidence/campaign045/` for the campaign-by-campaign numbers. These are geometry/rules proofs, not FPS, predictive human retention, or hardware measurements.
