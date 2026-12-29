# Campaign authoring / exact difficulty proof
The rule expansion does not generate campaign content during play. The packaged
JSON is the selected campaign. The previous base records are kept for migration,
regression and reproducible comparisons. Levels 1–20 are the same JS objects
as their baseline counterparts. No external assets are used.

* Four compact, hand-laid teaching quays in `lessons.mjs`: only the new sign,
  one highlighted opening, a verified winning continuation.
* `express-boards/*.json`: 19 selected timetables with the existing car
  lots. The old one-colour sailings made the express badge mostly protection:
  it stopped the player making mistakes instead of raising a choice. Each
  replacement has a reachable irreversible decision created by the express
  rule. The later chapter mixes familiar keys and seat tickets back in.
  Early practice uses no lock or ticket. Each selected geometry appears once.
* `author.mjs`: four chapter templates, deterministic candidate generation and
  exact evaluation; after an exam the next lot offers relief. If a candidate
  has no new strategic fork, search another combination or amend the existing
  timetable rather than keep a badge which only filters bad moves. A reachable
  fork has a winning alternative plus a **legal** action whose remaining
  puzzle is solvable without these new constraints but not with them.
* `analysis.mjs`: precomputes the standard-board DAG, then independently applies
  the new signs to its edges for quick candidate scoring. `verify-live.mjs`
  separately walks the actual shipping rules, checks computed probabilities,
  replays winners, and proves the lowest possible 3-star waiting-bay count.
  Uniform and attentive measurements are exact dynamic programs (no sampled
  trials, no random seed uncertainty). The attentive policy looks ahead only two
  further actions; exact solvability is used to prove each board, not to make
  decisions for this model.
* Every daily puzzle has a fixed optional variant with ONE rule and an unlock
  threshold equal to that rule's completed lesson. The regular 60 date-based
  puzzles remain unchanged. The caller pins prior learning for that UTC day so
  neither reopening nor learning a new sign can switch the puzzle mid-run.
* `lesson-traffic.mjs` verifies every legal route and attempts to preserve
  every safe crane/spare-bay option for each reauthored operating plan.
  It updates only the small allocation/exception data, never the swept-path
  geometry or motion engine.

Reproduce from `postcard/` (Node 22+):

```sh
# Selected fixed tables are already in source; search again only if desired:
node tests/nova-pravidla/express-berths.mjs 22 40
for n in 23 30 40; do NOVA_SALT=7843 node tests/nova-pravidla/express-berths.mjs "$n" "$n"; done
node tests/nova-pravidla/exam80.mjs
# Regenerate shipped campaign/daily overlays and their finite-graph evidence:
node tests/nova-pravidla/author.mjs
node tests/nova-pravidla/lesson-traffic.mjs
node tests/nova-pravidla/verify-live.mjs --write
# Non-writing checks and independent inspector:
node tests/nova-pravidla/lesson-traffic.mjs --check
node tests/nova-pravidla/verify-live.mjs
node tests/nova-pravidla/decisions.mjs
npm test
npm run test:forward
```

These proofs cover logical attention policies, forward paths and reproducible
traffic controls. They do not measure human motivation, D1 retention, on-device
frame rate or comprehension time.

## What the shipped boards actually did

| Levels | Random: first → last | Random: chapter mean | Attentive: chapter mean |
|---|---:|---:|---:|
| 21–40 | 25.00% → 11.11% | 17.09% | 86.60% |
| 41–60 | 11.46% → 5.21% | 9.82% | 83.18% |
| 61–80 | 9.11% → 4.38% | 5.81% | 80.71% |
| 81–100 | 4.17% → 1.97% | 3.30% | 76.84% |

These are measured curves, not a monotone level-by-level guarantee or a human
playtest. Level 60 is below the requested 7% random target; its following
tide-window lesson is above 7%. L81 barely decreases random success relative
to L80 (4.38% → 4.17%); it offers relief to the attentive policy
(73.35% → 82.02%). Across individual boards its lowest result is 69.21% on L99.
78/80 levels include a legal losing branch attributable to the new constraints,
including **all 19 express practices/exams 22–40**; the two exceptions are the
single-rule demonstrations 41 and 81. Here a branch is counted only if the
same position still had a winning alternative; merely refusing an illegal tap
is not a new decision. An opportunity may be counted in several distinct
reachable states; counts should not be read as a number of discrete challenges
a human will necessarily notice during one run.

### Assisted deadline regression (L61)

The legacy road authoring certificate stopped exploring an extra-bay action
which left the board logically lost. A crane can still rescue that state.
Full shipping aid traversal exposed this on L61 with drives c3_0, c2_0;
buy bay; crane c0_1; drive c0_0, c1_2. The normal route to physical bay 2
was missing. The final physical slots are [1,3] plus purchased spare 0,
and its certificate explores both lost and playing intermediate extra-bay
states. This changes neither logical capacity, deadline, cars, sailings
nor difficulty. The isolated regression traverses the actual policy files:

```sh
node tests/nova-pravidla/lesson-traffic.mjs --check --level=61
QA_61_PROOF_OUT=evidence/nova-pravidla/aid-closure61.json node tests/nova-pravidla/aid-closure61.mjs
```

Actual result: 2,241 states, 5,156 legal transitions, 471 extra-bay actions,
972 crane options, 1,568 route obligations (1,558 direct, 10 joined),
zero invalid allocations and zero missing paths.
