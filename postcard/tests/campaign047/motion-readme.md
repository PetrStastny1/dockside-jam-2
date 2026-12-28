# Verify the traffic is unchanged in the painted-background release

Use the same Chromium 151.0.7922.34 headless shell, Playwright and Node as described in `../campaign046/benchmark-readme.md`. Install `postcard` dependencies with `npm ci`; prepare a separate checkout of the 0.4.6 commit `1e959da45451447e12410a27e6fd4ab77867bd71` and install the same dependencies there. From the 0.4.7 `postcard` folder run:

```sh
export QA_CHROME=/path/to/chrome-headless-shell
node tests/campaign047/motion-scope.mjs
# After the final Vite build:
QA_DIST=../docs/postcard node tests/campaign047/motion-bundle.mjs
QA_CPU=4 QA_ROOT=/path/to/base046/postcard QA_TAG=047-control QA_OUT=evidence/campaign047/traffic-046-control.json node tests/campaign046/bench-taps.mjs
QA_CPU=4 QA_ROOT=. QA_TAG=047-candidate QA_OUT=evidence/campaign047/traffic-047-final.json node tests/campaign046/bench-taps.mjs
node tests/campaign047/motion-compare.mjs
```

Run sequentially with fresh output files to remeasure CPU. All three archived/fresh/candidate comparisons use the existing harness and the same winning routes, without aids: one run at 0.8 s taps and one at 0.4 s taps per level. The comparator does not discard any timing samples and checks *all* per-run fields except wall-clock milliseconds. The FNV32 scene digest folds the model positions, orientations, ship/vehicle motion and states on each 60 Hz simulation step. A deterministic simulation check is neither a physical-device test nor an exhaustive check of every possible tap order, nor does the fingerprint alone prove that models never contact each other. The source manifest checks all public assets and top-level production files against the frozen Git commit. Keeping planner, routes, schedule, rules, camera, model files, gameplay/UI and P frame code unchanged is a separate check from measuring CPU time. The owner expressly allows rare visual encroachment on painted scenery; no 0.4.6 all-sweeps background gate is applied.
