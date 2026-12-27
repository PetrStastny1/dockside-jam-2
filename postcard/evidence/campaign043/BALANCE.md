# Dockside Jam 0.4.3 · Level design and balance

No change to the property that one legal tap clears exactly one car, its direction, parking location, capacity, ticket policy or logical wait-queue order. The physical spaces in the following table are numbered 1–5 from the left. The middle space (3) is not used in unassisted play. Across 20 levels, 14 timetables were revised and 31 existing cars repainted; five levels require neither. All 80 later level records remain unchanged. Slots for L7, L12, L13 and L20 differ from the suggested layout after schedule tuning.

Each benchmark is an **exact probability**, not a sampled bot run. The uniform policy picks among the currently legal taps; the direct-first policy picks among taps that send the selected car immediately to a ferry and uses uniform random choice if no such tap exists. State-DP on production transitions was cross-checked against a separate bitmask rules implementation. Percentages describe these policies, not human players.

Level | Open P spaces | Cars repainted | New timetable | Random % | Direct-first % | Previous direct-first %
:--|:--|--:|:--:|--:|--:|--:
1 | 1, 2, 4, 5 | 0 | no | 100.00 | 100.00 | 100.00
2 | 1, 2, 4, 5 | 0 | no | 100.00 | 100.00 | 100.00
3 | 1, 2, 4, 5 | 5 | yes | 100.00 | 100.00 | 100.00
4 | 1, 2, 4, 5 | 2 | yes | 89.35 | 89.35 | 100.00
5 | 1, 2, 4, 5 | 0 | no | 100.00 | 100.00 | 100.00
6 | 1, 2, 4, 5 | 2 | yes | 95.83 | 91.67 | 86.11
7 | 1, 4, 5 | 0 | yes | 100.00 | 100.00 | 78.70
8 | 1, 2, 4 | 1 | yes | 87.36 | 100.00 | 83.33
9 | 1, 2, 4 | 4 | yes | 78.70 | 78.70 | 87.04
10 | 1, 2, 4 | 0 | yes | 50.00 | 50.00 | 50.00
11 | 1, 4, 5 | 1 | yes | 43.98 | 72.22 | 64.17
12 | 1, 2, 4 | 7 | yes | 50.00 | 50.00 | 58.17
13 | 1, 2, 4 | 1 | yes | 49.88 | 72.22 | 68.06
14 | 1, 4, 5 | 2 | yes | 50.00 | 50.00 | 50.00
15 | 1, 2, 4 | 0 | yes | 50.00 | 50.00 | 50.00
16 | 4, 5 | 0 | no | 16.20 | 61.11 | 61.11
17 | 4, 5 | 0 | no | 32.41 | 61.11 | 61.11
18 | 4, 5 | 2 | no | 43.06 | 66.67 | 66.67
19 | 1, 2 | 0 | yes | 25.93 | 55.56 | 55.56
20 | 4, 5 | 4 | yes | 8.33 | 16.67 | 27.11

All original release bounds still pass, including the exception for exams 10 and 20; no ordinary level becomes more than 25 percentage points harder than its predecessor. The deterministic tutorials (1, 3, 5) cannot lose, and from level 8 the tested winning witness contains at least two junctions with a losing first choice. Stable IDs are retained for records, stars, wallet, and ownership. 5 unchanged boards can resume pre-update saved moves; on the 15 changed boards an incompatible unfinished crossing restarts with a notice instead of replaying obsolete colors/schedules.

To reproduce from the postcard directory:

- `node tests/campaign043/install-levels.mjs` reinstalls the explicitly selected edits from the v0.4.1 archive. It does not reroll levels.
- `node tests/campaign041/verify.mjs` validates the archived v0.4.1 benchmark.
- `node tests/campaign041/verify.mjs --v043` checks the shipping data and reference JSON/CSV (including exact shortest clean solutions).
- `node tests/campaign043/slots-audit.mjs` explores reachable unassisted states including losses, distinct physical occupancy, and alternative bays after a reload; it checks actual boarding quay and capacities for every generated transaction.
- `node tests/campaign043/balance-scope.mjs` verifies this report, unchanged geometry/rules and saved-attempt compatibility.

Logical graph and waiting-slot proofs do **not** by themselves certify swept trajectories, ramp/deck containment, or rendered motion. Those require the separate geometry and playback audits.
