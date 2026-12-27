# Independent 0.4.3 acceptance checks

From `postcard/`, install project dependencies with `npm ci`. Make Playwright available on Node's module path and set `QA_CHROME` to an installed Chromium/Chrome executable. No network service, real user profile, or portal account is used. Scripts serve only loopback.

```sh
node tests/campaign043/qa-motion.mjs
QA_RAPID=1 QA_OUT=evidence/campaign043/qa-rapid.json node tests/campaign043/qa-motion.mjs
QA_OUT=evidence/campaign043/qa-native.json node tests/campaign042/qa-native.mjs
npm run build -- --outDir /tmp/dockside043-qa-prod
node tests/campaign043/qa-migration.mjs
QA_BUILD=/tmp/dockside043-qa-prod node tests/campaign043/qa-shipping.mjs
```

The migration fixture obtains v0.4.2 level data from Git commit `dc4dcfc`. For the motion negative control, extract that commit's postcard directory into another directory, install its dependencies, then run the *current* test:

```sh
QA_BASELINE=1 QA_ROOT=/path/to/old/postcard QA_OUT=evidence/campaign043/qa-baseline.json node tests/campaign043/qa-motion.mjs
```

For parallel verification yielding identical results, use `QA_WORKERS=4 node tests/campaign043/qa-parallel.mjs` instead of the first command. All worker reports must agree on every source hash, browser version, and complete level coverage.

## What is actually observed

* **Baseline:** one solved route and five reproducibly seeded random legal routes per level. Taps are one simulated frame apart. The backward displacement is integrated along the actual car nose over consecutive negative samples, in world units. A failing baseline is expected; the final build must pass. The random sample is not intended to match another tester's seeds.
* **Release:** explore every legal action from every reachable state, including choices leading to a loss. Merge only equal car identities, ordered waiting identities, physical bay assignments, berth schedules and loads, clean-boarding flags, and unlocked pilot flags. Count complete games by summing path multiplicities on the resulting acyclic graph. At each edge, replay its representative commands using the same restoration logic as undo/load. Real scene animations run through settlement at a fixed 60 Hz. Source hashes are recorded. The renderer is not asked to rasterize every frame; this checks world transforms and bounds independently of GPU performance.
* Every visible car pair close enough to interact is tested using oriented separating axes for conservative model footprints. For each car near the quay edge, intersect the oriented footprint with the deck–quay gap; it must fit inside the selected ramp. A car destined for parking may not enter the water. For near interactions we also project the actual tilted GLB's 3D convex hull and test polygon separation, including when a car is riding a ramp. Rejected taps are exercised on real blocked cars, including interruption by another tap. Waiting cars may not move until boarding, paid help is excluded, and a continuous backward stroke over 0.05 fails acceptance. Each frame also asserts that at most one road car is moving. Both independent ferry lanes can still animate simultaneously. The separate continuous geometry certificate checks packed trajectories between sampled frames; the native browser test checks complete journeys and input at full speed.
* **Native touch:** use Chromium's actual touchscreen events on the complete first twenty levels (390×844 emulation). Taps are accepted without waiting for animations. Check undo and restart while both ferries are underway, then run the clock a further twenty seconds to detect stale callbacks. This is not a real iPhone or a human playtest.
* **Production migration:** open the uninstrumented build using old-format saves. Verify that wallet, purchases, preferences, records and the original backup survive; incompatible attempts alone restart with an explanation. Reload to check idempotence.
