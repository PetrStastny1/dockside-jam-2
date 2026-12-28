# Dockside Jam 2 — 0.4.5

Base: `b448dcbefd2799ac3970401900decdb635d80a55` (0.4.4). This release changes traffic, not the puzzles, scoring or artwork. The 100 level definitions, deterministic rules, audio, HUD, prices and rewards remain byte-identical. The original worn P markings are relocated to the five new physical waiting locations (between the grid nose lanes); model sizes, paint, backgrounds, water shader, camera and lighting are unchanged. Existing saved commands are replayed into the new physical layout; new attempts store a board stamp.

## Implementation

- One dispatch/one car; a single forward-only motion planner for all 100 campaign levels and optional assist paths. The old raster/camera reference is unchanged. Waiting bay binding is deterministic and accounts for future berth assignment and measured free vehicle envelopes.
- Certified forward trajectories (including lateral cross-quay paths) and continuous-time oriented vehicle envelope reservation. Road traffic shares space only when proved clear; stops remain genuinely stationary, with smooth acceleration/deceleration, and no movement solely to influence a metric.
- Crane is a vertical lift, stationary airborne rotation, forward overhead transfer, stationary rotation and vertical landing. Road access is held until it lands. Only its airborne crossing, physically above parked cars, is exempt from the ground-plane reservation.
- Ferry replacement overlaps outbound and incoming legs in independently checked water channels, preserves the real hull/ramp geometry, and prevents boarding until the ramp is physically available. No third ships or decorative standbys hiding a terminal gap. The sister dock may briefly hold its final departure for a known ongoing replacement, not indefinitely.

## Baseline (measured 0.4.4)

200 actual scene runs in Chromium, all 100 levels at 0.8 s and 0.4 s cadence. At 0.8s, levels 1–20: 33.943% idle, 36.781% simultaneous, 18.678 s mean; levels 21–100: 42.089%, 20.698%, 38.930 s. At 0.4s, 689/1084 taps had launch delay >3 s (63.56%). Independent random tests reproduced reverse driving at levels 21, 24, 80, 90, 100. Raw measurement: `evidence/campaign045/metrics-044.json`.

## Final evidence

Production JavaScript SHA-256: `6498add28ec0a227e494f13bac50978f4567e756b737285ab2cbaf8b55965ac8`. Final atlas SHA-256: `408f70ce444917844f4d8ee892adbca36477ad8515bc69c0859a672e007ef350`.

| Metric | Levels 1–20 before → after | Levels 21–100 before → after | Result |
|---|---:|---:|---|
| Idle car time (0.8 s taps) | 33.94% → 17.57% | 42.09% → 13.55% | pass ≤20% |
| At least two moving cars (0.8 s taps) | 36.78% → 58.58% | 20.70% → 69.60% | pass ≥30% |
| Mean elapsed crossing incl. final sailing | 18.68 s → 15.29 s | 38.93 s → 16.80 s | pass ≤20/28 s |
| Taps with launch delay >3 s (0.4 s taps) | 33.33% → 4.84% | 69.82% → 9.13% | pass ≤10% |

Across all 100 at 0.8 s: idle 14.30%, concurrent 67.56%, mean 16.50 s. At 0.4 s: 91/1084 taps (8.39%) waited more than 3 s. 200/200 final matched winning runs, identical order of IDs to baseline, zero refused legal taps or reverse. All moving/idle durations are exact scene-clock measurements at 60 Hz in Chromium, not wall-clock phone FPS. The raw before/after reports, 400-row per-level CSV and aggregate comparison are in `evidence/campaign045/metrics-*`.

## Independent safety and compatibility

- 400 ordinary + 300 aided seeded randomized games across all 100 levels; 369,445 actual Three.js scene frames, 5,162 allowed dispatches individually ray-picked on their actual GLB and none refused. Zero box or actual mesh contacts, zero ramp/shore overhangs or entry onto unready ramps, zero reverse strokes at 0.0001 world-unit resolution (maximum numerical drift 0.00004860 units, negligible); maximum observed turn rate 319.99994°/s, peak road concurrency 10. Separate assisted runs covered 200 lifts, 188 added bays, 199 undos and 85 restarts; 974 overlapping ground projections were all vertically separated and no airborne rearward motion was found. Evidence `qa-random.json`, `qa-aids.json`.
- 100/100 independent solver wins and 1,084 saved command prefixes restored. Exact logical rules and difficulty comparison: 21,120 logical states, 43,581 legal transitions; 20,225 bay offers and 67,269 crane targets unchanged. No new helper eligibility restrictions. Evidence `level-equivalence.json`, `qa-scope.json`.
- 435,438 geometry/assist states; 1,028,008 explored permitted transitions, 208,884 per-level unique geometry obligations (202,929 direct, 5,955 spliced), zero missing route. 2,963 compact certified paths and 1,074,185 120-Hz sample points, no meaningful backward motion or early ramp entry; all 40 waiting bay/berth/seat exits supported with a blocked row. Evidence `route-coverage.json`, `motion-bank.json`. This verifies geometry, not every possible real-time input ordering.
- 438,906 same-berth ferry phase pairs, conservative minimum hull/ramp gap 0.37143 world units in same-berth exchanges and 0.27022 between berths; no land or hull contact in tested sweeps on the real GLB/sea mask. Replacement interval 2.49 s, overlapping sailing 0.55 s. Evidence `water-lanes.json`.
- `npm test` and `npm run test:forward` exit 0. Clean Vite production build, frozen generated HTML/JS checked against release source. Asset paths and original published videos retained. JS payload 7.05 MB raw, 3.01 MB measured Vite gzip estimate (not a measured phone-network transfer).

## Remaining limits / release honesty

A fully moored ferry is not always present after one berth's terminal sailing has begun. In measured 0.8-s runs both berths were unmoored while a car was physically waiting for a total of 63.32 s across 100 levels, ALL after the terminal outbound on one berth; 0 s while both timetables were still operating. In independent randomized ordinary/aided tests longest observed gap 2.50/2.48 s. Retired vessels are not artificially parked indefinitely merely to hide this metric. The user's strict 'never both empty with a waiting car' is therefore NOT literally met. All numerical traffic and finite car safety goals passed.

No physical iPhone/Safari/Android tests or device-level frame rate, speaker output, touch latency or human enjoyment measurements; no portal SDK or submission tests for this GitHub preview update. Randomized runs and continuous geometric checks do not prove every possible real-time floating-point sequence. Longest measured local scheduling CPU 161.2 ms in headless Chromium; not a mobile latency measurement. All gameplay footage is recorded separately from the identical production JS, and is not proof of phone FPS.

See `tests/campaign045/qa-readme.md`, `parking-readme.md`, `ferries-readme.md` and `media-readme.md` for reproduction.
