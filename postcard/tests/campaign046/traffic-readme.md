# Replay of the same traffic reservations (0.4.5 → 0.4.6)

This is the scheduler's **equivalence check**, not a latency or device benchmark. The capture script serves unmodified reference files through a dev transform, solely to record the arguments to reserveDrive044 and the selected job. No game files are modified by capture. Start, gate, release, berth-window times, previous jobs, original curve points and the chosen timing parameters are captured at each real reservation. The fixture is generated locally rather than shipped as a second 13 MB copy of campaign data.

From the candidate's postcard/ with dependencies installed (including a locally available Playwright and Chromium):

    export QA_ROOT=/path/to/clean-c984cc69-checkout/postcard
    export QA_CHROME=/path/to/chromium
    export QA_IDS="$(seq -s ',' 1 100)"
    export QA_FIXTURE=/tmp/dockside046-reservations-all.json
    node tests/campaign046/capture-reservations.mjs
    node tests/campaign046/replay-reservations.mjs  # reference
    QA_ROOT="$PWD" node tests/campaign046/replay-reservations.mjs  # candidate
    node --test tests/campaign046/bounds.test.mjs tests/campaign044/*.test.mjs tests/campaign045/ships.test.mjs

All 100 solved campaign fixtures were replayed at both .4s and .8s between taps, fixed 60 Hz simulation. Some taps cause moves from a bay too, resulting in more reservations than taps. In the native Node A/B, both checkouts hash the same JSON numeric representation of each start, end, optional stage/hold/coast/yield constants, and 61 positions/headings/angular velocities/speeds/accelerations per actual booking. The independent Chromium recording additionally supplies an expected start/end/variant (tolerance 1e-7s because JS engines/libm versions can round differently). This is not exhaustive over all possible games, random schedules, taps, or subframe phases. The replay blocked callback is the original 0.4.5 signature; production page A/B also covers optional equivalent temporal skip metadata in 0.4.6. For official speed, accepted taps, level times and random stress, see separate browser reports.

## Why the scheduler is faster

0.4.5's candidate launch grid/order, scoring, time-warp curves, speed and geometry remain in place. Conservative spatial bins bound the complete padded chassis on each segment over 4 projection directions; bins are expanded rather than rounded inwards. Rotating support motion is bounded by the diagonal radius times the angular change; the original rounded-corner clearance is carried through. A gap must also cover the original temporal rounding and undecided-leaf threshold. Only proven-disjoint intervals are skipped. Uncertain intervals still use the original recursive SAT test. An obstructing pair may be checked first for Boolean-only alternatives, but not for the initial witness that controls the rolling path. Overlapping witnesses require a fresh robust collision, not just memory of a past hit. Staging holds use their true upper speed derivative. An exactly aligned suffix that rejoins an earlier certified drive may be reused only after proving excess clearance across the suffix; failure to prove anything always falls back. No precomputed solver winning path or preferred tap sequence is used to accept/reject moves.
