# Dockside Jam 0.4.4 — concurrent road traffic

Base 28a8722c2087f064a859eebbc9034a9d649ed1b4 (0.4.3). First 20 levels only: all 100 level definitions, rules, balance, slots, saved progress, art, models, audio, atlases and helper enablement are unchanged. Levels 21–100 retain their previous traffic implementation. The previous overnight candidate was lost after execution was interrupted. The current source was reconstructed, saved to the release branch before testing finished, and **all numbers below are fresh measurements on the recovered candidate**, not carried over from the lost build.

## Implementation
- Continuous concurrent road reservations check queued origins before launch, active cars and stationary destination tails. A fixed committed trajectory is never moved to make room for a later car. If safe, a later crossing driver slows smoothly before conflict rather than stopping; actual approaching vehicles may absorb a portion of predicted ferry wait. Ramp entry is timed against physical mooring and relay opening. Existing road paths retain the continuous forward geometry certificate, with bounded C1 smoothing.
- New trajectories have a true velocity/acceleration profile and angular cap of 320°/s, top speed 4.5, with curvature-sensitive speed. Body tilt is driven by actual acceleration/steering and damped near other cars and ramp edges, preserving the certified footprint.
- Accepted taps immediately show the existing glow, small suspension motion and original motor sound, even when the car has to wait to enter traffic. No fake motion is counted in the tests.
- A ferry moves for 2.24 seconds per leg, with .02 seconds of same-lane exclusion. Ramp lifts during departure and lowers during the final approach. Ships remain independent. Per-dock apron gates cover all road approaches, including the other berth and waiting bays, and relay unlocking. Paid P3 reversing/crane exception stays conservative and serial.
- Actual logical credits, bell, and score remain tied to physical arrival. No gameplay or artwork changes.

## Repeated matched measurement

Full Czech table and per-level CSV: evidence/campaign044/metrics-porovnani.md and metrics-porovnani.csv. Same 20 winning traces in both builds, 186 accepted dispatches per suite, .8 s input for traffic/duration and 1.5 s for response. True Three.js scene clock in Chrome 151 at 60Hz, not phone FPS. End includes all final ferry animations, matching the owner's requested measurement; last physical delivery also reported separately.

| Metric | 0.4.3 | 0.4.4 | Target |
| --- | ---: | ---: | --- |
| 2+ cars moving | 0.00% | 36.78% | ≥30% PASS |
| No car moving | 39.79% | 33.94% | ≤20% NOT MET |
| Mean full settlement | 41.354 s | 18.678 s | ≤26 PASS |
| L1 full settlement | 17.683 s | 8.300 s | ≤9 PASS |
| Tap → first movement p50 | 3.70 s | .033 s | ≤.5 PASS |
| Tap → first movement p90 | 21.97 s | 4.45 s | context |
| Peak heading rate | 983.09°/s | 319.99994°/s | ≤320 PASS |
| Median same-dock swap | 6.968 s | 4.50 s | 4.5 PASS |
| Peak straight speed | 3.055 | 4.50 | ~4.5 PASS |

Mean time to last physical boarding 37.739→16.297 s. On the primary measure 32.765 percentage points coincide with active ferry legs or ramp motion; final sail-away alone has no road traffic, and short bay-to-ramp drives offer little legitimate approach length while the ramp is absent. Idle until last boarding only is 24.293%, still above 20%. Do not redefine the metric or artificially creep to hit the target. At >.5 units/s speed cutoff real concurrency is still 34.135%. No legal refusers in matched routes. Seven cars moving concurrently observed in the matched benchmark.

## Independent continuous motion, water and traffic checks

- 1,363 original forward paths, exact continuous swept obstruction/shore/ramp/deck certificates recomputed. C1 smoothed footprint perturbation ≤.00052, below original .0015 geometric padding. 422,041 samples at 120 Hz, no negative displacement/early ramp approach. Peak 319.99994°/s, 4.5 units/s. The independent static geometry checker confirms all 5,863 mask obligations / 439 groups / 141,390 stored points.
- Synthetic temporal reservation fuzz: 400 scenarios, 1,600 requests, 1,412 accepted, 274 rolling-yield variants, 188 safely refused synthetic impossible cases, 1,884,505 independent SAT samples at 240Hz, minimum gap .006516. These are synthetic roads, not a game refusal rate.
- Water: 7 genuine GLB Chromium scenarios, 1,102 frames, 2,178 hull samples, no boat/land contact, positive conservative corridor gap .36731. All 1,363 route variants checked at 120Hz (422,041 time samples, 70,136 apron hits including 1,012 unrelated berth/wait overlaps), zero events outside conservative reserved interval.
- 480 actual Three.js game stress runs covering all 20 levels, 3,819 accepted dispatches and 2,022 blocked taps, 417,892 frames at 60Hz, zero collisions, edge overhang, unready-ramp contacts, waiting displacement or legal refusal. Up to 9 simultaneously active; maximum reverse stroke .00004901 units (<.05) and yaw 319.99994°/s. 331 wins and 149 terminal losing games are actual played outcomes of the chosen routes, not failures of the technical verification.
- Unit/regression commands npm test (old suites and 17 new traffic/motion/ship tests) and npm run test:forward passed. Frozen shipping JS SHA-256 82de2a38d813f711755e9b761203308e6a6b27ede39080aa5a1feed886d8e6a7. Actual shipping smoke without debug hooks: two queued native taps, undo/restart controls, L1 win 3 stars and 32 coins, next crossing opens L2, no console or network errors.

No physical iPhone, measured human fun/retention, or hardware FPS result is claimed. See the JSON reports and reproducible scripts in evidence/campaign044 and tests/campaign044.

## Final independent QA (recovered build)

The exhaustive settled decision/physical-bay state sweep covers 3,499 distinct states, 8,610 legal edges, 147,699 complete histories represented by the finite DAG; 2,152,115 checks of the actual Three.js scene at 60Hz. Zero overlaps, edge/ramp escapes, unready ramps or refusals. Maximum reverse stroke .00004902; maximum rejected-input recoil .012562. This is separate from the 480 concurrent mixed-timing games and the continuous temporal reservation proof, not an assertion that every possible real-time user timing was individually rendered.

Native 390×844 Chrome controls: all 6 accepted touches showed immediate glow and first-frame suspension response; all six scheduled the actual 104/207Hz engine tones (WebAudio scheduling, not speaker timing). Pause/resume, in-flight undo, restart, and same unlocked crossing reload with two preserved commands passed. The previous test fixture had incorrectly used a debug review open on still-locked L10, so on reload the app correctly chose L1; that fixture was corrected and rerun. Actual uninstrumented shipping smoke passed; previous v4 save edition retained to avoid changing progress. Physical devices remain untested.
