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
