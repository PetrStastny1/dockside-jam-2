# Dockside Jam 0.4.1: first twenty ports, physical motion QA
Run from `postcard/` after installing project dependencies. Browser checks additionally
require Playwright with a Chromium executable (`QA_CHROME=/path/to/chrome`).
No test uploads the game. Production code has no network telemetry in this path.

| Check | Command | Observation |
|---|---|---|
| Continuous geometry certificates + all permitted rule branches | `node tests/campaign041/cert-geometry.mjs` | 2,662 stored trajectories rechecked, zero unsafe certificates. Normal: 7,622/7,622 unique move/occupancy masks. Extra waiting bay: 9,972/9,972. Includes restored compact queues. |
| Sign, tap and physical unlock timing | `node tests/campaign041/motion-signs.mjs` | 20 successful checks. The matching pilot boards before one unlock bell. Ramp samples interpolate, waiting reservations begin only after lowering. Closed-ship inspection takes no turn. A reserved berth uses its own ticket symbol. |
| Sampled native Three.js motion | `MOTION_RANDOMS=2 node tests/campaign041/motion-playback.mjs` | Real Chromium 159, WebGL, fixed 30 Hz game-time; all 20 solver victories and 40 seeded rapid-tap branches. 71,584 frames, 1,635,222 vehicle-pair samples, 10,661 ramp samples; no collision, early fare or script error. |

The queue remains interactive while earlier taps play. In unassisted play **no** accepted grid departure requires reversing on the parking lot. With the optional extra bay, 45 unique masks may require an actual multi-point maneuver after the mandatory forward start, not a spin on the spot. Optional crane rescues are screened across subsequent play: 23,853 target choices examined, 785 conservatively unavailable, zero unsafe permitted successors. Those unavailable choices cost no coins. The level remains solvable with no aid.

Read the raw adjoining JSON files for per-level counts. The exhaustive certificate concerns static occupied footprints and continuous ramp bounds on each baked driven path. Real-browser samples additionally cover moving chassis and timing on selected playthroughs, not an exhaustive continuous proof of every interacting animation. This is not a playtest by a human, a phone-speaker audition, or a hardware FPS measurement. Normal daytime lighting and the supplied model files are unchanged.
