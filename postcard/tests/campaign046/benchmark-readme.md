# Reproduce the 0.4.6 performance checks

From the repository create a detached checkout for the published 0.4.5 commit
`c984cc69d9ecf6d9de63ec1cace186c020da5e6e`. Install the dependencies in both
`postcard/` directories with `npm ci`. Make Playwright available to Node
(e.g. via NODE_PATH in a test environment, without adding it to the game),
and point QA_CHROME at Chrome for Testing headless shell 151.0.7922.34.
The benchmarks run only a loopback HTTP server, never write a user save or
visit a portal.

Run each build sequentially on the same host when other benchmark/build jobs
are idle. Do not mix partial reports with a different browser or build. Use a
fresh QA_TAG to make a repeat; the script otherwise resumes that particular
source hash and schedule.

```sh
cd <0.4.6-checkout>/postcard
QA_ROOT=<0.4.5-checkout>/postcard QA_TAG=045-matched-4x QA_CPU=4 node tests/campaign046/bench-taps.mjs
QA_ROOT=. QA_TAG=046-matched-4x QA_CPU=4 node tests/campaign046/bench-taps.mjs
node tests/campaign046/bench-compare.mjs evidence/campaign046/benchmark-045-matched-4x.json evidence/campaign046/benchmark-046-matched-4x.json
```

All 100 boards, with a winning no-aid click sequence chosen by the same solver.
Each board twice: taps every 0.8 s, then every 0.4 s. The actual engine runs
in Chrome/V8/Three.js with time stepped at exactly 60 Hz. The timer brackets only
the synchronous production HarborScene.animate call, not the solver or waiting
for the next animation frame. A live renderer/GLB scene initializes once, but
there is no full GPU redraw on every simulated frame: this measures path
planning, not video frame rate. The event cost includes calls that reserve more
than one path on that tap. No warmup samples discarded, no wins excluded, no
trimming, nearest-rank percentiles. Under the OS's normal scheduling, CDP
throttling is a relative input to Chrome, not a standardized phone CPU.

The optional native event check serves the actual frozen static build, observes
canvas pointer event handlers (including normal UI, audio unlock, save, and
picking), and sends real Chrome touch events. Uses a 360×640 CSS viewport,
DPR 1, 4× CPU, fixed scene time, with normal game rendering. The samples from
this supplementary check are not combined with the main planner figures.

```sh
QA_TAG=045-matched QA_DIST=<0.4.5-checkout>/docs/postcard node tests/campaign046/bench-native.mjs
QA_TAG=046-matched QA_DIST=../docs/postcard node tests/campaign046/bench-native.mjs
```

`QA_LEVELS=6,84`, `QA_RUNS=.8` or `QA_MIN/QA_MAX` restrict the primary
run. To profile a single hot event (not for timing claims):
`QA_PROFILE_IDS=84/10/0.4 QA_LEVELS=84 QA_RUNS=.4`.
This captures a CDP CPU profile for the tenth accepted tap in level 84.
