# The ferry pennant: decision record, 27 December 2026

## Why this rule (five sentences)

Porovnal jsem tři verze na 48 stejných parkovištích: čekání v jediné nepředbíhatelné frontě, číslované místo na vlastní lodi a praporek, který po nalodění auta otevře **protější** molo.  
Na 32 parkovištích řešitelných ve všech variantách prošlo náhodné klepání v 63,7 %, 63,0 % a 57,4 % případů, zatímco opatrný bot uspěl v 91,1 %, 93,6 % a 84,8 %.  
Vybral jsem praporek, protože hráč vybírá mezi okamžitým zaplněním paluby a uvolněním druhého mola; sám vidí, které auto je potřeba, a nemusí sledovat hodiny.  
Ve veřejných popisech porovnávaných her jsem tento konkrétní účinek nenašel, ale samotné kapitánské auto ani lodní lístek nové nejsou.  
Výpočty ukazují, že na pořadí tahů záleží; jestli se člověku bude chtít zkusit další úroveň, musí říct skuteční hráči.

## Reproducible comparison

Run `node experiments/rule-bakeoff.mjs` from the postcard directory. No graphical package or backend is needed. The script creates three independently playable rule configurations on the same 48 boards of four colours (four independent timetable entries of three seats); for each it enumerates every reachable legal-action state to terminal success or failure. Each of the 48 boards is keyed to the same seed across variants; tiles, car headings, capacities, schedules and waiting space are identical. These are calibration boards, not shipped levels. All 144 combinations, including unsolvable ones, are recorded in `rule-bakeoff.json`.

| Rule | Solvable / 48 | Random, all 48 | Cautious, all 48 | Random, paired 32 | Cautious, paired 32 |
|---|---:|---:|---:|---:|---:|
| Single-file waiting queue | 34 | 43.22% | 63.83% | 63.71% | 91.06% |
| Individually reserved first seat | 34 | 42.25% | 65.56% | 63.02% | 93.65% |
| Cross-berth relay | 32 | 38.28% | 56.54% | 57.42% | 84.81% |

Uniform legal-tap probabilities were integrated exactly. Adding independently uniformly random blocked taps with no cost only adds a self-loop: it changes time, not eventual win probability. Cautious bot greedily maximizes immediate number of cars boarded (including queue transfers), then the number of choices visibly available on the following tap; ties uniform. It does not get precomputed wins or a solution. Tables for shipped levels can use a separately documented cautious policy and must not silently equate the two. The 32 matched boards were the intersection of boards solvable under *all three* variants, not a hand-picked subset. Objective goal is not to maximize robot failures. Relay had fewer mixed-outcome decision states on the matched boards (9.5 versus 18.2 for FIFO); it was picked for a visible causal choice, not because it improved every measure.

## Similar games, checked against first-party listings

* [Carousel Lot: Parking Puzzle (Giochiland developer listing)](https://play.google.com/store/apps/details?id=giochiland.carousellot): forward exits, ring queue, captains, tickets, barrier gates, timetable and tugboat swap are documented. Do not claim captain cars/tickets, ferry timetables or waiting queues as original.
* [Harbor Jam (Skylines Games official press kit)](https://www.skylinesgames.com/press/harbor-jam): color matching, queue, ferry preview, Crane, Call Ferry and +1 spot. [Its Google Play listing](https://play.google.com/store/apps/details?id=com.SkylinesGames.HarborJam) also describes multi-colour ferry orders.
* [Ferry Jam: Car Parking Puzzle (Switas Teknoloji developer listing)](https://play.google.com/store/apps/details?id=com.ferryjam): facing, queue, preview, trucks, concealed colours and optional boosters.
* None of these public feature descriptions identifies an independently visible opposite-berth release caused by a specific car *boarding* another ferry. This is a distinction from documented features, not proof of worldwide novelty; the three binaries and every late level were **not** inspected.

## Core invariants

* One successful unassisted tap removes exactly one parked vehicle; a winning witness of length N, the initial number of cars, is therefore a shortest solution. A failed tapped vehicle remains at its location and does not change board, moves, queue, money or score.
* A car can only leave in its model-facing direction. It either exits the top gate facing north or first enters a vacant forward cell and then follows a four-neighbour empty-cell route to the quay. A wall is not an exit.
* A reserved ticket may never be consumed by an earlier anonymous berth, even when both berths have the same colour. A pilot in the waiting queue does not open a ramp; it must physically board in the sequence of logical events.
* Normal waiting capacity is part of the level, not a timer. The visual board may animate behind accepted taps, but rules never depend on an external clock, animation duration, video, RNG or network.
* Later levels can combine independent berth order, shortened waiting space, pending pilot, multiple relays, reopening from queued transfer, recurring boat colour, first/last reserved seat, and cross-berth cascades. No direction or schedule changes during a level unless already indicated by its visible timetable.

## Reproduction on original level

The unmodified v0.3.0 commit `a35eaa0` is preserved in the legacy fixtures. `node experiments/baseline.mjs` enumerates 183 non-terminal equivalence classes for native tap play only. Its exact random-tap win probability is **58.1145833333%**; the same one-ply cautious prototype policy wins **100%**. The preserved original project's different stochastic cautious policy remains independently reproducible in its historical tests; do not exchange those rates.
