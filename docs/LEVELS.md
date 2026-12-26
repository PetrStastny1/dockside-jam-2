# First harbor — level design and measured difficulty

Scope: **10 fixed levels, 163 cars total, 2–12 convoy moves to finish**. The requested 24-harbor campaign is deliberately not included in this approval build. The project must stop here before making the remaining content.

## What this slice teaches

Each move clears the entire orthogonally connected same-color component, if the selected member has a clear forward ray and every member can be reserved on boats or in the five-place holding lane. Both dock timetables progress independently; a full ship leaves and the next ship takes its place. Waiting cars automatically board matching arriving ships. An invalid click is a no-op, not an attempt or a loss. A correct-looking move can still create a genuine deadlock if the player sends useful space to a wrong upcoming color.

The teaching sequence starts with a hand-guided, single-gesture full red ferry and no possible losing decisions. The next level distinguishes adjacency from mere equal color. Level 3 introduces automatic waiting-lane boarding without risk. Level 4 exposes the finite lane, level 5 requires actual choices, and level 6 acts as a deliberate rest. Subsequent layouts introduce interlocked timetables, divided loads, congested edges, and a final six-color manifest. Additional mechanics and harbors are deferred until the first harbor is approved.

Two layouts were placed manually; levels 3–10 were selected from seeded candidate layouts after screening their finite decision graphs against difficulty bands, available choices, ship sizes, and board density. The exact selected layouts and independent manifests are the fixed, auditable cell strings in `src/levels.mjs`, not random runtime seeds, recolors or mirrors. Candidate selection and the final production verification are separate: preliminary decisions used a compact color-count search, while the reported results below use the shipping engine and its actual individual car clicks.

| Level | Intended problem | Board | Cars | Convoy moves | Initial distinct actions | Random clicks | Random convoys | Cautious | Planning |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 — Welcome to the harbor | A full ferry in one convoy; no losing move | 4×3 | 5 | 2 | 2 | 100% | 100% | 100% | 100% |
| 2 — Two convoys, one color | Separated groups, both ferries partially loaded | 4×4 | 9 | 4 | 4 | 100% | 100% | 100% | 100% |
| 3 — Make room for yellow | Automatic boarding from a waiting queue | 4×4 | 9 | 5 | 4 | 100% | 100% | 100% | 100% |
| 4 — Crossing schedules | First timetable-dependent traps | 4×5 | 13 | 7 | 4 | 75.00% | 83.33% | 80.69% | 100% |
| 5 — Full holding lane | Hard: two coupled schedules, full-queue trap | 5×5 | 21 | 10 | 4 | 23.33% | 37.50% | 47.31% | 100% |
| 6 — Breezy afternoon | Rest: every path is completable | 5×4 | 14 | 7 | 4 | 100% | 100% | 100% | 100% |
| 7 — Double booking | Split color over boats and departures | 5×5 | 18 | 8 | 4 | 91.09% | 83.88% | 80.70% | 100% |
| 8 — The purple corner | Side-lane groups awaiting later boats | 5×5 | 20 | 8 | 4 | 64.39% | 72.22% | 77.89% | 100% |
| 9 — Busy seafront | Six opening options, interlocked groups | 6×5 | 24 | 10 | 6 | 46.33% | 61.90% | 71.60% | 100% |
| 10 — Last ferry out | Hard: six colors, eight ordered ferry trips | 6×6 | 30 | 12 | 6 | 20.99% | 28.62% | 42.19% | 100% |

These are simulated policy outcomes, **not measured human win rates**. The cautious-policy rates of non-tutorial/rest normal levels 4, 7, 8 and 9 currently fall within 70–85%; hard levels 5 and 10 fall within 30–50%. These rates depend on the exact policy model below. A different heuristic may perform better or worse. Level 20 and the user's ≤10% random target cannot be measured because the approved slice stops at 10.

## Reproducible verification

`node tests/level-census.mjs --check` recomputes and compares the complete evidence with the checked-in JSON. Use `--write` after a deliberate rule/data change and review the differences. No network or browser dependency is needed for this test.

**Exact exhaustive analysis.** Every successful move decreases parked cars, so the state graph is acyclic. The script exhausts all reachable equivalence classes of remaining parked cars, current boat fill/schedule, ordered waiting colors, and waiting capacity. It retains score-independent classes because cumulative bonus and car identity in an already-loaded ferry do not alter rule legality or completion. It covers both successful and failing continuations; it does not sample a favorable seed. There were 843 reachable classes, 1,928 distinct legal convoy edges, 2,647 individually valid lead clicks, and 6,931 audited non-penalizing blocked-ray or full-queue clicks on active states. All ten independent shortest paths and the separate built-in solver's paths were replayed with the production detailed motion steps. Every legal root of each convoy must lead to the same rule-state class; all animation paths must be cardinal and continuous and may only cross original component cells after their prior occupants have left. Each test checks the five-space waiting limit, exact car conservation, automatic boarding, ferry departure, legal-state status, and immutability.

**Policy definitions:**

- **Uniform random clicks:** each parked car is equally likely to be tapped. An invalid tap is a self-loop, so the exact eventual outcome conditions on a valid lead; distinct group outcomes are weighted by the number of individually legal lead cars. This is not a wall-clock model and does not penalize repeated invalid taps.
- **Uniform random convoys:** each distinct legal convoy outcome is equally likely. Reported separately because large convoys can have multiple clickable cars.
- **Cautious novice proxy:** weighs each distinct legal group by `exp(0.75*A + 0.4*D + 0.38*(Qbefore - Qafter))`, where A is 1 if that color already has a boat and D is the number of departures on this move. This favors a matching boat, freeing a dock, or not overcrowding the lane; it is deliberately fallible and never looks beyond the current move. No use of the solver, no adaptive penalty against bots, no hidden future information.
- **Planning:** exhausts reachable state classes, selects a shortest successful sequence, and replays it with full paths/events. Unlike the heuristic policies it knows necessary future consequences. This is a completeness witness, not a human skill estimate.

The exact computed probabilities are recursion over all valid action outcomes. Terminal winning classes contribute 1 and terminal losses 0; each policy's choice probabilities propagate those values backward. This avoids Monte Carlo uncertainty. The detailed evidence `evidence/level-census.json` includes every level's starting choices and their win probability, losing terminal class counts, full-queue states, and a concrete optimal-length lead-ID sequence with per-move convoy membership, waiting count, departed boats and bonuses. The core solver's own sequence is separately recorded.

Level 1 has exactly four reachable rule-state classes and **zero losing classes**; either initial convoy or any valid lead wins. The two full boats both earn the group-load bonus. Level 5 contains 14 states with both completable and irrecoverable options, while level 10 contains 35 such states. Level 6 deliberately has no losing class. This establishes that planning matters but that the first puzzle cannot punish exploration.

## Human test gate

Ask new players to open the first harbor, without explaining the rules. Observe whether they tap the highlighted convoy and understand the animation, whether they connect ferry color and the waiting-lane count by level 3, and why they choose particular moves in level 5. Record time to first departure, time to first win, invalid taps, queue misunderstandings, voluntary retries, voluntary continuation after level 5, and the reason for stopping. Do not frame the human test as a solver contest. It is not yet possible to infer actual first-minute fun or retention from these test results. Do not create the rest of the campaign until the owner's approval.
